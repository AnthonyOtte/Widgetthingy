import { useState, type FormEvent } from "react";
import { Link } from "wouter";
import { MarketingLayout } from "@/components/MarketingLayout";
import { requestPasswordReset, UserAuthError } from "@/lib/userAuth";

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setError(null);
    setNotice(null);
    setPending(true);
    try {
      const res = await requestPasswordReset(email);
      setNotice(res.message);
    } catch (err) {
      setError(
        err instanceof UserAuthError ? err.message : "Unable to send link. Please try again.",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <MarketingLayout address="widgetthingy.com/reset">
      <section className="page-hero">
        <div className="eyebrow">Account help</div>
        <h1>Reset your password.</h1>
        <p>Enter your email and we'll send you a link to choose a new password.</p>
      </section>
      <section className="section">
        <div className="marketing-card auth-card">
          <h3>Reset password</h3>
          <p>We'll email you a secure reset link.</p>
          <form className="auth-form" onSubmit={submit}>
            <div className="auth-field">
              <label htmlFor="reset-email">Email</label>
              <input
                id="reset-email"
                className="auth-input"
                type="email"
                value={email}
                autoFocus
                autoComplete="email"
                placeholder="you@example.com"
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                  if (notice) setNotice(null);
                }}
              />
            </div>
            {error && <p className="auth-error">{error}</p>}
            {notice && <p className="auth-notice">{notice}</p>}
            <button className="primary-cta block" type="submit" disabled={!email || pending}>
              {pending ? "Sending..." : "Email me a reset link →"}
            </button>
          </form>

          <p className="auth-alt">
            Remembered it? <Link href="/login">Back to sign in</Link>
          </p>
        </div>
      </section>
    </MarketingLayout>
  );
}
