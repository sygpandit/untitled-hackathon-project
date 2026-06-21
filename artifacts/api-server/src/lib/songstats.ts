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
  data?: Record<string, number | undefined>;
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

    const bySource = (name: string): Record<string, number | undefined> =>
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
    const push = (
      platform: string,
      value: number | undefined,
      label: string,
    ) => {
      if (typeof value === "number") platforms.push({ platform, value, label });
    };
    push("spotify", spotify.streams_total, "Streams");
    push("youtube", youtube.video_views_total, "Views");
    push("tiktok", tiktok.videos_total, "Videos");
    push("shazam", shazam.shazams_total, "Shazams");

    return {
      spotifyStreams: spotify.streams_total ?? null,
      spotifyPopularity: spotify.popularity_current ?? null,
      playlistReach: spotify.playlists_reach_total ?? null,
      playlistCount: spotify.playlists_total ?? null,
      tiktokVideos: tiktok.videos_total ?? null,
      shazamCount: shazam.shazams_total ?? null,
      youtubeViews: youtube.video_views_total ?? null,
      platforms,
    };
  } catch {
    return null;
  }
}
