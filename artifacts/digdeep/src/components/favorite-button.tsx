import { useListFavorites, getListFavoritesQueryKey, useAddFavorite, useRemoveFavorite } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Heart, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type FavoriteTrack = {
  id: string;
  title: string;
  artist: string;
  album?: string | null;
  artworkUrl?: string | null;
};

export function FavoriteButton({
  track,
  variant = "outline",
}: {
  track: FavoriteTrack;
  variant?: "outline" | "secondary" | "default";
}) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: favorites } = useListFavorites({
    query: { queryKey: getListFavoritesQueryKey() },
  });

  const isFavorited = !!favorites?.some((f) => f.trackId === track.id);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: getListFavoritesQueryKey() });

  const { mutate: add, isPending: isAdding } = useAddFavorite({
    mutation: {
      onSuccess: () => {
        invalidate();
        toast({ title: "Saved to My Digs", description: `"${track.title}" added to your collection.` });
      },
      onError: () => toast({ title: "Couldn't save track", variant: "destructive" }),
    },
  });

  const { mutate: remove, isPending: isRemoving } = useRemoveFavorite({
    mutation: {
      onSuccess: () => {
        invalidate();
        toast({ title: "Removed from My Digs" });
      },
      onError: () => toast({ title: "Couldn't remove track", variant: "destructive" }),
    },
  });

  const isPending = isAdding || isRemoving;

  const handleClick = () => {
    if (isPending) return;
    if (isFavorited) {
      remove({ trackId: track.id });
    } else {
      add({
        data: {
          trackId: track.id,
          title: track.title,
          artist: track.artist,
          album: track.album ?? null,
          artworkUrl: track.artworkUrl ?? null,
        },
      });
    }
  };

  return (
    <Button
      variant={isFavorited ? "default" : variant}
      onClick={handleClick}
      disabled={isPending}
      className="gap-2"
      data-testid="button-favorite"
      aria-pressed={isFavorited}
    >
      {isPending ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <Heart className={`w-4 h-4 ${isFavorited ? "fill-current" : ""}`} />
      )}
      {isFavorited ? "Saved" : "Save Dig"}
    </Button>
  );
}
