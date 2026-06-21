import { Router, type IRouter } from "express";
import { createHash } from "node:crypto";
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
  streamLyricInterpretation,
  isGeminiConfigured,
} from "../lib/gemini";

const router: IRouter = Router();

function hashKey(...parts: string[]): string {
  return createHash("sha256")
    .update(parts.map((p) => p.normalize("NFC").toLowerCase()).join("\u0000"))
    .digest("hex")
    .slice(0, 32);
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
  const { title, artist, album, releaseDate, trackId, language } = parsed.data;
  const key = `deepdive:v2:${hashKey(language ?? "default", title, artist)}`;
  try {
    const result = await cached(key, 2592000, () =>
      generateDeepDive({ title, artist, album, releaseDate, language }),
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
  const { title, artist, lyrics, line, language } = parsed.data;
  const key = `lyranalysis:v2:${hashKey(
    language ?? "default",
    title,
    artist,
    line ?? "full",
  )}`;
  try {
    const result = await cached(key, 2592000, () =>
      analyzeLyrics({ title, artist, lyrics, line, language }),
    );
    void forwardToN8n(
      {
        type: "lyrics-analysis",
        mode: line ? "line" : "full",
        title,
        artist,
        line,
        language,
        result,
      },
      req.log,
    );
    res.json(AnalyzeLyricsResponse.parse(result));
  } catch (err) {
    req.log.error({ err }, "lyrics-analysis generation failed");
    res.status(502).json({ error: "Failed to analyze lyrics" });
  }
});

router.post("/lyrics-analysis/stream", async (req, res): Promise<void> => {
  const parsed = AnalyzeLyricsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  if (!isGeminiConfigured()) {
    res.status(503).json({ error: "Lyric analysis is not configured" });
    return;
  }
  const { title, artist, lyrics, line, language } = parsed.data;

  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  let assembled = "";
  try {
    for await (const chunk of streamLyricInterpretation({
      title,
      artist,
      lyrics,
      line,
      language,
    })) {
      assembled += chunk;
      res.write(chunk);
    }
    res.end();
    void forwardToN8n(
      {
        type: "lyrics-analysis",
        mode: line ? "line" : "full",
        streamed: true,
        title,
        artist,
        line,
        language,
        result: assembled,
      },
      req.log,
    );
  } catch (err) {
    req.log.error({ err }, "lyrics-analysis stream failed");
    if (!res.headersSent) {
      res.status(502).json({ error: "Failed to analyze lyric" });
    } else {
      res.end();
    }
  }
});

export default router;
