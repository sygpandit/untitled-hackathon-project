import React, { useState, useRef, useEffect } from "react";
import { useRoute, Link } from "wouter";
import { 
  useGetTrack, getGetTrackQueryKey,
  useGetCredits, getGetCreditsQueryKey,
  useGetAudioAnalysis, getGetAudioAnalysisQueryKey,
  useGetStreamingStats, getGetStreamingStatsQueryKey,
  useGetLyrics, getGetLyricsQueryKey,
  useGetEvents, getGetEventsQueryKey,
  useGetVibeCheck, getGetVibeCheckQueryKey,
  useGetLyricsIntel, getGetLyricsIntelQueryKey,
  useCreateDeepDive,
  useAnalyzeLyrics,
  useSeparateStems,
  useSynthesizeSpeech
} from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PreferencesSelector } from "@/components/preferences-selector";
import { FavoriteButton } from "@/components/favorite-button";
import { usePreferences } from "@/hooks/use-preferences";
import { Disc3, ArrowLeft, Play, Pause, Activity, Calendar, MapPin, Ticket, BookOpen, Volume2, Mic2, Wand2, Loader2, ListMusic, User2, Sparkles, Clock3, Heart, Zap, Music2, Quote, Brain, Star, Book, Route, Moon, Sun, ExternalLink } from "lucide-react";
import { useDarkMode } from "@/hooks/use-dark-mode";
import { SiSpotify, SiTiktok, SiYoutube, SiShazam, SiApple } from "react-icons/si";
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";

