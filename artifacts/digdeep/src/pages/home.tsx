import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import { Search, Disc3, Clock, TrendingUp, Music2, Heart, Moon, Sun } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useSearchTracks, getSearchTracksQueryKey, useGetCharts, getGetChartsQueryKey, useGetHistoryToday, getGetHistoryTodayQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { PreferencesSelector } from "@/components/preferences-selector";
import { usePreferences } from "@/hooks/use-preferences";
import { useDarkMode } from "@/hooks/use-dark-mode";

export default function Home() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [, setLocation] = useLocation();
  const { region } = usePreferences();
  const { isDark, toggle: toggleDark } = useDarkMode();

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 500);
    return () => clearTimeout(timer);
  }, [query]);

  const { data: searchResults, isLoading: isSearchLoading } = useSearchTracks(
    { q: debouncedQuery, limit: 10, country: region },
    {
      query: {
        enabled: debouncedQuery.length > 0,
        queryKey: getSearchTracksQueryKey({ q: debouncedQuery, limit: 10, country: region }),
      },
    }
  );

  const { data: charts, isLoading: isChartsLoading } = useGetCharts(
    { country: region },
    {
      query: {
        queryKey: getGetChartsQueryKey({ country: region }),
      },
    }
  );

  const { data: history, isLoading: isHistoryLoading } = useGetHistoryToday({
    query: {
      queryKey: getGetHistoryTodayQueryKey(),
    },
  });

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group" data-testid="link-home">
            <div className="bg-primary text-primary-foreground p-1.5 rounded-sm group-hover:rotate-12 transition-transform duration-300">
              <Disc3 className="w-5 h-5" />
            </div>
            <span className="font-bold text-xl tracking-tight text-foreground">DigDeep</span>
          </Link>
          <div className="flex-1 max-w-md ml-8 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              data-testid="input-search-header"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search artists, tracks..."
              className="pl-9 bg-muted/50 border-transparent focus-visible:bg-background text-sm"
            />
          </div>
          <div className="ml-4 flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleDark}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              data-testid="button-dark-toggle"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            <Link href="/my-digs" data-testid="link-my-digs">
              <Button variant="ghost" size="sm" className="gap-2 text-sm">
                <Heart className="w-4 h-4" /> <span className="hidden sm:inline">My Digs</span>
              </Button>
            </Link>
            <div className="hidden sm:block">
              <PreferencesSelector />
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 space-y-16">
        {/* Hero search */}
        {debouncedQuery.length === 0 && (
          <section className="py-20 md:py-28 text-center space-y-8 animate-in fade-in duration-500">
            <div className="space-y-3">
              <h1 className="text-5xl md:text-7xl font-black tracking-tight text-foreground">
                Dig Deeper.
              </h1>
              <p className="text-muted-foreground text-lg md:text-xl max-w-xl mx-auto leading-relaxed">
                Music intelligence &amp; pop-culture history at your fingertips.
              </p>
            </div>
            <div className="relative max-w-2xl mx-auto">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground pointer-events-none" />
              <Input
                data-testid="input-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search artists, tracks, or cultural moments..."
                className="pl-12 pr-4 h-14 text-lg bg-card border-border shadow-md focus-visible:ring-2 focus-visible:ring-primary rounded-xl"
              />
            </div>
          </section>
        )}

        {debouncedQuery.length > 0 ? (
          <section className="pt-8 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-3xl font-bold text-foreground">Search Results</h2>
            {isSearchLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-24 rounded-md" data-testid={`skeleton-search-${i}`} />
                ))}
              </div>
            ) : searchResults?.length ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {searchResults.map((track) => (
                  <Link key={track.id} href={`/track/${track.id}`} data-testid={`link-track-${track.id}`}>
                    <Card className="hover-elevate cursor-pointer transition-colors hover:border-primary/50 group overflow-hidden" data-testid={`card-search-result-${track.id}`}>
                      <div className="flex h-24">
                        <div className="w-24 h-24 shrink-0 bg-muted">
                          {track.artworkUrl ? (
                            <img src={track.artworkUrl} alt={track.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" data-testid={`img-track-artwork-${track.id}`} />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-muted-foreground"><Music2 /></div>
                          )}
                        </div>
                        <div className="p-4 flex-1 min-w-0 flex flex-col justify-center">
                          <p className="font-semibold truncate group-hover:text-primary transition-colors text-foreground" data-testid={`text-track-title-${track.id}`}>{track.title}</p>
                          <p className="text-sm text-muted-foreground truncate" data-testid={`text-track-artist-${track.id}`}>{track.artist}</p>
                        </div>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground font-mono" data-testid="text-no-results">No results found for "{debouncedQuery}"</p>
            )}
          </section>
        ) : (
          <>
            <section className="space-y-8">
              <div className="flex items-center gap-3">
                <TrendingUp className="w-6 h-6 text-primary" />
                <h2 className="text-4xl font-bold tracking-tight text-foreground">Trending Digs</h2>
              </div>
              
              {isChartsLoading ? (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="space-y-3">
                      <Skeleton className="aspect-square rounded-md" />
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  ))}
                </div>
              ) : charts?.length ? (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
                  {charts.map((track, i) => (
                    <Link key={track.id} href={`/track/${track.id}`} className="group space-y-3 block" data-testid={`link-trending-${track.id}`}>
                      <div className="relative overflow-hidden rounded-md shadow-sm group-hover:shadow-md transition-all duration-300">
                        <AspectRatio ratio={1/1} className="bg-muted">
                          {track.artworkUrl ? (
                            <img src={track.artworkUrl} alt={track.title} className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-700" data-testid={`img-trending-artwork-${track.id}`} />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-muted-foreground"><Music2 className="w-8 h-8 opacity-20" /></div>
                          )}
                        </AspectRatio>
                        <div className="absolute top-2 left-2 bg-background/90 text-foreground font-mono text-xs px-2 py-0.5 rounded shadow-sm backdrop-blur-sm">
                          #{i + 1}
                        </div>
                      </div>
                      <div>
                        <p className="font-semibold leading-tight truncate group-hover:text-primary transition-colors text-foreground" data-testid={`text-trending-title-${track.id}`}>{track.title}</p>
                        <p className="text-sm text-muted-foreground truncate" data-testid={`text-trending-artist-${track.id}`}>{track.artist}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : null}
            </section>

            <section className="space-y-8">
              <div className="flex items-center gap-3">
                <Clock className="w-6 h-6 text-primary" />
                <h2 className="text-4xl font-bold tracking-tight text-foreground">On This Day</h2>
              </div>

              {isHistoryLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Skeleton className="h-48 rounded-lg" />
                  <Skeleton className="h-48 rounded-lg" />
                </div>
              ) : history?.length ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {history.map((event, i) => (
                    <Card key={i} className="bg-secondary/30 border-none shadow-none hover:bg-secondary/50 transition-colors" data-testid={`card-history-${i}`}>
                      <CardHeader className="pb-3">
                        <div className="font-mono text-primary font-bold text-xl mb-2" data-testid={`text-history-year-${i}`}>{event.year}</div>
                        <CardTitle className="text-xl font-bold leading-snug text-foreground" data-testid={`text-history-title-${i}`}>{event.title}</CardTitle>
                        {event.artist && <CardDescription className="font-mono text-xs uppercase tracking-wider" data-testid={`text-history-artist-${i}`}>{event.artist}</CardDescription>}
                      </CardHeader>
                      {event.description && (
                        <CardContent>
                          <p className="text-sm text-muted-foreground leading-relaxed" data-testid={`text-history-desc-${i}`}>{event.description}</p>
                        </CardContent>
                      )}
                    </Card>
                  ))}
                </div>
              ) : (
                 <p className="text-muted-foreground font-mono" data-testid="text-no-history">No historical events found for today.</p>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
