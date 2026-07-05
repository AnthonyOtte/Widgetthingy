import { useMemo, useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { MarketingLayout } from "@/components/MarketingLayout";
import { resetPassword, UserAuthError } from "@/lib/userAuth";

export function ResetPassword() {
  const [, setLocation] = useLocation();
  // The token arrives as a query param on the emailed link
  // (/reset-password?token=...). Read it once from the URL.
  const token = useMemo(
    () => new URLSearchParams(window.location.search).get("token") ?? "",
    [],
  );
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password || !confirm) return;
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setError(null);
    setPending(true);
    try {
      await resetPassword(token, password);
      // On success the server signs the user in, so head into the app.
      setLocation("/dashboard");
    } catch (err) {
      setError(
        err instanceof UserAuthError ? err.message : "Unable to reset password. Please try again.",
      );
    } finally {
      setPending(false);
    }
  };

  if (!token) {
    return (
      <MarketingLayout address="widgetthingy.com/reset">
        <section className="page-hero">
          <div className="eyebrow">Account help</div>
          <h1>This reset link is invalid.</h1>
          <p>The password-reset link is missing or malformed. Please request a new one.</p>
        </section>
        <section className="section">
          <div className="marketing-card auth-card">
            <h3>Invalid link</h3>
            <p>Request a fresh reset link to continue.</p>
            <div className="auth-form">
              <Link href="/forgot-password" className="primary-cta block">
                Request a new link →
              </Link>
            </div>
          </div>
        </section>
      </MarketingLayout>
    );
  }

  return (
    <MarketingLayout address="widgetthingy.com/reset">
      <section className="page-hero">
        <div className="eyebrow">Account help</div>
        <h1>Choose a new password.</h1>
        <p>Enter a new password for your account.</p>
      </section>
      <section className="section">
        <div className="marketing-card auth-card">
          <h3>New password</h3>
          <p>Pick something at least 8 characters long.</p>
          <form className="auth-form" onSubmit={submit}>
            <div className="auth-field">
              <label htmlFor="new-password">New password</label>
              <input
                id="new-password"
                className="auth-input"
                type="password"
                value={password}
                autoFocus
                autoComplete="new-password"
                placeholder="At least 8 characters"
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
              />
            </div>
            <div className="auth-field">
              <label htmlFor="confirm-password">Confirm password</label>
              <input
                id="confirm-password"
                className="auth-input"
                type="password"
                value={confirm}
                autoComplete="new-password"
                placeholder="Re-enter your new password"
                onChange={(e) => {
                  setConfirm(e.target.value);
                  if (error) setError(null);
                }}
              />
            </div>
            {error && <p className="auth-error">{error}</p>}
            <button className="primary-cta block" type="submit" disabled={!password || !confirm || pending}>
              {pending ? "Saving..." : "Set new password →"}
            </button>
          </form>

          <p className="auth-alt">
            <Link href="/login">Back to sign in</Link>
          </p>
        </div>
      </section>
    </MarketingLayout>
  );
}