function DarkToggle() {
  const { isDark, toggle } = useDarkMode();
  return (
    <button
      onClick={toggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="inline-flex items-center justify-center w-8 h-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
      data-testid="button-dark-toggle"
    >
      {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
}

function LyricsIntelSection({ trackId }: { trackId: string }) {
  const { data: intel, isLoading } = useGetLyricsIntel(trackId, {
    query: { enabled: !!trackId, queryKey: getGetLyricsIntelQueryKey(trackId) }
  });

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse" data-testid="loading-lyrics-intel">
        <Skeleton className="h-5 w-32 rounded-full" />
        <Skeleton className="h-24 w-full rounded-lg" />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-32 rounded-lg" />
          <Skeleton className="h-32 rounded-lg" />
        </div>
      </div>
    );
  }

  if (!intel || (!intel.meaning && intel.themes.length === 0 && intel.moods.length === 0)) {
    return null;
  }

  return (
    <div className="space-y-6 pb-8 border-b border-border/40 mb-8" data-testid="section-lyrics-intel">
      <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground uppercase tracking-wider">
        <Brain className="w-3.5 h-3.5" />
        <span>Lyric Intelligence · Musixmatch</span>
        {intel.rating && (
          <span className="ml-auto px-2 py-0.5 rounded border border-border text-foreground font-semibold text-xs normal-case">{intel.rating}</span>
        )}
      </div>

      {intel.meaning && (
        <div className="bg-secondary/20 border border-border/50 rounded-lg p-5" data-testid="card-lyrics-meaning">
          <p className="text-sm leading-relaxed text-foreground/85 italic">"{intel.meaning}"</p>
        </div>
      )}

      {intel.moods.length > 0 && (
        <div className="flex flex-wrap gap-2" data-testid="section-intel-moods">
          {intel.moods.map(m => (
            <span key={m} className="px-3 py-1 rounded-full text-xs font-mono capitalize bg-secondary/60 text-muted-foreground border border-border/50" data-testid={`badge-intel-mood-${m}`}>{m}</span>
          ))}
        </div>
      )}

      {intel.themes.length > 0 && (
        <div data-testid="section-intel-themes">
          <h4 className="text-sm font-mono uppercase tracking-wider text-muted-foreground mb-3">Core Themes</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {intel.themes.map((t, i) => (
              <div key={i} className="bg-card border border-border/50 rounded-lg p-4 space-y-2" data-testid={`card-intel-theme-${i}`}>
                <p className="font-semibold text-sm capitalize text-foreground">{t.theme}</p>
                {t.quotes.length > 0 && (
                  <ul className="space-y-1.5">
                    {t.quotes.slice(0, 2).map((q, j) => (
                      <li key={j} className="flex gap-2 text-xs text-muted-foreground leading-relaxed" data-testid={`quote-intel-${i}-${j}`}>
                        <Quote className="w-3 h-3 shrink-0 mt-0.5 text-primary/50" />
                        <span className="italic">"{q}"</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {intel.religions.length > 0 && (
        <p className="text-xs font-mono text-muted-foreground/60" data-testid="text-intel-religions">
          Religious references: {intel.religions.join(", ")}
        </p>
      )}
    </div>
  );
}

function DeepDiveSection({ trackId, trackTitle, trackArtist }: { trackId: string, trackTitle: string, trackArtist: string }) {
  const { mutate: generateDeepDive, isPending, data: deepDive } = useCreateDeepDive();
  const { mutate: synthesize, isPending: isTtsPending, data: ttsData } = useSynthesizeSpeech();
  const { language } = usePreferences();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const handleGenerate = () => {
    generateDeepDive({ data: { trackId, title: trackTitle, artist: trackArtist, language } });
  };

  const handleTts = () => {
    if (deepDive?.overview) {
      synthesize({ data: { text: deepDive.overview } });
    }
  };

  useEffect(() => {
    if (ttsData && audioRef.current) {
      const src = `data:${ttsData.contentType || 'audio/mp3'};base64,${ttsData.audioBase64}`;
      audioRef.current.src = src;
      audioRef.current.play();
      setIsPlaying(true);
    }
  }, [ttsData]);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  if (!deepDive && !isPending) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-secondary/20 rounded-lg border border-border/50 text-center">
        <Wand2 className="w-12 h-12 text-primary mb-4" />
        <h3 className="text-xl font-serif mb-2 text-foreground">Generate a Deep Dive</h3>
        <p className="text-muted-foreground max-w-md mb-6">Our AI music historian will analyze the cultural impact, historical context, and musical legacy of this track.</p>
        <Button onClick={handleGenerate} className="gap-2" data-testid="button-generate-deepdive"><Wand2 className="w-4 h-4" /> Start Analysis</Button>
      </div>
    );
  }

  if (isPending) {
    return (
      <div className="p-12 bg-secondary/20 rounded-lg border border-border/50 flex flex-col items-center justify-center space-y-4" data-testid="loading-deepdive">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="font-mono text-sm animate-pulse text-muted-foreground">The archivist is digging through the crates...</p>
      </div>
    );
  }

  if (!deepDive) return null;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700" data-testid="section-deepdive">
      <div className="prose prose-stone dark:prose-invert max-w-none">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-2xl font-serif m-0 text-foreground">Overview</h3>
          <Button variant="outline" size="sm" onClick={ttsData ? togglePlay : handleTts} disabled={isTtsPending} className="gap-2" data-testid="button-narrate">
            {isTtsPending ? <Loader2 className="w-4 h-4 animate-spin" /> : ttsData ? (isPlaying ? <Pause className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />) : <Mic2 className="w-4 h-4" />}
            {ttsData ? (isPlaying ? 'Pause Narration' : 'Play Narration') : 'Narrate Overview'}
          </Button>
        </div>
        <audio ref={audioRef} onEnded={() => setIsPlaying(false)} className="hidden" data-testid="audio-narration" />
        <p className="text-lg leading-relaxed text-foreground/90" data-testid="text-deepdive-overview">{deepDive.overview}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {deepDive.historicalContext && (
          <Card data-testid="card-historical-context">
            <CardHeader><CardTitle className="font-serif">Historical Context</CardTitle></CardHeader>
            <CardContent><p className="text-sm leading-relaxed text-muted-foreground">{deepDive.historicalContext}</p></CardContent>
          </Card>
        )}
        {deepDive.culturalImpact && (
          <Card data-testid="card-cultural-impact">
            <CardHeader><CardTitle className="font-serif">Cultural Impact</CardTitle></CardHeader>
            <CardContent><p className="text-sm leading-relaxed text-muted-foreground">{deepDive.culturalImpact}</p></CardContent>
          </Card>
        )}
      </div>

      {deepDive.funFacts && deepDive.funFacts.length > 0 && (
        <div data-testid="section-funfacts">
          <h3 className="text-xl font-serif mb-4 text-foreground">Crate Digger Facts</h3>
          <ul className="space-y-3">
            {deepDive.funFacts.map((fact, i) => (
              <li key={i} className="flex gap-3 text-sm text-foreground/80" data-testid={`text-funfact-${i}`}>
                <Disc3 className="w-5 h-5 text-primary shrink-0" />
                <span className="leading-relaxed">{fact}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function formatTimestamp(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function LineAnalysisDrawer({
  trackTitle,
  trackArtist,
  fullLyrics,
  activeLine,
  open,
  onOpenChange,
}: {
  trackTitle: string;
  trackArtist: string;
  fullLyrics: string;
  activeLine: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { language } = usePreferences();
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"idle" | "streaming" | "done" | "error">("idle");

  useEffect(() => {
    if (!open || !activeLine) return;
    const controller = new AbortController();
    setText("");
    setStatus("streaming");

    (async () => {
      try {
        const res = await fetch("/api/lyrics-analysis/stream", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title: trackTitle,
            artist: trackArtist,
            line: activeLine,
            lyrics: fullLyrics || undefined,
            language,
          }),
          signal: controller.signal,
        });
        if (!res.ok || !res.body) throw new Error(`stream failed: ${res.status}`);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let received = false;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          if (chunk) {
            received = true;
            setText((prev) => prev + chunk);
          }
        }
        setStatus(received ? "done" : "error");
      } catch (err) {
        if ((err as { name?: string }).name !== "AbortError") setStatus("error");
      }
    })();

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeLine]);

  const paragraphs = text.split(/\n{2,}/).filter((p) => p.trim().length > 0);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-hidden flex flex-col" data-testid="drawer-line-analysis">
        <SheetHeader className="text-left">
          <SheetTitle className="font-serif text-2xl flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" /> Line Analysis
          </SheetTitle>
          <SheetDescription className="text-xs font-mono uppercase tracking-wider text-muted-foreground mt-1" data-testid="text-line-subtitle">
            Meaning, mood, and narrative context
          </SheetDescription>
          <SheetDescription className="font-serif italic text-base text-foreground/80 border-l-2 border-primary pl-3 mt-2" data-testid="text-active-line">
            "{activeLine}"
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 -mx-6 px-6 mt-4">
          {status === "streaming" && text.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center" data-testid="loading-line-analysis">
              <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
              <p className="font-mono text-sm animate-pulse text-muted-foreground">Reading between the lines...</p>
            </div>
          )}

          {text.length > 0 && (
            <div className="space-y-4 pb-8" data-testid="section-line-analysis">
              {paragraphs.map((para, i) => (
                <p
                  key={i}
                  className="text-sm leading-relaxed text-foreground/90"
                  data-testid={`text-line-interpretation-${i}`}
                >
                  {para}
                  {status === "streaming" && i === paragraphs.length - 1 && (
                    <span className="inline-block w-1.5 h-4 ml-0.5 -mb-0.5 bg-primary/70 animate-pulse" aria-hidden="true" />
                  )}
                </p>
              ))}
            </div>
          )}

          {status === "error" && text.length === 0 && (
            <p className="text-sm text-muted-foreground py-16 text-center" data-testid="text-line-analysis-failed">
              Couldn't analyze this line. Try another.
            </p>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}

function LyricsSection({ trackId, trackTitle, trackArtist }: { trackId: string, trackTitle: string, trackArtist: string }) {
  const { data: lyrics, isLoading: isLyricsLoading } = useGetLyrics(trackId, {
    query: { enabled: !!trackId, queryKey: getGetLyricsQueryKey(trackId) }
  });

  const { language } = usePreferences();
  const { mutate: analyzeWhole, isPending: isWholePending, data: wholeAnalysis } = useAnalyzeLyrics();

  const [activeLine, setActiveLine] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (isLyricsLoading) return <Skeleton className="h-96" data-testid="skeleton-lyrics" />;
  if (!lyrics?.body) return <p className="text-muted-foreground italic" data-testid="text-no-lyrics">No lyrics available for this track.</p>;

  const hasRichsync = (lyrics.richsync?.length ?? 0) > 0;
  const lines: { text: string; startMs: number | null }[] = hasRichsync
    ? lyrics.richsync!.map((l) => ({ text: l.text, startMs: l.startMs }))
    : lyrics.body.split("\n").map((text) => ({ text, startMs: null }));

  const openLine = (text: string) => {
    setActiveLine(text);
    setDrawerOpen(true);
  };

  return (
    <div className="max-w-3xl mx-auto" data-testid="section-lyrics">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3">
            <h3 className="font-bold text-2xl text-foreground">Lyrics</h3>
            {lyrics.spotifyUrl && (
              <a
                href={lyrics.spotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1DB954]/10 text-[#1DB954] text-xs font-semibold border border-[#1DB954]/20 hover:bg-[#1DB954]/20 transition-colors"
                data-testid="link-spotify"
              >
                <SiSpotify className="w-3 h-3" /> Open in Spotify
              </a>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            {hasRichsync ? "Time-synced — tap any line to decode it" : "Tap any line to decode its meaning"}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          disabled={isWholePending}
          onClick={() => analyzeWhole({ data: { trackId, title: trackTitle, artist: trackArtist, lyrics: lyrics.body || undefined, language } })}
          data-testid="button-analyze-lyrics"
        >
          {isWholePending ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookOpen className="w-4 h-4" />}
          Analyze Full Song
        </Button>
      </div>

      {wholeAnalysis && (
        <div className="mb-8 space-y-6 animate-in fade-in duration-500" data-testid="section-whole-analysis">
          <div className="p-5 bg-primary/5 rounded-lg border-l-2 border-primary">
            <h4 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-2">Song Summary</h4>
            <p className="text-sm leading-relaxed text-foreground/90 mb-4" data-testid="text-whole-summary">{wholeAnalysis.summary}</p>
            {wholeAnalysis.themes && wholeAnalysis.themes.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {wholeAnalysis.themes.map((theme, i) => (
                  <span key={i} className="px-3 py-1 bg-secondary text-secondary-foreground text-xs font-mono rounded-full" data-testid={`badge-whole-theme-${i}`}>{theme}</span>
                ))}
              </div>
            )}
          </div>

          {wholeAnalysis.narrative && (
            <div className="bg-card border border-border/50 rounded-lg p-5 space-y-4" data-testid="section-whole-narrative">
              <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground uppercase tracking-wider">
                <Route className="w-3.5 h-3.5" />
                <span>Narrative</span>
              </div>
              <div className="space-y-3">
                <div>
                  <h5 className="text-xs font-mono uppercase text-muted-foreground mb-1">Story Arc</h5>
                  <p className="text-sm leading-relaxed text-foreground/90" data-testid="text-narrative-arc">{wholeAnalysis.narrative.narrativeArc}</p>
                </div>
                <div>
                  <h5 className="text-xs font-mono uppercase text-muted-foreground mb-1">Emotional Journey</h5>
                  <p className="text-sm leading-relaxed text-foreground/90" data-testid="text-narrative-journey">{wholeAnalysis.narrative.emotionalJourney}</p>
                </div>
                {wholeAnalysis.narrative.plotPoints && wholeAnalysis.narrative.plotPoints.length > 0 && (
                  <div>
                    <h5 className="text-xs font-mono uppercase text-muted-foreground mb-1">Plot Points</h5>
                    <ul className="space-y-1">
                      {wholeAnalysis.narrative.plotPoints.map((pt, i) => (
                        <li key={i} className="text-sm text-foreground/90 flex items-start gap-2" data-testid={`text-narrative-plot-${i}`}>
                          <span className="text-primary/60 mt-1">&#9679;</span>
                          {pt}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div>
                  <h5 className="text-xs font-mono uppercase text-muted-foreground mb-1">Character Perspective</h5>
                  <p className="text-sm leading-relaxed text-foreground/90" data-testid="text-narrative-perspective">{wholeAnalysis.narrative.characterPerspective}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="bg-secondary/10 p-4 md:p-6 rounded-lg border border-border/30">
        <ol className="space-y-0.5" data-testid="list-lyric-lines">
          {lines.map((line, i) => {
            const trimmed = line.text.trim();
            if (trimmed.length === 0) return <li key={i} className="h-3" aria-hidden="true" />;
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => openLine(trimmed)}
                  className="group w-full text-left flex items-baseline gap-3 rounded-md px-3 py-1.5 hover-elevate transition-colors"
                  data-testid={`button-lyric-line-${i}`}
                >
                  {line.startMs !== null && (
                    <span className="font-mono text-[10px] text-muted-foreground/60 tabular-nums shrink-0 flex items-center gap-1 pt-0.5" data-testid={`text-lyric-time-${i}`}>
                      <Clock3 className="w-2.5 h-2.5" />{formatTimestamp(line.startMs)}
                    </span>
                  )}
                  <span className="font-bold leading-relaxed text-xl md:text-2xl text-foreground/85 group-hover:text-foreground transition-colors tracking-tight">
                    {trimmed}
                  </span>
                  <Sparkles className="w-3.5 h-3.5 text-primary opacity-0 group-hover:opacity-100 transition-opacity ml-auto shrink-0 self-center" />
                </button>
              </li>
            );
          })}
        </ol>
        {lyrics.copyright && <p className="text-xs text-muted-foreground mt-6 border-t border-border/50 pt-4" data-testid="text-lyrics-copyright">{lyrics.copyright}</p>}
        {lyrics.provider && <p className="text-[10px] font-mono text-muted-foreground/60 mt-2" data-testid="text-lyrics-provider">Lyrics via {lyrics.provider}</p>}
      </div>

      <LineAnalysisDrawer
        trackTitle={trackTitle}
        trackArtist={trackArtist}
        fullLyrics={lyrics.body || ""}
        activeLine={activeLine}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
      />
    </div>
  );
}

function VibeCheckSection({ trackId }: { trackId: string }) {
  const [playingUrl, setPlayingUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const { data: vibe, isLoading } = useGetVibeCheck(trackId, {
    query: { enabled: !!trackId, queryKey: getGetVibeCheckQueryKey(trackId) }
  });

  const togglePlay = (url: string) => {
    if (!audioRef.current) return;
    if (playingUrl === url) {
      audioRef.current.pause();
      setPlayingUrl(null);
    } else {
      audioRef.current.src = url;
      audioRef.current.play();
      setPlayingUrl(url);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6" data-testid="loading-vibe-check">
        <div className="flex flex-wrap gap-2">
          {[1,2,3].map(i => <Skeleton key={i} className="h-6 w-20 rounded-full" />)}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-52 rounded-lg" />)}
        </div>
      </div>
    );
  }

  if (!vibe) return <p className="text-muted-foreground" data-testid="text-no-vibe">No vibe data available.</p>;

  return (
    <div className="space-y-8" data-testid="section-vibe-check">
      <audio ref={audioRef} onEnded={() => setPlayingUrl(null)} />

      {(vibe.genres.length > 0 || vibe.moods.length > 0) && (
        <div className="space-y-3">
          {vibe.genres.length > 0 && (
            <div className="flex flex-wrap gap-2" data-testid="section-vibe-genres">
              {vibe.genres.map(g => (
                <span key={g} className="px-3 py-1 rounded-full text-xs font-mono font-medium bg-primary/10 text-primary border border-primary/20" data-testid={`badge-vibe-genre-${g}`}>{g}</span>
              ))}
            </div>
          )}
          {vibe.moods.length > 0 && (
            <div className="flex flex-wrap gap-2" data-testid="section-vibe-moods">
              {vibe.moods.map(m => (
                <span key={m} className="px-3 py-1 rounded-full text-xs font-mono bg-secondary/60 text-muted-foreground border border-border/50" data-testid={`badge-vibe-mood-${m}`}>{m}</span>
              ))}
            </div>
          )}
        </div>
      )}

      {vibe.recommendations.length === 0 ? (
        <p className="text-muted-foreground italic" data-testid="text-no-recommendations">No similar tracks found.</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4" data-testid="grid-vibe-recommendations">
          {vibe.recommendations.map((rec, i) => (
            <div
              key={i}
              className="group relative bg-card border border-border rounded-lg overflow-hidden hover:border-primary/40 transition-all hover:shadow-lg"
              data-testid={`card-vibe-rec-${i}`}
            >
              <div className="aspect-square bg-secondary/20 relative overflow-hidden">
                {rec.artworkUrl ? (
                  <img src={rec.artworkUrl} alt={rec.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground/30">
                    <Music2 className="w-12 h-12" />
                  </div>
                )}
                {rec.previewUrl && (
                  <button
                    onClick={() => togglePlay(rec.previewUrl!)}
                    className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity"
                    data-testid={`btn-play-vibe-${i}`}
                  >
                    {playingUrl === rec.previewUrl
                      ? <Pause className="w-10 h-10 text-white drop-shadow-lg" />
                      : <Play className="w-10 h-10 text-white drop-shadow-lg fill-white" />
                    }
                  </button>
                )}
              </div>
              <div className="p-3 space-y-2">
                {rec.trackId ? (
                  <Link href={`/track/${rec.trackId}`} className="block hover:text-primary transition-colors">
                    <p className="font-semibold text-sm leading-tight text-foreground line-clamp-1">{rec.title}</p>
                    <p className="text-xs text-muted-foreground font-mono mt-0.5 line-clamp-1">{rec.artist}</p>
                  </Link>
                ) : (
                  <>
                    <p className="font-semibold text-sm leading-tight text-foreground line-clamp-1">{rec.title}</p>
                    <p className="text-xs text-muted-foreground font-mono mt-0.5 line-clamp-1">{rec.artist}</p>
                  </>
                )}
                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3 border-t border-border/40 pt-2">{rec.reason}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AudioAnalysisSection({ trackId }: { trackId: string }) {
  const { data: analysis, isLoading } = useGetAudioAnalysis(trackId, {
    query: { enabled: !!trackId, queryKey: getGetAudioAnalysisQueryKey(trackId) }
  });

  if (isLoading) return <Skeleton className="h-64" data-testid="skeleton-audio-analysis" />;
  if (!analysis) return <p className="text-muted-foreground" data-testid="text-no-audio-analysis">No audio analysis available.</p>;

  const radarData = [
    { subject: 'Energy', A: (analysis.energy || 0) * 100 },
    { subject: 'Valence', A: (analysis.valence || 0) * 100 },
    { subject: 'Dance', A: (analysis.danceability || 0) * 100 },
    { subject: 'Acoustic', A: (analysis.acousticness || 0) * 100 },
    { subject: 'Instrumental', A: (analysis.instrumentalness || 0) * 100 },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center" data-testid="section-audio-analysis">
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-secondary/30 rounded-lg border border-border/50">
            <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider mb-1">BPM / Tempo</p>
            <p className="text-3xl font-bold text-foreground" data-testid="text-bpm">{Math.round(analysis.bpm || 0)}</p>
          </div>
          <div className="p-4 bg-secondary/30 rounded-lg border border-border/50">
            <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider mb-1">Key</p>
            <p className="text-3xl font-bold text-foreground" data-testid="text-key">{analysis.key || '?'}{analysis.mode === 'minor' ? 'm' : ''}</p>
          </div>
        </div>

        {analysis.genres && analysis.genres.length > 0 && (
          <div>
            <h4 className="text-sm font-mono text-muted-foreground uppercase tracking-wider mb-2">Sonic Fingerprint</h4>
            <div className="flex flex-wrap gap-2">
              {analysis.genres.map(g => <span key={g} className="px-2 py-1 bg-card border border-border text-foreground text-xs rounded-md" data-testid={`badge-genre-${g}`}>{g}</span>)}
            </div>
          </div>
        )}
      </div>

      <div className="h-[300px] w-full" data-testid="chart-audio-analysis">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
            <PolarGrid stroke="var(--color-border)" />
            <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--color-muted-foreground)', fontSize: 12, fontFamily: 'var(--font-mono)' }} />
            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
            <Radar name="Track" dataKey="A" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.3} />
            <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--foreground))' }} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function StemsPlayer({ audioUrl }: { audioUrl: string }) {
  const { mutate: separate, isPending, data: stemsResult } = useSeparateStems();
  
  if (!stemsResult && !isPending) {
    return (
      <Button variant="outline" onClick={() => separate({ data: { audioUrl } })} className="gap-2 w-full mt-4" data-testid="button-stems">
        <Activity className="w-4 h-4" /> Separate Audio Stems
      </Button>
    )
  }

  if (isPending || stemsResult?.status === 'processing') {
    return (
      <div className="flex items-center justify-center gap-3 py-4 mt-4 bg-secondary/20 rounded-md border border-border" data-testid="loading-stems">
        <Loader2 className="w-4 h-4 animate-spin text-primary" />
        <span className="text-sm font-mono text-muted-foreground">Demuxing audio...</span>
      </div>
    );
  }

  if (stemsResult?.stems) {
    return (
      <div className="mt-6 space-y-4" data-testid="section-stems">
        <h4 className="text-sm font-mono uppercase tracking-wider text-muted-foreground">Isolated Stems</h4>
        <div className="space-y-3">
          {stemsResult.stems.map((stem, i) => (
            <div key={i} className="flex items-center gap-4 bg-secondary/10 p-3 rounded border border-border/30" data-testid={`item-stem-${stem.name}`}>
              <span className="text-sm font-medium w-24 capitalize text-foreground">{stem.name}</span>
              <audio controls src={stem.url} className="h-8 flex-1" data-testid={`audio-stem-${stem.name}`} />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return null;
}

export default function TrackDeepDive() {
  const [, params] = useRoute("/track/:id");
  const id = params?.id || "";

  const { data: track, isLoading: isTrackLoading } = useGetTrack(id, {
    query: { enabled: !!id, queryKey: getGetTrackQueryKey(id) }
  });

  const { data: credits, isLoading: isCreditsLoading } = useGetCredits(id, {
    query: { enabled: !!id, queryKey: getGetCreditsQueryKey(id) }
  });

  const { data: streaming, isLoading: isStreamingLoading } = useGetStreamingStats(id, {
    query: { enabled: !!id, queryKey: getGetStreamingStatsQueryKey(id) }
  });

  const { data: events, isLoading: isEventsLoading } = useGetEvents(
    { artist: track?.artist || "" }, 
    { query: { enabled: !!track?.artist, queryKey: getGetEventsQueryKey({ artist: track?.artist || "" }) } }
  );

  const { data: audioAnalysis } = useGetAudioAnalysis(id, {
    query: { enabled: !!id, queryKey: getGetAudioAnalysisQueryKey(id) }
  });

  if (isTrackLoading) {
    return (
      <div className="min-h-screen bg-background p-8 container mx-auto">
         <Skeleton className="w-32 h-6 mb-12" data-testid="skeleton-track-header" />
         <div className="flex flex-col md:flex-row gap-12">
           <Skeleton className="w-full md:w-80 aspect-square rounded-md shrink-0" data-testid="skeleton-track-artwork" />
           <div className="flex-1 space-y-6">
             <Skeleton className="h-16 w-3/4" />
             <Skeleton className="h-8 w-1/2" />
             <div className="flex gap-4 pt-4"><Skeleton className="w-24 h-8" /><Skeleton className="w-24 h-8" /></div>
           </div>
         </div>
      </div>
    )
  }

  if (!track) return <div className="p-8 text-center text-muted-foreground" data-testid="text-track-not-found">Track not found</div>;

  return (
    <div className="min-h-screen bg-background pb-32">
      {/* Header */}
      <header className="bg-card border-b border-border/40 relative overflow-hidden">
        {/* Blurred background effect */}
        {track.artworkUrl && (
          <div className="absolute inset-0 z-0 opacity-5 dark:opacity-10 pointer-events-none blur-3xl scale-110" style={{ backgroundImage: `url(${track.artworkUrl})`, backgroundPosition: 'center', backgroundSize: 'cover' }} />
        )}
        
        <div className="container mx-auto px-4 py-8 md:py-16 relative z-10">
          <div className="flex items-center justify-between mb-8 md:mb-12">
            <Link href="/" className="inline-flex items-center gap-2 text-sm font-mono text-muted-foreground hover:text-primary transition-colors" data-testid="link-back-search">
              <ArrowLeft className="w-4 h-4" /> Back to Crates
            </Link>
            <div className="flex items-center gap-3">
              <DarkToggle />
              <Link href="/my-digs" className="inline-flex items-center gap-2 text-sm font-mono text-muted-foreground hover:text-primary transition-colors" data-testid="link-my-digs">
                <Heart className="w-4 h-4" /> My Digs
              </Link>
            </div>
          </div>
          
          <div className="flex flex-col md:flex-row gap-8 md:gap-12 items-start">
            <div className="w-full max-w-[280px] md:w-80 aspect-square shrink-0 rounded-sm overflow-hidden shadow-2xl bg-secondary relative group mx-auto md:mx-0">
              {track.artworkUrl ? (
                <img src={track.artworkUrl} alt={track.title} className="w-full h-full object-cover" data-testid="img-track-artwork" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground opacity-20"><Disc3 className="w-24 h-24" /></div>
              )}
            </div>
            
            <div className="flex-1 space-y-6 text-center md:text-left">
              <div className="space-y-2">
                <h1 className="text-4xl md:text-6xl lg:text-7xl font-black tracking-tight leading-none text-foreground balance-text" data-testid="text-track-title">{track.title}</h1>
                <p className="text-2xl md:text-3xl text-muted-foreground font-semibold" data-testid="text-track-artist">{track.artist}</p>
              </div>

              <div className="flex justify-center md:justify-start">
                <FavoriteButton track={track} />
              </div>
              
              <div className="flex flex-wrap gap-4 text-sm font-mono text-muted-foreground justify-center md:justify-start pt-4">
                {track.album && <span className="flex items-center gap-1.5" data-testid="text-track-album"><Disc3 className="w-4 h-4" /> {track.album}</span>}
                {track.releaseDate && <span className="flex items-center gap-1.5" data-testid="text-track-date"><Calendar className="w-4 h-4" /> {track.releaseDate.substring(0, 4)}</span>}
                {track.genre && <span className="bg-secondary/50 px-2 py-0.5 rounded text-foreground border border-border/50" data-testid="text-track-genre">{track.genre}</span>}
                {track.durationMs && <span className="flex items-center gap-1.5" data-testid="text-track-duration"><ListMusic className="w-4 h-4" /> {Math.floor(track.durationMs / 60000)}:{(Math.floor((track.durationMs % 60000) / 1000)).toString().padStart(2, '0')}</span>}
              </div>

              {audioAnalysis?.genres && audioAnalysis.genres.length > 0 && (
                <div className="flex flex-wrap gap-2 justify-center md:justify-start" data-testid="section-header-genres">
                  {audioAnalysis.genres.map(g => (
                    <span key={g} className="px-3 py-1 rounded-full text-xs font-mono font-medium bg-primary/10 text-primary border border-primary/20" data-testid={`badge-header-genre-${g}`}>{g}</span>
                  ))}
                </div>
              )}

              {track.previewUrl && (
                <div className="pt-6 max-w-md mx-auto md:mx-0">
                  <h4 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-3">Audio Preview</h4>
                  <audio controls src={track.previewUrl} className="w-full h-10" data-testid="audio-preview" />
                  <StemsPlayer audioUrl={track.previewUrl} />
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        <Tabs defaultValue="deepdive" className="w-full" data-testid="tabs-track-details">
          <TabsList className="w-full flex-wrap h-auto p-1 mb-8 bg-secondary/20">
            <TabsTrigger value="deepdive" className="flex-1 min-w-[120px] font-mono text-sm py-3" data-testid="tab-deepdive"><Wand2 className="w-4 h-4 mr-2" /> The Story</TabsTrigger>
            <TabsTrigger value="lyrics" className="flex-1 min-w-[120px] font-mono text-sm py-3" data-testid="tab-lyrics"><BookOpen className="w-4 h-4 mr-2" /> Lyrics</TabsTrigger>
            <TabsTrigger value="credits" className="flex-1 min-w-[120px] font-mono text-sm py-3" data-testid="tab-credits"><User2 className="w-4 h-4 mr-2" /> Credits</TabsTrigger>
            <TabsTrigger value="stats" className="flex-1 min-w-[120px] font-mono text-sm py-3" data-testid="tab-stats"><Activity className="w-4 h-4 mr-2" /> Data</TabsTrigger>
            <TabsTrigger value="vibe" className="flex-1 min-w-[120px] font-mono text-sm py-3" data-testid="tab-vibe"><Zap className="w-4 h-4 mr-2" /> Vibe Check</TabsTrigger>
            <TabsTrigger value="tour" className="flex-1 min-w-[120px] font-mono text-sm py-3" data-testid="tab-tour"><Ticket className="w-4 h-4 mr-2" /> Tour</TabsTrigger>
          </TabsList>

          <TabsContent value="deepdive" className="mt-0">
            <LyricsIntelSection trackId={track.id} />
            <DeepDiveSection trackId={track.id} trackTitle={track.title} trackArtist={track.artist} />
          </TabsContent>

          <TabsContent value="lyrics" className="mt-0">
            <LyricsSection trackId={track.id} trackTitle={track.title} trackArtist={track.artist} />
          </TabsContent>

          <TabsContent value="credits" className="mt-0 space-y-12">
            <section>
              <h2 className="text-2xl font-serif mb-6 text-foreground">Personnel</h2>
              {isCreditsLoading ? <Skeleton className="h-48" data-testid="skeleton-credits" /> : credits?.people?.length ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {credits.people.map((person, i) => (
                    <div key={i} className="p-4 bg-secondary/10 rounded-sm border border-border/50 hover:bg-secondary/30 transition-colors" data-testid={`card-credit-${i}`}>
                      <p className="font-semibold text-sm leading-tight text-foreground">{person.name}</p>
                      <p className="text-xs text-muted-foreground font-mono mt-2 capitalize">{person.role.replace(/_/g, ' ')}</p>
                    </div>
                  ))}
                </div>
              ) : <p className="text-muted-foreground italic" data-testid="text-no-credits">No detailed personnel data found.</p>}
            </section>

            {credits?.labels && credits.labels.length > 0 && (
              <section data-testid="section-labels">
                <h2 className="text-2xl font-serif mb-6 text-foreground">Label</h2>
                <div className="flex flex-wrap gap-3">
                  {credits.labels.map((label, i) => (
                    <span key={i} className="px-4 py-2 bg-primary/10 text-primary text-sm font-mono rounded border border-primary/20" data-testid={`badge-label-${i}`}>{label}</span>
                  ))}
                </div>
              </section>
            )}

            {credits?.publishers && credits.publishers.length > 0 && (
              <section data-testid="section-publishers">
                <h2 className="text-2xl font-serif mb-6 text-foreground">Publisher</h2>
                <div className="flex flex-wrap gap-3">
                  {credits.publishers.map((pub, i) => (
                    <span key={i} className="px-4 py-2 bg-primary/10 text-primary text-sm font-mono rounded border border-primary/20" data-testid={`badge-publisher-${i}`}>{pub}</span>
                  ))}
                </div>
              </section>
            )}
          </TabsContent>

          <TabsContent value="vibe" className="mt-0">
            <div className="space-y-4">
              <div className="flex items-center gap-3 mb-6">
                <Zap className="w-6 h-6 text-primary" />
                <div>
                  <h2 className="text-2xl font-serif text-foreground">Vibe Check</h2>
                  <p className="text-sm text-muted-foreground font-mono mt-0.5">Tracks with a similar sonic fingerprint, curated by Cyanite + Gemini</p>
                </div>
              </div>
              <VibeCheckSection trackId={track.id} />
            </div>
          </TabsContent>

          <TabsContent value="stats" className="mt-0 space-y-16">
            <section>
              <h2 className="text-2xl font-serif mb-6 text-foreground">Sonic Profile</h2>
              <AudioAnalysisSection trackId={track.id} />
            </section>

            <section>
              <h2 className="text-2xl font-serif mb-6 text-foreground">Streaming Footprint</h2>
              {isStreamingLoading ? <Skeleton className="h-64" data-testid="skeleton-streaming" /> : streaming ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4" data-testid="section-streaming">
                  {streaming.spotifyStreams && (
                    <Card className="bg-[#1DB954]/5 border-[#1DB954]/20" data-testid="card-stat-spotify">
                      <CardContent className="p-6 text-center space-y-2">
                        <SiSpotify className="w-8 h-8 mx-auto text-[#1DB954]" />
                        <p className="text-2xl font-serif font-bold text-foreground">{streaming.spotifyStreams.toLocaleString()}</p>
                        <p className="text-xs font-mono uppercase text-muted-foreground">Streams</p>
                      </CardContent>
                    </Card>
                  )}
                  {streaming.youtubeViews && (
                    <Card className="bg-[#FF0000]/5 border-[#FF0000]/20" data-testid="card-stat-youtube">
                      <CardContent className="p-6 text-center space-y-2">
                        <SiYoutube className="w-8 h-8 mx-auto text-[#FF0000]" />
                        <p className="text-2xl font-serif font-bold text-foreground">{streaming.youtubeViews.toLocaleString()}</p>
                        <p className="text-xs font-mono uppercase text-muted-foreground">Views</p>
                      </CardContent>
                    </Card>
                  )}
                  {streaming.tiktokVideos && (
                    <Card className="bg-foreground/5 border-foreground/10" data-testid="card-stat-tiktok">
                      <CardContent className="p-6 text-center space-y-2">
                        <SiTiktok className="w-8 h-8 mx-auto text-foreground" />
                        <p className="text-2xl font-serif font-bold text-foreground">{streaming.tiktokVideos.toLocaleString()}</p>
                        <p className="text-xs font-mono uppercase text-muted-foreground">Videos</p>
                      </CardContent>
                    </Card>
                  )}
                  {streaming.shazamCount && (
                    <Card className="bg-[#0088FF]/5 border-[#0088FF]/20" data-testid="card-stat-shazam">
                      <CardContent className="p-6 text-center space-y-2">
                        <SiShazam className="w-8 h-8 mx-auto text-[#0088FF]" />
                        <p className="text-2xl font-serif font-bold text-foreground">{streaming.shazamCount.toLocaleString()}</p>
                        <p className="text-xs font-mono uppercase text-muted-foreground">Shazams</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              ) : <p className="text-muted-foreground italic" data-testid="text-no-streaming">No streaming data available.</p>}
            </section>
          </TabsContent>

          <TabsContent value="tour" className="mt-0">
            {isEventsLoading ? (
              <Skeleton className="h-48" data-testid="skeleton-events" />
            ) : events && events.length > 0 ? (
              <>
                <h2 className="text-2xl font-serif mb-6 text-foreground">Upcoming Shows</h2>
                <div className="space-y-4">
                  {events.map((event) => (
                    <div key={event.id} className="flex flex-col sm:flex-row items-center justify-between p-5 bg-card border border-border rounded-md hover:border-primary/50 transition-colors gap-4" data-testid={`card-event-${event.id}`}>
                      <div className="flex-1 min-w-0 w-full">
                        <div className="flex items-center gap-3 mb-1">
                          <span className="text-primary font-mono text-sm font-bold bg-primary/10 px-2 py-0.5 rounded">{event.date}</span>
                          <h4 className="font-semibold truncate text-foreground">{event.name}</h4>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground font-mono">
                          {event.venue && <span className="flex items-center gap-1 truncate"><MapPin className="w-3 h-3 shrink-0" /> {event.venue}</span>}
                          {event.city && <span className="truncate">{event.city}{event.country ? `, ${event.country}` : ''}</span>}
                        </div>
                      </div>
                      {event.ticketUrl && (
                        <Button asChild size="sm" className="w-full sm:w-auto shrink-0">
                          <a href={event.ticketUrl} target="_blank" rel="noopener noreferrer" className="gap-2" data-testid={`link-tickets-${event.id}`}><Ticket className="w-4 h-4" /> Tickets</a>
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="text-center py-16">
                <Ticket className="w-10 h-10 text-muted-foreground/50 mx-auto mb-4" />
                <p className="text-muted-foreground italic" data-testid="text-no-events">No upcoming shows found for this artist.</p>
                <p className="text-xs text-muted-foreground/60 font-mono mt-2">Tour data is fetched from JamBase. If the artist is currently touring, this may be a data availability issue.</p>
              </div>
            )}
          </TabsContent>

        </Tabs>
      </main>
    </div>
  )
}
