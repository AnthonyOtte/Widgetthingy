---
name: OpenAPI Codegen TS2308 Rules
description: Naming rules to avoid TypeScript export collisions in Orval-generated code
---

## Rule 1: Entity-shaped body schema names
Every request body must live in `components/schemas` with an entity-shaped name (`WidgetInput`, `SourceInput`) — never `CreateWidgetBody` / `UpdateWidgetBody`. Orval auto-generates `<OperationIdPascal>Body` Zod schemas that collide.

## Rule 2: An op with BOTH a path param and a query param double-exports `XxxParams`
In api-zod, the path-param Zod schema is named `<Op>Params` while the query-param Zod schema is named `<Op>QueryParams`. But the api-zod **types** package names the query-param *type* `<Op>Params`. So when one operation has a path param AND a query param, `generated/api.ts` exports `<Op>Params` (path Zod) and `generated/types/` exports `<Op>Params` (query type) → the `lib/api-zod/src/index.ts` barrel (`export * from "./generated/api"` + `export * from "./generated/types"`) hits TS2308.

- Only a query param (no path param), e.g. `instagramCallback`: no collision (Zod uses `QueryParams`, types uses `Params`).
- Only a path param (no query), e.g. `getWidget`: no collision (types generates no params type when there are no query params).
- Renaming the operationId does NOT help — both clashing names derive from it identically.

**Fix:** Remove one of the two. Easiest is to drop the path param — if the handler doesn't actually use it, make the route top-level (e.g. `/places/search?q=` instead of `/widgets/{id}/places/search?q=`).

**Why:** The barrel re-exports both generated files; any name in both causes TS2308 at `typecheck:libs` after codegen.
