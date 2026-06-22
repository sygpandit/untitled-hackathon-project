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
  GetVibeCheckParams,
  GetVibeCheckResponse,
  GetLyricsIntelParams,
  GetLyricsIntelResponse,
} from "@workspace/api-zod";
import { cached } from "../lib/cache";
import { lookupTrack, searchTracks, type NormalizedTrackDetail } from "../lib/itunes";
import { getLyrics, getRichsync, getLyricsAnalysis, getCredits as getMusixmatchCredits, getSpotifyTrackId } from "../lib/musixmatch";
import { getStreamingStats, getCredits as getSongstatsCredits } from "../lib/songstats";
import { getAudioAnalysis } from "../lib/cyanite";
import { getVibeCheckRecommendations } from "../lib/gemini";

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
  const [lyrics, richsync, spotifyId] = await Promise.all([
    cached(`lyrics:${id}`, 86400, () => getLyrics(track.title, track.artist)),
    cached(`richsync:${id}`, 86400, () =>
      getRichsync(track.title, track.artist),
    ),
    cached(`spotify-id:${id}`, 86400, () =>
      getSpotifyTrackId(track.title, track.artist),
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
      spotifyUrl: spotifyId ? `https://open.spotify.com/track/${spotifyId}` : null,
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
  const credits = await cached(`credits:v3:${id}`, 86400, async () => {
    const songstatsCredits = await getSongstatsCredits(track.title, track.artist);
    if (
      songstatsCredits &&
      (songstatsCredits.people.length > 0 ||
        songstatsCredits.labels.length > 0 ||
        songstatsCredits.publishers.length > 0)
    ) {
      return songstatsCredits;
    }
    return getMusixmatchCredits(track.title, track.artist);
  });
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

router.get("/track/:id/lyrics-intel", async (req, res): Promise<void> => {
  const params = GetLyricsIntelParams.safeParse(req.params);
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
  const intel = await cached(`lyricsintel:v1:${id}`, 86400, () =>
    getLyricsAnalysis(track.title, track.artist),
  );
  res.json(
    GetLyricsIntelResponse.parse({
      trackId: id,
      meaning: intel?.meaning ?? null,
      themes: intel?.themes ?? [],
      moods: intel?.moods ?? [],
      rating: intel?.rating ?? null,
      ratingDescriptor: intel?.ratingDescriptor ?? null,
      religions: intel?.religions ?? [],
    }),
  );
});

router.get("/track/:id/vibe-check", async (req, res): Promise<void> => {
  const params = GetVibeCheckParams.safeParse(req.params);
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

  let recommendations: Array<{
    title: string;
    artist: string;
    reason: string;
    trackId: string | null;
    artworkUrl: string | null;
    previewUrl: string | null;
  }> = [];

  try {
    const cached_recs = await cached(`vibe:v1:${id}`, 86400, async () => {
      const raw = await getVibeCheckRecommendations(
        track.title,
        track.artist,
        analysis?.genres ?? [],
        analysis?.moods ?? [],
        analysis?.energy ?? null,
        analysis?.valence ?? null,
        analysis?.instruments ?? [],
      );

      const enriched = await Promise.all(
        raw.map(async (rec) => {
          try {
            const results = await searchTracks(`${rec.title} ${rec.artist}`, 1);
            const hit = results[0] ?? null;
            return {
              title: rec.title,
              artist: rec.artist,
              reason: rec.reason,
              trackId: hit?.id ?? null,
              artworkUrl: hit?.artworkUrl ?? null,
              previewUrl: hit?.previewUrl ?? null,
            };
          } catch {
            return {
              title: rec.title,
              artist: rec.artist,
              reason: rec.reason,
              trackId: null,
              artworkUrl: null,
              previewUrl: null,
            };
          }
        }),
      );

      return enriched;
    });
    recommendations = cached_recs ?? [];
  } catch {
    // Gemini quota or transient error — return empty recommendations gracefully
  }

  res.json(
    GetVibeCheckResponse.parse({
      trackId: id,
      genres: analysis?.genres ?? [],
      moods: analysis?.moods ?? [],
      recommendations,
    }),
  );
});

export default router;
