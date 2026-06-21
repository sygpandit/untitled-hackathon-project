---
name: Cache key conventions (api-server)
description: How to build cache keys that survive international content and shape changes.
---

# Cache key conventions

The api-server caches in Postgres table **`cache_entries`** (drizzle
`cacheTable`), via `cached(key, ttl, fn)` in `lib/cache.ts`.

## Never ASCII-slug user/track text into keys
Earlier code built deep-dive / lyrics-analysis keys with
`s.toLowerCase().replace(/[^a-z0-9]+/g, "-")`. Non-Latin titles/lines (Japanese,
etc.) collapse to `-`, so different songs/lines share one key and the cache
serves the **wrong** analysis.

**Why:** DigDeep is explicitly international (region/language features). Cache
collisions on non-Latin text are a correctness/data-integrity bug, not cosmetic.

**How to apply:** Hash NFC-normalized UTF-8 inputs, e.g.
`createHash("sha256").update(parts.map(p=>p.normalize("NFC").toLowerCase()).join("\u0000")).digest("hex").slice(0,32)`.

## Version-prefix keys when the cached shape changes
Keys carry a `:vN:` segment (`deepdive:v2:`, `lyranalysis:v2:`, `streaming:v2:`).
Bump it whenever the normalized payload shape changes, otherwise legacy bad
entries keep getting served until TTL expiry (e.g. the Songstats string-vs-number
500 persisted from stale cache until the prefix was bumped / rows deleted).
