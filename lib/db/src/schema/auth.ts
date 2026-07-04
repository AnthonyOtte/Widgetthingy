// Auth tables backed by @anthonyotte/auth-kit.
//
// `users` is built from auth-kit's canonical column set (email,
// passwordHash, role, totp_*, etc.). All other auth tables use the
// FK-bearing factories so each row physically references `users.id`.
// These table objects are handed to `initAuthKit({ tables })` at API
// startup so the package's helpers read/write them directly.
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import type { BaseUserAuthFields } from "@anthonyotte/auth-kit/shared";
import {
  createUsersTable,
  createSessionsTable,
  createPasswordResetTokensTable,
  createEmailVerificationTokensTable,
  createLoginMagicTokensTable,
  createOAuthAccountsTable,
  createAuditLogTable,
  userRoleEnum,
} from "@anthonyotte/auth-kit/shared";

export { userRoleEnum };

export const users = createUsersTable();

// The FK factories expect `{ id: AnyPgColumn }`. auth-kit's compiled
// declarations don't structurally unify our `users.id` column with
// AnyPgColumn (a drizzle declaration-emit quirk — verified single drizzle
// version, no duplication), so we assert the shape here. Runtime is
// unaffected: the same `users.id` column is used as each FK target, and
// `pnpm --filter @workspace/db run push` creates the constraints correctly.
const usersRef = users as unknown as { id: AnyPgColumn };

export const sessions = createSessionsTable(usersRef);
export const passwordResetTokens = createPasswordResetTokensTable(usersRef);
export const emailVerificationTokens = createEmailVerificationTokensTable(usersRef);
export const loginMagicTokens = createLoginMagicTokensTable(usersRef);
export const oauthAccounts = createOAuthAccountsTable(usersRef);
export const auditLog = createAuditLogTable(usersRef);

// Use auth-kit's canonical row interface rather than `typeof users.$inferSelect`:
// the drizzle table factory leaks an unbound generic (TTableName) into its
// emitted declaration, which degrades $inferSelect to `{ [x: string]: unknown }`
// once consumed cross-package. BaseUserAuthFields is the concrete, stable shape.
export type UserDb = BaseUserAuthFields;
