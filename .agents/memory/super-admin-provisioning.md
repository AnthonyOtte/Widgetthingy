---
name: Super-admin role provisioning
description: How the elevated "admin" role is granted to owner emails, and why promotion is gated on magic-link email-ownership proof
---

# Super-admin (elevated "admin" role) provisioning

The auth-kit **user** system (`users.role` enum = `"admin" | "user"`) is distinct from
the separate password-only platform-admin session in `lib/security.ts`. The elevated
role is granted from an email allowlist (`SUPER_ADMIN_EMAILS` env, comma-separated;
defaults to the platform owner).

**Rule: promote to admin ONLY after proven email ownership — i.e. the magic-link
verify path.** Never grant admin at registration or on password login.
**Why:** registration is password-based with no email verification, so assigning admin
by email string there is a privilege-escalation hole — anyone could register an
allowlisted email first and self-grant admin. Clicking the emailed magic link proves
control of the inbox, which is the safe gate.
**How to apply:** bootstrap a new super admin by having them register (created as plain
`user`), then sign in via a magic link, which promotes them. Magic links are only sent
to existing accounts, so the account must exist first.

**Production promotion must ship in code, not via query.** The prod database is
read-only through the tooling (mutating `executeSql` is refused for
`environment:"production"`). So an existing prod account can only be promoted by the
sign-in reconciliation running in deployed code — edit the allowlist and re-publish;
the account upgrades on its next magic-link sign-in. Dev accounts can be promoted
directly with an `UPDATE users SET role='admin'` against the dev DB.
