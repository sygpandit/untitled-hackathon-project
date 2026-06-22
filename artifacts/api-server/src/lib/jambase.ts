import { fetchJson } from "./http";

const BASE = "https://www.jambase.com/jb-api/v1";

function key(): string | null {
  return process.env.JAMBASE_API_KEY ?? null;
}

export interface NormalizedEvent {
  id: string;
  name: string;
  venue: string | null;
  city: string | null;
  country: string | null;
  date: string | null;
  ticketUrl: string | null;
}

interface JamBaseEvent {
  identifier?: string;
  name?: string;
  startDate?: string;
  url?: string;
  location?: {
    name?: string;
    address?: {
      addressLocality?: string;
      addressCountry?: { name?: string };
    };
  };
  offers?: { url?: string }[];
}

interface JamBaseResponse {
  events?: JamBaseEvent[];
}

export async function getEvents(artist: string): Promise<NormalizedEvent[]> {
  const apikey = key();
  if (!apikey) {
    console.warn("[jambase] no API key configured");
    return [];
  }
  try {
    const url =
      `${BASE}/events?artistName=${encodeURIComponent(artist)}` +
      `&apikey=${apikey}`;
    const data = await fetchJson<Record<string, unknown>>(url);
    if (data.errors && Array.isArray(data.errors)) {
      console.warn("[jambase] API error:", JSON.stringify(data.errors[0]).slice(0, 200));
      return [];
    }
    const events = (data.events ?? []) as JamBaseEvent[];
    return events.slice(0, 20).map((e, i) => ({
      id: e.identifier ?? String(i),
      name: e.name ?? "Live Event",
      venue: e.location?.name ?? null,
      city: e.location?.address?.addressLocality ?? null,
      country: e.location?.address?.addressCountry?.name ?? null,
      date: e.startDate ?? null,
      ticketUrl: e.offers?.[0]?.url ?? e.url ?? null,
    }));
  } catch (err) {
    console.warn("[jambase] fetch error:", (err as Error).message);
    return [];
  }
}
