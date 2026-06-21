---
name: Songstats API quirks
description: Non-obvious behaviors of the Songstats enterprise API when normalizing stats.
---

# Songstats API quirks

The Songstats `tracks/stats` endpoint returns numeric metric fields (e.g.
`streams_total`, `popularity_current`, `video_views_total`) as **strings**, not
numbers, despite looking numeric.

**Why:** If you pass these straight into a Zod schema typed as `number`, the
route throws `ZodError: Expected number, received string` and returns a 500.
This only surfaces when Songstats actually returns data for a track — empty
matches hide the bug.

**How to apply:** In `songstats.ts` coerce every metric through a `num()` helper
(handles string, comma-separated, and non-finite values → `number | null`)
before returning the normalized object.
