---
name: OpenAPI Codegen TS2308 Rules
description: Naming rules to avoid TypeScript export collisions in Orval-generated code
---

## Rule 1: Entity-shaped body schema names
Every request body must live in `components/schemas` with an entity-shaped name (`WidgetInput`, `SourceInput`) — never `CreateWidgetBody` / `UpdateWidgetBody`. Orval auto-generates `<OperationIdPascal>Body` Zod schemas that collide.

## Rule 2: Query params cause Params collisions too
For GET operations with query parameters, Orval generates `<OperationIdPascal>Params` in both `generated/api.ts` (Zod) and `generated/types/` (TS type). If the operationId is e.g. `getWidgetPosts`, both `GetWidgetPostsParams` names collide → TS2308.

**Fix:** Either rename the operationId (e.g. `fetchWidgetPosts`) OR remove query params from the spec and handle pagination differently.

**Why:** The `lib/api-zod/src/index.ts` barrel does `export * from "./generated/api"` and `export * from "./generated/types"` — any name appearing in both files causes TS2308 at typecheck time after codegen.
