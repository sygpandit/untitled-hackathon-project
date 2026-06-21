import { fetchJson } from "./http";

const ENDPOINT = "https://api.cyanite.ai/graphql";

function key(): string | null {
  return process.env.CYANITE_API_KEY ?? null;
}

export interface NormalizedAudio {
  bpm: number | null;
  key: string | null;
  mode: string | null;
  energy: number | null;
  valence: number | null;
  danceability: number | null;
  acousticness: number | null;
  instrumentalness: number | null;
  moods: string[];
  genres: string[];
  instruments: string[];
}

interface GraphQlResponse {
  data?: {
    libraryTrackSearch?: {
      edges?: {
        node?: {
          audioAnalysisV7?: {
            result?: {
              bpm?: number;
              key?: string;
              mood?: Record<string, number>;
              genre?: Record<string, number>;
              instruments?: Record<string, number>;
              valence?: number;
              energyLevel?: string;
            };
          };
        };
      }[];
    };
  };
}

function topKeys(obj: Record<string, number> | undefined, n: number): string[] {
  if (!obj) return [];
  return Object.entries(obj)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k]) => k);
}

export async function getAudioAnalysis(
  title: string,
  artist: string,
): Promise<NormalizedAudio | null> {
  const apikey = key();
  if (!apikey) return null;

  try {
    const query = `query($searchText: String!) {
    libraryTrackSearch(first: 1, searchText: $searchText) {
      edges { node { audioAnalysisV7 { result {
        bpm key valence energyLevel
        mood genre instruments
      } } } }
    }
  }`;

    const data = await fetchJson<GraphQlResponse>(ENDPOINT, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apikey}`,
      },
      body: JSON.stringify({
        query,
        variables: { searchText: `${title} ${artist}` },
      }),
    });

    const result =
      data.data?.libraryTrackSearch?.edges?.[0]?.node?.audioAnalysisV7?.result;
    if (!result) return null;

    const energyMap: Record<string, number> = {
      low: 0.25,
      variable: 0.5,
      medium: 0.5,
      high: 0.85,
    };

    return {
      bpm: result.bpm ?? null,
      key: result.key ?? null,
      mode: null,
      energy: result.energyLevel
        ? (energyMap[result.energyLevel.toLowerCase()] ?? null)
        : null,
      valence: result.valence ?? null,
      danceability: null,
      acousticness: null,
      instrumentalness: null,
      moods: topKeys(result.mood, 5),
      genres: topKeys(result.genre, 4),
      instruments: topKeys(result.instruments, 5),
    };
  } catch {
    return null;
  }
}
