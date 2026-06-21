import React, { useState, useRef, useEffect } from "react";
import { useRoute, Link } from "wouter";
import { 
  useGetTrack, getGetTrackQueryKey,
  useGetCredits, getGetCreditsQueryKey,
  useGetAudioAnalysis, getGetAudioAnalysisQueryKey,
  useGetStreamingStats, getGetStreamingStatsQueryKey,
  useGetLyrics, getGetLyricsQueryKey,
  useGetEvents, getGetEventsQueryKey,
  useCreateDeepDive,
  useAnalyzeLyrics,
  useSeparateStems,
  useSynthesizeSpeech
} from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Disc3, ArrowLeft, Play, Pause, Activity, Calendar, MapPin, Ticket, BookOpen, Volume2, Mic2, Wand2, Loader2, ListMusic, User2 } from "lucide-react";
import { SiSpotify, SiTiktok, SiYoutube, SiShazam, SiApple } from "react-icons/si";
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";

function DeepDiveSection({ trackId, trackTitle, trackArtist }: { trackId: string, trackTitle: string, trackArtist: string }) {
  const { mutate: generateDeepDive, isPending, data: deepDive } = useCreateDeepDive();
  const { mutate: synthesize, isPending: isTtsPending, data: ttsData } = useSynthesizeSpeech();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const handleGenerate = () => {
    generateDeepDive({ data: { trackId, title: trackTitle, artist: trackArtist } });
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

function LyricsSection({ trackId, trackTitle, trackArtist }: { trackId: string, trackTitle: string, trackArtist: string }) {
  const { data: lyrics, isLoading: isLyricsLoading } = useGetLyrics(trackId, {
    query: { enabled: !!trackId, queryKey: getGetLyricsQueryKey(trackId) }
  });

  const { mutate: analyzeLyrics, isPending: isAnalysisPending, data: analysis } = useAnalyzeLyrics();

  if (isLyricsLoading) return <Skeleton className="h-96" data-testid="skeleton-lyrics" />;
  if (!lyrics?.body) return <p className="text-muted-foreground italic" data-testid="text-no-lyrics">No lyrics available for this track.</p>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12" data-testid="section-lyrics">
      <div className="bg-secondary/10 p-6 md:p-8 rounded-lg border border-border/30">
        <h3 className="font-serif text-2xl mb-6 text-foreground">Lyrics</h3>
        <pre className="font-sans whitespace-pre-wrap leading-relaxed text-sm md:text-base text-foreground/80" data-testid="text-lyrics-body">
          {lyrics.body}
        </pre>
        {lyrics.copyright && <p className="text-xs text-muted-foreground mt-8 border-t border-border/50 pt-4" data-testid="text-lyrics-copyright">{lyrics.copyright}</p>}
      </div>
      
      <div>
        {!analysis && !isAnalysisPending && (
          <div className="flex flex-col items-center justify-center p-8 bg-secondary/20 rounded-lg border border-border/50 text-center h-full min-h-[300px]">
            <BookOpen className="w-10 h-10 text-primary mb-4" />
            <h3 className="text-lg font-serif mb-2 text-foreground">Analyze Lyrics</h3>
            <p className="text-sm text-muted-foreground mb-6">Decode the metaphors, themes, and meaning behind the words.</p>
            <Button onClick={() => analyzeLyrics({ data: { trackId, title: trackTitle, artist: trackArtist, lyrics: lyrics.body || undefined } })} className="gap-2" data-testid="button-analyze-lyrics">
              <BookOpen className="w-4 h-4" /> Start Lyric Analysis
            </Button>
          </div>
        )}

        {isAnalysisPending && (
          <div className="flex flex-col items-center justify-center p-8 bg-secondary/20 rounded-lg border border-border/50 h-full min-h-[300px]" data-testid="loading-lyric-analysis">
            <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
            <p className="font-mono text-sm animate-pulse text-muted-foreground">Reading between the lines...</p>
          </div>
        )}

        {analysis && (
          <div className="space-y-8 animate-in fade-in duration-500" data-testid="section-lyric-analysis">
            <div>
              <h3 className="text-xl font-serif mb-3 text-foreground">Summary</h3>
              <p className="text-sm leading-relaxed bg-primary/5 p-4 rounded-md border-l-2 border-primary text-foreground/90" data-testid="text-analysis-summary">{analysis.summary}</p>
            </div>
            
            {analysis.themes && analysis.themes.length > 0 && (
              <div>
                <h3 className="text-lg font-serif mb-3 text-foreground">Key Themes</h3>
                <div className="flex flex-wrap gap-2">
                  {analysis.themes.map((theme, i) => (
                    <span key={i} className="px-3 py-1 bg-secondary text-secondary-foreground text-xs font-mono rounded-full" data-testid={`badge-theme-${i}`}>{theme}</span>
                  ))}
                </div>
              </div>
            )}

            {analysis.literaryDevices && analysis.literaryDevices.length > 0 && (
              <div>
                <h3 className="text-lg font-serif mb-3 text-foreground">Literary Devices</h3>
                <div className="space-y-4">
                  {analysis.literaryDevices.map((device, i) => (
                    <div key={i} className="text-sm" data-testid={`item-device-${i}`}>
                      <p className="font-semibold text-primary">{device.device}</p>
                      <p className="italic text-muted-foreground my-1">"{device.example}"</p>
                      {device.explanation && <p className="text-foreground/80 leading-relaxed">{device.explanation}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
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
            <p className="text-3xl font-serif text-foreground" data-testid="text-bpm">{Math.round(analysis.bpm || 0)}</p>
          </div>
          <div className="p-4 bg-secondary/30 rounded-lg border border-border/50">
            <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider mb-1">Key</p>
            <p className="text-3xl font-serif text-foreground" data-testid="text-key">{analysis.key || '?'}{analysis.mode === 'minor' ? 'm' : ''}</p>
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
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-mono text-muted-foreground hover:text-primary mb-8 md:mb-12 transition-colors" data-testid="link-back-search">
            <ArrowLeft className="w-4 h-4" /> Back to Crates
          </Link>
          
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
                <h1 className="text-4xl md:text-6xl lg:text-7xl font-serif font-bold tracking-tight leading-none text-foreground balance-text" data-testid="text-track-title">{track.title}</h1>
                <p className="text-2xl md:text-3xl text-muted-foreground font-serif italic" data-testid="text-track-artist">{track.artist}</p>
              </div>
              
              <div className="flex flex-wrap gap-4 text-sm font-mono text-muted-foreground justify-center md:justify-start pt-4">
                {track.album && <span className="flex items-center gap-1.5" data-testid="text-track-album"><Disc3 className="w-4 h-4" /> {track.album}</span>}
                {track.releaseDate && <span className="flex items-center gap-1.5" data-testid="text-track-date"><Calendar className="w-4 h-4" /> {track.releaseDate.substring(0, 4)}</span>}
                {track.genre && <span className="bg-secondary/50 px-2 py-0.5 rounded text-foreground border border-border/50" data-testid="text-track-genre">{track.genre}</span>}
                {track.durationMs && <span className="flex items-center gap-1.5" data-testid="text-track-duration"><ListMusic className="w-4 h-4" /> {Math.floor(track.durationMs / 60000)}:{(Math.floor((track.durationMs % 60000) / 1000)).toString().padStart(2, '0')}</span>}
              </div>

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
            {events && events.length > 0 && (
              <TabsTrigger value="tour" className="flex-1 min-w-[120px] font-mono text-sm py-3" data-testid="tab-tour"><Ticket className="w-4 h-4 mr-2" /> Tour</TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="deepdive" className="mt-0">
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

          {events && events.length > 0 && (
            <TabsContent value="tour" className="mt-0">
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
            </TabsContent>
          )}

        </Tabs>
      </main>
    </div>
  )
}
