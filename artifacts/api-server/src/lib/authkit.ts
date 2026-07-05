// Wiring for @anthonyotte/auth-kit: one-time initialization + the email
// transport used to deliver magic sign-in links.
//
// The package's helpers read the db / tables / config lazily from an
// internal context, so `ensureAuthKit()` MUST run once at startup before
// any auth route handler executes. We drive the same drizzle `db` and the
// auth tables declared in @workspace/db.
import {
  db,
  users,
  sessions,
  passwordResetTokens,
  emailVerificationTokens,
  loginMagicTokens,
  oauthAccounts,
  auditLog,
} from "@workspace/db";
import { initAuthKit } from "@anthonyotte/auth-kit/server";
// Resend integration (connection:conn_resend) — sent through the Replit
// connectors proxy, which injects auth + handles token refresh.
import { ReplitConnectors } from "@replit/connectors-sdk";
import { logger } from "./logger";

let initialized = false;

export function ensureAuthKit(): void {
  if (initialized) return;
  initAuthKit({
    db,
    tables: {
      users,
      sessions,
      passwordResetTokens,
      emailVerificationTokens,
      loginMagicTokens,
      oauthAccounts,
      auditLog,
    },
    config: {
      appUrl: process.env.APP_BASE_URL ?? null,
      totpIssuer: "WidgetThingy",
      superAdminEmail: process.env.SUPER_ADMIN_EMAIL ?? null,
    },
  });
  initialized = true;
}

// Absolute origin used to build links that are emailed to users. Falls
// back to a relative path when APP_BASE_URL is unset (local dev only).
export function appOrigin(): string {
  const raw = process.env.APP_BASE_URL ?? "";
  try {
    return new URL(raw).origin;
  } catch {
    return "";
  }
}

// Verified sender. Resend requires a verified domain in production;
// "onboarding@resend.dev" works out of the box for testing.
const EMAIL_FROM = process.env.AUTH_EMAIL_FROM ?? "WidgetThingy <onboarding@resend.dev>";

function magicLinkHtml(link: string): string {
  return `<!doctype html><html><body style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;background:#f6f7f9;padding:32px;color:#1a1a1a">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:12px;padding:32px;border:1px solid #eaecef">
    <h1 style="font-size:20px;margin:0 0 8px">Sign in to WidgetThingy</h1>
    <p style="color:#555;font-size:14px;line-height:1.5;margin:0 0 24px">Click the button below to sign in. This link expires in 15 minutes and can be used once.</p>
    <a href="${link}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-size:14px;font-weight:600">Sign in</a>
    <p style="color:#999;font-size:12px;line-height:1.5;margin:24px 0 0">If you didn't request this, you can safely ignore this email.</p>
  </div></body></html>`;
}

// Deliver a magic sign-in link. Throws on transport failure so callers can
// decide whether to surface or swallow the error (magic-link requests
// swallow it to stay enumeration-safe, but still log it here).
export async function sendMagicLinkEmail(to: string, link: string): Promise<void> {
  const connectors = new ReplitConnectors();
  const resp = await connectors.proxy("resend", "/emails", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to: [to],
      subject: "Your WidgetThingy sign-in link",
      html: magicLinkHtml(link),
    }),
  });
  if (!resp.ok) {
    const detail = await resp.text().catch(() => "");
    logger.error({ status: resp.status, detail }, "Resend magic-link send failed");
    throw new Error(`Resend send failed with status ${resp.status}`);
  }
}

function passwordResetHtml(link: string): string {
  return `<!doctype html><html><body style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;background:#f6f7f9;padding:32px;color:#1a1a1a">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:12px;padding:32px;border:1px solid #eaecef">
    <h1 style="font-size:20px;margin:0 0 8px">Reset your WidgetThingy password</h1>
    <p style="color:#555;font-size:14px;line-height:1.5;margin:0 0 24px">Click the button below to choose a new password. This link expires in 1 hour and can be used once.</p>
    <a href="${link}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-size:14px;font-weight:600">Reset password</a>
    <p style="color:#999;font-size:12px;line-height:1.5;margin:24px 0 0">If you didn't request this, you can safely ignore this email — your password won't change.</p>
  </div></body></html>`;
}

// Deliver a password-reset link. Throws on transport failure so callers can
// decide whether to surface or swallow the error (reset requests swallow it
// to stay enumeration-safe, but still log it here).
export async function sendPasswordResetEmail(to: string, link: string): Promise<void> {
  const connectors = new ReplitConnectors();
  const resp = await connectors.proxy("resend", "/emails", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to: [to],
      subject: "Reset your WidgetThingy password",
      html: passwordResetHtml(link),
    }),
  });
  if (!resp.ok) {
    const detail = await resp.text().catch(() => "");
    logger.error({ status: resp.status, detail }, "Resend password-reset send failed");
    throw new Error(`Resend send failed with status ${resp.status}`);
  }
}
