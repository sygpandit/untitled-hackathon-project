import { fetchJson } from "./http";

const BASE = "https://api.songstats.com/enterprise/v1";

function key(): string | null {
  return process.env.SONGSTATS_API_KEY ?? null;
}

function headers(apikey: string): Record<string, string> {
  return { apikey, accept: "application/json" };
}

interface SearchResponse {
  results?: { songstats_track_id?: string }[];
  tracks?: { songstats_track_id?: string }[];
}

interface StatSource {
  source?: string;
  data?: Record<string, unknown>;
}

function num(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") {
    const n = Number(value.replace(/,/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

interface StatsResponse {
  stats?: StatSource[];
}

export interface NormalizedStreaming {
  spotifyStreams: number | null;
  spotifyPopularity: number | null;
  playlistReach: number | null;
  playlistCount: number | null;
  tiktokVideos: number | null;
  shazamCount: number | null;
  youtubeViews: number | null;
  platforms: { platform: string; value: number; label: string | null }[];
}

async function findTrackId(
  title: string,
  artist: string,
  apikey: string,
): Promise<string | null> {
  const url =
    `${BASE}/tracks/search?q=${encodeURIComponent(`${title} ${artist}`)}&limit=1`;
  const data = await fetchJson<SearchResponse>(url, { headers: headers(apikey) });
  const list = data.results ?? data.tracks ?? [];
  return list[0]?.songstats_track_id ?? null;
}

export async function getStreamingStats(
  title: string,
  artist: string,
): Promise<NormalizedStreaming | null> {
  const apikey = key();
  if (!apikey) return null;
  try {
    const trackId = await findTrackId(title, artist, apikey);
    if (!trackId) return null;

    const url = `${BASE}/tracks/stats?songstats_track_id=${encodeURIComponent(trackId)}`;
    const data = await fetchJson<StatsResponse>(url, {
      headers: headers(apikey),
    });
    const stats = data.stats ?? [];

    const bySource = (name: string): Record<string, unknown> =>
      stats.find((s) => s.source === name)?.data ?? {};

    const spotify = bySource("spotify");
    const tiktok = bySource("tiktok");
    const shazam = bySource("shazam");
    const youtube = bySource("youtube");

    const platforms: {
      platform: string;
      value: number;
      label: string | null;
    }[] = [];
    const push = (platform: string, value: number | null, label: string) => {
      if (value !== null) platforms.push({ platform, value, label });
    };
    push("spotify", num(spotify.streams_total), "Streams");
    push("youtube", num(youtube.video_views_total), "Views");
    push("tiktok", num(tiktok.videos_total), "Videos");
    push("shazam", num(shazam.shazams_total), "Shazams");

    return {
      spotifyStreams: num(spotify.streams_total),
      spotifyPopularity: num(spotify.popularity_current),
      playlistReach: num(spotify.playlists_reach_total),
      playlistCount: num(spotify.playlists_total),
      tiktokVideos: num(tiktok.videos_total),
      shazamCount: num(shazam.shazams_total),
      youtubeViews: num(youtube.video_views_total),
      platforms,
    };
  } catch {
    return null;
  }
}
