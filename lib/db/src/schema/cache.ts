import { pgTable, text, jsonb, timestamp } from "drizzle-orm/pg-core";

export const cacheTable = pgTable("cache_entries", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type CacheEntry = typeof cacheTable.$inferSelect;
