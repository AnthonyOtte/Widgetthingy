---
name: auth-kit integration quirks
description: Non-obvious gotchas wiring @anthonyotte/auth-kit (drizzle table factories, runtime deps, composite build) into this monorepo
---

# @anthonyotte/auth-kit integration quirks

Covers the user-auth feature (password + magic-link) built on `@anthonyotte/auth-kit`
(vendored tgz). These are the traps that cost multiple attempts; none are visible
from a quick read of the code.

## Drizzle table-factory generic leak (the big one)
auth-kit's `createUsersTable()` / `createSessionsTable(users)` etc. return drizzle
`PgTableWithColumns` types that **leak an unbound `TTableName` generic** into the
emitted `.d.ts`, with cross-dialect column unions (pg/mysql/sqlite/...).

Consequences when consumed cross-package via the emitted declarations:
- `typeof users.$inferSelect` degrades to `{ [x: string]: unknown }` — useless.
  **Fix:** type the row as auth-kit's exported `BaseUserAuthFields` interface
  (`export type UserDb = BaseUserAuthFields`), which is the concrete/stable shape
  (id, email, passwordHash, role, failedLoginCount, lockedUntil, ...).
- The FK factories declare their param as `{ id: AnyPgColumn }`, and `users.id`
  won't structurally unify with it (same generic-leak + union). **Fix:** cast at
  the boundary: `const usersRef = users as unknown as { id: AnyPgColumn }` and pass
  `usersRef` to every FK factory. Runtime is unaffected — drizzle push creates the
  constraints correctly.
**Why:** verified only ONE drizzle-orm version is installed (no duplication); this
is a declaration-emit quirk in auth-kit's compiled types, not a version conflict.

## Runtime dependency: bcrypt
auth-kit uses `bcrypt` at runtime (hashPassword/verifyPassword). The api-server
esbuild bundle marks it **external**, so it must be a DIRECT dep of the consuming
service or startup dies with `ERR_MODULE_NOT_FOUND: Cannot find package 'bcrypt'`.
Install the same version auth-kit resolves (`bcrypt@6`).

## express4-vs-express5 boundary
auth-kit is compiled against express@4 Request/Response; this server runs express@5.
They're structurally compatible for the cookie/header access auth-kit does — cast
`req`/`res` `as any` only at auth-kit call sites. Peer-dep warning on install is
expected and harmless.

## Magic-link email delivery needs the Resend CONNECTION bound
Code path is correct even when it errors with
`401 "No connection found ... connector: resend"` — that only means the Resend
connection isn't bound to this Repl yet (needs proposeIntegration). The endpoint
still returns 200 (enumeration-safe) by design; the failure is logged server-side.
