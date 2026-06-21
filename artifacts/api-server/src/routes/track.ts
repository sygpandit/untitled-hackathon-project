import { Router, type IRouter } from "express";
import {
  GetTrackParams,
  GetTrackResponse,
  GetLyricsParams,
  GetLyricsResponse,
  GetCreditsParams,
  GetCreditsResponse,
  GetStreamingStatsParams,
  GetStreamingStatsResponse,
  GetAudioAnalysisParams,
  GetAudioAnalysisResponse,
} from "@workspace/api-zod";
import { cached } from "../lib/cache";
import { lookupTrack, type NormalizedTrackDetail } from "../lib/itunes";
import { getLyrics, getCredits, getRichsync } from "../lib/musixmatch";
import { getStreamingStats } from "../lib/songstats";
import { getAudioAnalysis } from "../lib/cyanite";

const router: IRouter = Router();

function resolveTrack(id: string): Promise<NormalizedTrackDetail | null> {
  return cached(`track:${id}`, 86400, () => lookupTrack(id));
}

router.get("/track/:id", async (req, res): Promise<void> => {
  const params = GetTrackParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const track = await resolveTrack(params.data.id);
  if (!track) {
    res.status(404).json({ error: "Track not found" });
    return;
  }
  res.json(GetTrackResponse.parse(track));
});

router.get("/track/:id/lyrics", async (req, res): Promise<void> => {
  const params = GetLyricsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const id = params.data.id;
  const track = await resolveTrack(id);
  if (!track) {
    res.status(404).json({ error: "Track not found" });
    return;
  }
  const [lyrics, richsync] = await Promise.all([
    cached(`lyrics:${id}`, 86400, () => getLyrics(track.title, track.artist)),
    cached(`richsync:${id}`, 86400, () =>
      getRichsync(track.title, track.artist),
    ),
  ]);
  res.json(
    GetLyricsResponse.parse({
      trackId: id,
      body: lyrics?.body ?? null,
      language: lyrics?.language ?? null,
      copyright: lyrics?.copyright ?? null,
      provider: lyrics?.provider ?? null,
      instrumental: lyrics?.instrumental ?? null,
      richsync: richsync ?? [],
    }),
  );
});

router.get("/track/:id/credits", async (req, res): Promise<void> => {
  const params = GetCreditsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const id = params.data.id;
  const track = await resolveTrack(id);
  if (!track) {
    res.status(404).json({ error: "Track not found" });
    return;
  }
  const credits = await cached(`credits:${id}`, 86400, () =>
    getCredits(track.title, track.artist),
  );
  res.json(
    GetCreditsResponse.parse({
      trackId: id,
      people: credits?.people ?? [],
      labels: credits?.labels ?? [],
      publishers: credits?.publishers ?? [],
    }),
  );
});

router.get("/track/:id/streaming", async (req, res): Promise<void> => {
  const params = GetStreamingStatsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const id = params.data.id;
  const track = await resolveTrack(id);
  if (!track) {
    res.status(404).json({ error: "Track not found" });
    return;
  }
  const stats = await cached(`streaming:v2:${id}`, 21600, () =>
    getStreamingStats(track.title, track.artist),
  );
  res.json(
    GetStreamingStatsResponse.parse({
      trackId: id,
      spotifyStreams: stats?.spotifyStreams ?? null,
      spotifyPopularity: stats?.spotifyPopularity ?? null,
      playlistReach: stats?.playlistReach ?? null,
      playlistCount: stats?.playlistCount ?? null,
      tiktokVideos: stats?.tiktokVideos ?? null,
      shazamCount: stats?.shazamCount ?? null,
      youtubeViews: stats?.youtubeViews ?? null,
      platforms: stats?.platforms ?? [],
    }),
  );
});

router.get("/track/:id/audio-analysis", async (req, res): Promise<void> => {
  const params = GetAudioAnalysisParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const id = params.data.id;
  const track = await resolveTrack(id);
  if (!track) {
    res.status(404).json({ error: "Track not found" });
    return;
  }
  const analysis = await cached(`audio:${id}`, 86400, () =>
    getAudioAnalysis(track.title, track.artist),
  );
  res.json(
    GetAudioAnalysisResponse.parse({
      trackId: id,
      bpm: analysis?.bpm ?? null,
      key: analysis?.key ?? null,
      mode: analysis?.mode ?? null,
      energy: analysis?.energy ?? null,
      valence: analysis?.valence ?? null,
      danceability: analysis?.danceability ?? null,
      acousticness: analysis?.acousticness ?? null,
      instrumentalness: analysis?.instrumentalness ?? null,
      moods: analysis?.moods ?? [],
      genres: analysis?.genres ?? [],
      instruments: analysis?.instruments ?? [],
    }),
  );
});

export default router;
