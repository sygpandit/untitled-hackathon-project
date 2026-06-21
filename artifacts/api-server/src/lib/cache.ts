import { eq } from "drizzle-orm";
import { db, cacheTable } from "@workspace/db";
import { logger } from "./logger";

export async function getCached<T>(key: string): Promise<T | null> {
  try {
    const [row] = await db
      .select()
      .from(cacheTable)
      .where(eq(cacheTable.key, key));
    if (!row) return null;
    if (row.expiresAt.getTime() < Date.now()) {
      await db.delete(cacheTable).where(eq(cacheTable.key, key));
      return null;
    }
    return row.value as T;
  } catch (err) {
    logger.warn({ err, key }, "cache read failed");
    return null;
  }
}

export async function setCached<T>(
  key: string,
  value: T,
  ttlSeconds: number,
): Promise<void> {
  try {
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
    await db
      .insert(cacheTable)
      .values({ key, value: value as object, expiresAt })
      .onConflictDoUpdate({
        target: cacheTable.key,
        set: { value: value as object, expiresAt },
      });
  } catch (err) {
    logger.warn({ err, key }, "cache write failed");
  }
}

export async function cached<T>(
  key: string,
  ttlSeconds: number,
  producer: () => Promise<T>,
): Promise<T> {
  const hit = await getCached<T>(key);
  if (hit !== null) return hit;
  const value = await producer();
  if (value !== null && value !== undefined) {
    await setCached(key, value, ttlSeconds);
  }
  return value;
}
