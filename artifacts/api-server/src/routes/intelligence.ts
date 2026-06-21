import { Router, type IRouter } from "express";
import {
  CreateDeepDiveBody,
  CreateDeepDiveResponse,
  AnalyzeLyricsBody,
  AnalyzeLyricsResponse,
} from "@workspace/api-zod";
import { cached } from "../lib/cache";
import {
  generateDeepDive,
  analyzeLyrics,
  isGeminiConfigured,
} from "../lib/gemini";

const router: IRouter = Router();

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80);
}

async function forwardToN8n(payload: unknown, log: { warn: Function }) {
  const webhook = process.env.N8N_WEBHOOK_URL;
  if (!webhook) return;
  try {
    await fetch(webhook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    log.warn({ err }, "n8n forward failed");
  }
}

router.post("/deep-dive", async (req, res): Promise<void> => {
  const parsed = CreateDeepDiveBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  if (!isGeminiConfigured()) {
    res.status(503).json({ error: "Deep-dive analysis is not configured" });
    return;
  }
  const { title, artist, album, releaseDate, trackId } = parsed.data;
  const key = `deepdive:${slug(title)}:${slug(artist)}`;
  try {
    const result = await cached(key, 2592000, () =>
      generateDeepDive({ title, artist, album, releaseDate }),
    );
    void forwardToN8n(
      { type: "deep-dive", trackId, title, artist, result },
      req.log,
    );
    res.json(CreateDeepDiveResponse.parse(result));
  } catch (err) {
    req.log.error({ err }, "deep-dive generation failed");
    res.status(502).json({ error: "Failed to generate deep dive" });
  }
});

router.post("/lyrics-analysis", async (req, res): Promise<void> => {
  const parsed = AnalyzeLyricsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  if (!isGeminiConfigured()) {
    res.status(503).json({ error: "Lyric analysis is not configured" });
    return;
  }
  const { title, artist, lyrics } = parsed.data;
  const key = `lyranalysis:${slug(title)}:${slug(artist)}`;
  try {
    const result = await cached(key, 2592000, () =>
      analyzeLyrics({ title, artist, lyrics }),
    );
    res.json(AnalyzeLyricsResponse.parse(result));
  } catch (err) {
    req.log.error({ err }, "lyrics-analysis generation failed");
    res.status(502).json({ error: "Failed to analyze lyrics" });
  }
});

export default router;
