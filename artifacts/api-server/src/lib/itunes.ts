import { fetchJson } from "./http";

interface ITunesResult {
  trackId?: number;
  collectionId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  releaseDate?: string;
  primaryGenreName?: string;
  trackTimeMillis?: number;
  trackNumber?: number;
  discNumber?: number;
  country?: string;
  trackExplicitness?: string;
  trackViewUrl?: string;
}

interface ITunesResponse {
  resultCount: number;
  results: ITunesResult[];
}

export interface NormalizedTrack {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  artworkUrl: string | null;
  previewUrl: string | null;
  releaseDate: string | null;
  genre: string | null;
  durationMs: number | null;
}

export interface NormalizedTrackDetail extends NormalizedTrack {
  trackNumber: number | null;
  discNumber: number | null;
  country: string | null;
  explicit: boolean | null;
  appleMusicUrl: string | null;
}

function upscaleArtwork(url?: string): string | null {
  if (!url) return null;
  return url.replace(/\/\d+x\d+bb\.(jpg|png)/, "/600x600bb.$1");
}

function toTrack(r: ITunesResult): NormalizedTrack | null {
  if (!r.trackId || !r.trackName || !r.artistName) return null;
  return {
    id: String(r.trackId),
    title: r.trackName,
    artist: r.artistName,
    album: r.collectionName ?? null,
    artworkUrl: upscaleArtwork(r.artworkUrl100),
    previewUrl: r.previewUrl ?? null,
    releaseDate: r.releaseDate ?? null,
    genre: r.primaryGenreName ?? null,
    durationMs: r.trackTimeMillis ?? null,
  };
}

function normalizeCountry(country?: string): string {
  const c = (country ?? "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(c) ? c : "US";
}

export async function searchTracks(
  q: string,
  limit = 25,
  country?: string,
): Promise<NormalizedTrack[]> {
  const url =
    `https://itunes.apple.com/search?term=${encodeURIComponent(q)}` +
    `&entity=song&limit=${Math.min(Math.max(limit, 1), 50)}` +
    `&country=${normalizeCountry(country)}`;
  const data = await fetchJson<ITunesResponse>(url);
  return data.results
    .map(toTrack)
    .filter((t): t is NormalizedTrack => t !== null);
}

export async function lookupTrack(
  id: string,
): Promise<NormalizedTrackDetail | null> {
  const url = `https://itunes.apple.com/lookup?id=${encodeURIComponent(id)}&entity=song`;
  const data = await fetchJson<ITunesResponse>(url);
  const r = data.results.find((x) => String(x.trackId) === id) ?? data.results[0];
  if (!r) return null;
  const base = toTrack(r);
  if (!base) return null;
  return {
    ...base,
    trackNumber: r.trackNumber ?? null,
    discNumber: r.discNumber ?? null,
    country: r.country ?? null,
    explicit: r.trackExplicitness
      ? r.trackExplicitness === "explicit"
      : null,
    appleMusicUrl: r.trackViewUrl ?? null,
  };
}

interface AppleRssEntry {
  id: string;
  name: string;
  artistName: string;
  artworkUrl100?: string;
  releaseDate?: string;
  genres?: { name: string }[];
  url?: string;
}

interface AppleRssFeed {
  feed?: { results?: AppleRssEntry[] };
}

export async function chartTracks(
  country?: string,
): Promise<NormalizedTrack[]> {
  const cc = normalizeCountry(country).toLowerCase();
  const url = `https://rss.applemarketingtools.com/api/v2/${cc}/music/most-played/50/songs.json`;
  const data = await fetchJson<AppleRssFeed>(url);
  const entries = data.feed?.results ?? [];
  return entries.map((e) => ({
    id: e.id,
    title: e.name,
    artist: e.artistName,
    album: null,
    artworkUrl: upscaleArtwork(e.artworkUrl100),
    previewUrl: null,
    releaseDate: e.releaseDate ?? null,
    genre: e.genres?.[0]?.name ?? null,
    durationMs: null,
  }));
}
