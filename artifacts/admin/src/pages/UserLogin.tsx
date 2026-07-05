import { useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { MarketingLayout } from "@/components/MarketingLayout";
import { loginUser, requestLoginLink, UserAuthError } from "@/lib/userAuth";

type Mode = "password" | "magic";

export function UserLogin() {
  const [, setLocation] = useLocation();
  const [mode, setMode] = useState<Mode>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submitPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setError(null);
    setPending(true);
    try {
      await loginUser(email, password);
      setLocation("/dashboard");
    } catch (err) {
      setError(err instanceof UserAuthError ? err.message : "Unable to sign in. Please try again.");
    } finally {
      setPending(false);
    }
  };

  const submitMagic = async (e: FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setError(null);
    setNotice(null);
    setPending(true);
    try {
      const res = await requestLoginLink(email);
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof UserAuthError ? err.message : "Unable to send link. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <MarketingLayout address="widgetthingy.com/signin">
      <section className="page-hero">
        <div className="eyebrow">Welcome back</div>
        <h1>Sign in to manage your widgets.</h1>
        <p>Access your dashboard, update settings and publish changes.</p>
      </section>
      <section className="section">
        <div className="marketing-card auth-card">
          <h3>{mode === "password" ? "Sign in" : "Email me a link"}</h3>
          <p>
            {mode === "password"
              ? "Sign in with your email and password."
              : "We'll email you a one-time sign-in link."}
          </p>

          {mode === "password" ? (
            <form className="auth-form" onSubmit={submitPassword}>
              <div className="auth-field">
                <label htmlFor="login-email">Email</label>
                <input
                  id="login-email"
                  className="auth-input"
                  type="email"
                  value={email}
                  autoFocus
                  autoComplete="email"
                  placeholder="you@example.com"
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                />
              </div>
              <div className="auth-field">
                <label htmlFor="login-password">Password</label>
                <input
                  id="login-password"
                  className="auth-input"
                  type="password"
                  value={password}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                />
              </div>
              {error && <p className="auth-error">{error}</p>}
              <button className="primary-cta block" type="submit" disabled={!email || !password || pending}>
                {pending ? "Signing in..." : "Continue →"}
              </button>
              <Link href="/forgot-password" className="auth-forgot">
                Forgot password?
              </Link>
            </form>
          ) : (
            <form className="auth-form" onSubmit={submitMagic}>
              <div className="auth-field">
                <label htmlFor="magic-email">Email</label>
                <input
                  id="magic-email"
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
                {pending ? "Sending..." : "Email me a sign-in link →"}
              </button>
            </form>
          )}

          <button
            type="button"
            className="auth-linkbtn"
            onClick={() => {
              setMode(mode === "password" ? "magic" : "password");
              setError(null);
              setNotice(null);
            }}
          >
            {mode === "password" ? "Sign in with a magic link instead" : "Sign in with a password instead"}
          </button>

          <p className="auth-alt">
            Don't have an account? <Link href="/register">Create one</Link>
          </p>
        </div>
      </section>
    </MarketingLayout>
  );
}
