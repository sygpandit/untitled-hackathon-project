import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import { db, favoritesTable } from "@workspace/db";
import {
  AddFavoriteBody,
  AddFavoriteResponse,
  ListFavoritesResponse,
  RemoveFavoriteParams,
  RemoveFavoriteResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function serialize(row: typeof favoritesTable.$inferSelect) {
  return {
    trackId: row.trackId,
    title: row.title,
    artist: row.artist,
    album: row.album,
    artworkUrl: row.artworkUrl,
    createdAt: row.createdAt?.toISOString() ?? null,
  };
}

router.get("/favorites", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(favoritesTable)
    .orderBy(desc(favoritesTable.createdAt));
  res.json(ListFavoritesResponse.parse(rows.map(serialize)));
});

router.post("/favorites", async (req, res): Promise<void> => {
  const body = AddFavoriteBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const { trackId, title, artist, album, artworkUrl } = body.data;
  const [row] = await db
    .insert(favoritesTable)
    .values({
      trackId,
      title,
      artist,
      album: album ?? null,
      artworkUrl: artworkUrl ?? null,
    })
    .onConflictDoUpdate({
      target: favoritesTable.trackId,
      set: { title, artist, album: album ?? null, artworkUrl: artworkUrl ?? null },
    })
    .returning();
  res.json(AddFavoriteResponse.parse(serialize(row)));
});

router.delete("/favorites/:trackId", async (req, res): Promise<void> => {
  const params = RemoveFavoriteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const deleted = await db
    .delete(favoritesTable)
    .where(eq(favoritesTable.trackId, params.data.trackId))
    .returning();
  res.json(RemoveFavoriteResponse.parse({ removed: deleted.length > 0 }));
});

export default router;
