import { useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { MarketingLayout } from "@/components/MarketingLayout";
import { registerUser, UserAuthError } from "@/lib/userAuth";

export function UserRegister() {
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setError(null);
    setPending(true);
    try {
      await registerUser(email, password);
      setLocation("/dashboard");
    } catch (err) {
      setError(
        err instanceof UserAuthError ? err.message : "Unable to create account. Please try again.",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <MarketingLayout address="widgetthingy.com/signup">
      <section className="page-hero">
        <div className="eyebrow">Get started</div>
        <h1>Create your WidgetThingy account.</h1>
        <p>Sign up to build, style and publish widgets from one dashboard.</p>
      </section>
      <section className="section">
        <div className="marketing-card auth-card">
          <h3>Create account</h3>
          <p>Start free — no credit card required.</p>
          <form className="auth-form" onSubmit={submit}>
            <div className="auth-field">
              <label htmlFor="register-email">Email</label>
              <input
                id="register-email"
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
              <label htmlFor="register-password">Password</label>
              <input
                id="register-password"
                className="auth-input"
                type="password"
                value={password}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
              />
            </div>
            {error && <p className="auth-error">{error}</p>}
            <button className="primary-cta block" type="submit" disabled={!email || !password || pending}>
              {pending ? "Creating account..." : "Create account →"}
            </button>
          </form>

          <p className="auth-alt">
            Already have an account? <Link href="/login">Sign in</Link>
          </p>
        </div>
      </section>
    </MarketingLayout>
  );
}
