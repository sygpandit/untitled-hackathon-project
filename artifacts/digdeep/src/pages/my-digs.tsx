import { Link } from "wouter";
import { Disc3, Heart, Music2, Search, ArrowLeft } from "lucide-react";
import { useListFavorites, getListFavoritesQueryKey, useRemoveFavorite } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PreferencesSelector } from "@/components/preferences-selector";

export default function MyDigs() {
  const queryClient = useQueryClient();
  const { data: favorites, isLoading } = useListFavorites({
    query: { queryKey: getListFavoritesQueryKey() },
  });

  const { mutate: remove, isPending: isRemoving, variables } = useRemoveFavorite({
    mutation: {
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: getListFavoritesQueryKey() }),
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
            <span className="font-serif font-bold text-xl tracking-tight text-foreground">DigDeep</span>
          </Link>
          <div className="ml-4 hidden sm:block">
            <PreferencesSelector />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 pt-12 space-y-8">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-mono text-muted-foreground hover:text-primary transition-colors" data-testid="link-back-home">
          <ArrowLeft className="w-4 h-4" /> Back to Crates
        </Link>

        <div className="flex items-center gap-3">
          <Heart className="w-7 h-7 text-primary fill-primary" />
          <h1 className="text-4xl font-serif tracking-tight text-foreground">My Digs</h1>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-md" data-testid={`skeleton-favorite-${i}`} />
            ))}
          </div>
        ) : favorites?.length ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="list-favorites">
            {favorites.map((fav) => (
              <Card key={fav.trackId} className="hover-elevate transition-colors hover:border-primary/50 group overflow-hidden relative" data-testid={`card-favorite-${fav.trackId}`}>
                <div className="flex h-24">
                  <Link href={`/track/${fav.trackId}`} className="flex flex-1 min-w-0" data-testid={`link-favorite-${fav.trackId}`}>
                    <div className="w-24 h-24 shrink-0 bg-muted">
                      {fav.artworkUrl ? (
                        <img src={fav.artworkUrl} alt={fav.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" data-testid={`img-favorite-artwork-${fav.trackId}`} />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground"><Music2 /></div>
                      )}
                    </div>
                    <div className="p-4 flex-1 min-w-0 flex flex-col justify-center">
                      <p className="font-semibold truncate group-hover:text-primary transition-colors text-foreground" data-testid={`text-favorite-title-${fav.trackId}`}>{fav.title}</p>
                      <p className="text-sm text-muted-foreground truncate" data-testid={`text-favorite-artist-${fav.trackId}`}>{fav.artist}</p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => remove({ trackId: fav.trackId })}
                    disabled={isRemoving && variables?.trackId === fav.trackId}
                    className="px-3 text-muted-foreground hover:text-destructive transition-colors shrink-0"
                    aria-label="Remove from My Digs"
                    data-testid={`button-remove-favorite-${fav.trackId}`}
                  >
                    <Heart className="w-5 h-5 fill-current text-primary hover:fill-none" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-24 text-center" data-testid="empty-favorites">
            <Disc3 className="w-16 h-16 text-muted-foreground/30 mb-6" />
            <h2 className="text-2xl font-serif text-foreground mb-2">Your crate is empty</h2>
            <p className="text-muted-foreground max-w-md mb-6">Save tracks you love and they'll show up here for you to revisit anytime.</p>
            <Link href="/">
              <Button className="gap-2" data-testid="button-discover">
                <Search className="w-4 h-4" /> Discover Tracks
              </Button>
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
