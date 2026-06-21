---
name: Monorepo db project references
description: Why a new lib/db schema export can fail to resolve in consumer packages until db declarations are rebuilt.
---

# lib/db is a composite TypeScript project; consumers read its emitted declarations

In this pnpm monorepo, `@workspace/db` is a `composite` project (`emitDeclarationOnly`,
output in `lib/db/dist`). Consumer packages (e.g. `artifacts/api-server`) reference it
via TypeScript project references in their `tsconfig.json`.

**The trap:** after adding a new table/export to `lib/db/src/schema`, `tsc --noEmit` in a
consumer can still fail with `TS2305: Module '@workspace/db' has no exported member 'X'`
because it resolves the **stale `dist/*.d.ts`**, not the source.

**How to apply:** after editing `lib/db` schema, rebuild its declarations before
typechecking/building consumers:
`pnpm --filter @workspace/db exec tsc --build`
(Running drizzle `push` updates the database but does NOT rebuild the .d.ts files.)
