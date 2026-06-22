import { fetchJson } from "./http";

const BASE = "https://api.musixmatch.com/ws/1.1";

function key(): string | null {
  return process.env.MUSIXMATCH_API_KEY ?? null;
}

interface MxmHeader {
  status_code: number;
}

interface MxmLyricsBody {
  message: {
    header: MxmHeader;
    body: {
      lyrics?: {
        lyrics_body?: string;
        lyrics_language?: string;
        lyrics_copyright?: string;
        instrumental?: number;
      };
    };
  };
}

export interface NormalizedLyrics {
  body: string | null;
  language: string | null;
  copyright: string | null;
  instrumental: boolean | null;
  provider: string;
}

export async function getLyrics(
  title: string,
  artist: string,
): Promise<NormalizedLyrics | null> {
  const apikey = key();
  if (!apikey) return null;
  try {
    const url =
      `${BASE}/matcher.lyrics.get?q_track=${encodeURIComponent(title)}` +
      `&q_artist=${encodeURIComponent(artist)}&apikey=${apikey}`;
    const data = await fetchJson<MxmLyricsBody>(url);
    if (data.message.header.status_code !== 200) return null;
    const lyrics = data.message.body.lyrics;
    if (!lyrics?.lyrics_body) return null;
    return {
      body: lyrics.lyrics_body,
      language: lyrics.lyrics_language ?? null,
      copyright: lyrics.lyrics_copyright ?? null,
      instrumental: lyrics.instrumental ? lyrics.instrumental === 1 : null,
      provider: "Musixmatch",
    };
  } catch {
    return null;
  }
}

interface MxmTrackBody {
  message: {
    header: MxmHeader;
    body: {
      track?: {
        commontrack_id?: number;
        album_name?: string;
        artist_name?: string;
        track_share_url?: string;
        track_spotify_id?: string;
      };
    };
  };
}

interface MxmRichsyncBody {
  message: {
    header: MxmHeader;
    body: {
      richsync?: {
        richsync_body?: string;
      };
    };
  };
}

interface RichsyncEntry {
  ts: number;
  te?: number;
  x: string;
}

export interface RichsyncLine {
  text: string;
  startMs: number;
  endMs: number | null;
}

interface TrackInfo {
  commontrackId: number | null;
  spotifyId: string | null;
}

async function getTrackInfo(
  title: string,
  artist: string,
  apikey: string,
): Promise<TrackInfo> {
  const url =
    `${BASE}/matcher.track.get?q_track=${encodeURIComponent(title)}` +
    `&q_artist=${encodeURIComponent(artist)}&apikey=${apikey}`;
  const data = await fetchJson<MxmTrackBody>(url);
  if (data.message.header.status_code !== 200) return { commontrackId: null, spotifyId: null };
  const track = data.message.body.track;
  return {
    commontrackId: track?.commontrack_id ?? null,
    spotifyId: track?.track_spotify_id ?? null,
  };
}

async function getCommonTrackId(
  title: string,
  artist: string,
  apikey: string,
): Promise<number | null> {
  const info = await getTrackInfo(title, artist, apikey);
  return info.commontrackId;
}

export async function getSpotifyTrackId(
  title: string,
  artist: string,
): Promise<string | null> {
  const apikey = key();
  if (!apikey) return null;
  try {
    const info = await getTrackInfo(title, artist, apikey);
    return info.spotifyId;
  } catch {
    return null;
  }
}

export async function getRichsync(
  title: string,
  artist: string,
): Promise<RichsyncLine[]> {
  const apikey = key();
  if (!apikey) return [];
  try {
    const commontrackId = await getCommonTrackId(title, artist, apikey);
    if (!commontrackId) return [];
    const url =
      `${BASE}/track.richsync.get?commontrack_id=${commontrackId}` +
      `&apikey=${apikey}`;
    const data = await fetchJson<MxmRichsyncBody>(url);
    if (data.message.header.status_code !== 200) return [];
    const raw = data.message.body.richsync?.richsync_body;
    if (!raw) return [];
    const entries = JSON.parse(raw) as RichsyncEntry[];
    if (!Array.isArray(entries)) return [];
    return entries
      .filter((e) => typeof e.x === "string" && e.x.trim().length > 0)
      .map((e) => ({
        text: e.x,
        startMs: Math.round((e.ts ?? 0) * 1000),
        endMs: typeof e.te === "number" ? Math.round(e.te * 1000) : null,
      }));
  } catch {
    return [];
  }
}

export interface LyricsTheme {
  theme: string;
  quotes: string[];
}

export interface NormalizedLyricsIntel {
  meaning: string | null;
  themes: LyricsTheme[];
  moods: string[];
  rating: string | null;
  ratingDescriptor: string | null;
  religions: string[];
}

interface MxmAnalysisBody {
  message: {
    header: MxmHeader;
    body: {
      analysis?: {
        themes?: {
          main_themes?: { theme?: string; quotes?: string[] }[];
        };
        meaning?: {
          explanation?: string;
        };
        moods?: {
          main_moods?: string[];
        };
        rating?: {
          audience?: string;
          descriptor?: string;
        };
        religion?: {
          referenced_religions?: string[];
          has_references?: boolean;
        };
      };
    };
  };
}

export async function getLyricsAnalysis(
  title: string,
  artist: string,
): Promise<NormalizedLyricsIntel | null> {
  const apikey = key();
  if (!apikey) return null;
  try {
    const commontrackId = await getCommonTrackId(title, artist, apikey);
    if (!commontrackId) return null;
    const url =
      `${BASE}/track.lyrics.analysis.get?commontrack_id=${commontrackId}` +
      `&apikey=${apikey}`;
    const data = await fetchJson<MxmAnalysisBody>(url);
    if (data.message.header.status_code !== 200) return null;
    const analysis = data.message.body.analysis;
    if (!analysis) return null;
    return {
      meaning: analysis.meaning?.explanation ?? null,
      themes: (analysis.themes?.main_themes ?? [])
        .filter((t) => t.theme)
        .map((t) => ({
          theme: t.theme!,
          quotes: t.quotes ?? [],
        })),
      moods: analysis.moods?.main_moods ?? [],
      rating: analysis.rating?.audience ?? null,
      ratingDescriptor: analysis.rating?.descriptor ?? null,
      religions:
        analysis.religion?.has_references &&
        analysis.religion.referenced_religions?.length
          ? analysis.religion.referenced_religions
          : [],
    };
  } catch {
    return null;
  }
}

export interface NormalizedCredits {
  people: { name: string; role: string }[];
  labels: string[];
  publishers: string[];
}

export async function getCredits(
  title: string,
  artist: string,
): Promise<NormalizedCredits | null> {
  const apikey = key();
  if (!apikey) return null;
  try {
    const url =
      `${BASE}/matcher.track.get?q_track=${encodeURIComponent(title)}` +
      `&q_artist=${encodeURIComponent(artist)}&apikey=${apikey}`;
    const data = await fetchJson<MxmTrackBody>(url);
    if (data.message.header.status_code !== 200) return null;
    const track = data.message.body.track;
    if (!track) return null;
    const people: { name: string; role: string }[] = [];
    if (track.artist_name) {
      people.push({ name: track.artist_name, role: "Primary Artist" });
    }
    return {
      people,
      labels: [],
      publishers: [],
    };
  } catch {
    return null;
  }
}
