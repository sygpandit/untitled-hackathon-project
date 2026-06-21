import { Router, type IRouter } from "express";
import {
  SearchTracksQueryParams,
  SearchTracksResponse,
  GetChartsQueryParams,
  GetChartsResponse,
  GetHistoryTodayResponse,
} from "@workspace/api-zod";
import { cached } from "../lib/cache";
import { searchTracks, chartTracks } from "../lib/itunes";
import { generateHistoryToday, isGeminiConfigured } from "../lib/gemini";

const router: IRouter = Router();

router.get("/search", async (req, res): Promise<void> => {
  const parsed = SearchTracksQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { q, limit, country } = parsed.data;
  if (typeof q !== "string" || q.trim().length === 0) {
    res.json(SearchTracksResponse.parse([]));
    return;
  }
  const cc = (country ?? "US").toString().toUpperCase();
  const cacheKey = `search:${cc}:${q.toLowerCase()}:${limit ?? 25}`;
  const results = await cached(cacheKey, 3600, () =>
    searchTracks(q, limit ?? 25, cc),
  );
  res.json(SearchTracksResponse.parse(results));
});

router.get("/charts", async (req, res): Promise<void> => {
  const parsed = GetChartsQueryParams.safeParse(req.query);
  const country = parsed.success ? parsed.data.country : undefined;
  const cc = (country ?? "US").toString().toUpperCase();
  const results = await cached(`charts:${cc}`, 3600, () => chartTracks(cc));
  res.json(GetChartsResponse.parse(results));
});

router.get("/history-today", async (req, res): Promise<void> => {
  if (!isGeminiConfigured()) {
    res.json(GetHistoryTodayResponse.parse([]));
    return;
  }
  const now = new Date();
  const monthDay = now.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
  });
  try {
    const events = await cached(`history:${monthDay}`, 43200, () =>
      generateHistoryToday(monthDay),
    );
    res.json(GetHistoryTodayResponse.parse(events));
  } catch (err) {
    req.log.warn({ err }, "history-today generation failed");
    res.json(GetHistoryTodayResponse.parse([]));
  }
});

export default router;
