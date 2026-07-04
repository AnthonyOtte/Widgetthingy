---
name: lib/db composite build
description: Why @workspace/db schema changes don't show up in consumers until you rebuild its declarations
---

# lib/db composite build

`@workspace/db` (lib/db) is a TypeScript **composite project reference**. Consumers
(api-server, admin, api-zod) resolve `@workspace/db` and `@workspace/db/schema`
through the **emitted `lib/db/dist/*.d.ts`**, NOT the source — even though the
package `exports` map points at `./src`.

**Symptom:** you add/edit a table (e.g. `auth.ts`, `tiktok_*`) and consumers fail
typecheck with `has no exported member 'X'` for the new export, while OLD exports
resolve fine. That's a **stale dist**, not a real error.

**Fix:** rebuild the referenced project's declarations before typechecking consumers:
```
pnpm exec tsc -b lib/db --force
```
There is NO `build` script in lib/db — use `tsc -b` directly. Build `lib/api-zod`
too if it changed. If the build itself errors, the schema file has a real type
error that was previously hidden by the stale dist (the emit had never succeeded).

**Why it matters:** chasing "missing export" errors in consumer code is a dead end;
the real action is re-emitting lib/db. A stale dist can also mask real errors in
brand-new schema files until you force the rebuild.
