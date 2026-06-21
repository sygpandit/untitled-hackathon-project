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
        album_name?: string;
        artist_name?: string;
        track_share_url?: string;
      };
    };
  };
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
