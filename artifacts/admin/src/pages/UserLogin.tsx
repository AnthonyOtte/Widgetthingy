import { useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { loginUser, requestLoginLink, UserAuthError } from "@/lib/userAuth";
import { LogIn, Mail } from "lucide-react";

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
      setLocation("/");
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
    <div className="min-h-screen flex items-center justify-center bg-background p-4 font-sans">
      <Card className="w-full max-w-sm">
        <CardHeader className="space-y-1 text-center">
          <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-2">
            {mode === "password" ? (
              <LogIn className="h-6 w-6 text-primary" />
            ) : (
              <Mail className="h-6 w-6 text-primary" />
            )}
          </div>
          <CardTitle className="text-2xl">Sign in</CardTitle>
          <CardDescription>
            {mode === "password"
              ? "Sign in with your email and password."
              : "We'll email you a one-time sign-in link."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {mode === "password" ? (
            <form onSubmit={submitPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="login-email">Email</Label>
                <Input
                  id="login-email"
                  type="email"
                  value={email}
                  autoFocus
                  autoComplete="email"
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="you@example.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="login-password">Password</Label>
                <Input
                  id="login-password"
                  type="password"
                  value={password}
                  autoComplete="current-password"
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="••••••••"
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={!email || !password || pending}>
                {pending ? "Signing in..." : "Sign in"}
              </Button>
              <div className="text-center">
                <Link
                  href="/forgot-password"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
            </form>
          ) : (
            <form onSubmit={submitMagic} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="magic-email">Email</Label>
                <Input
                  id="magic-email"
                  type="email"
                  value={email}
                  autoFocus
                  autoComplete="email"
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                    if (notice) setNotice(null);
                  }}
                  placeholder="you@example.com"
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              {notice && <p className="text-sm text-muted-foreground">{notice}</p>}
              <Button type="submit" className="w-full" disabled={!email || pending}>
                {pending ? "Sending..." : "Email me a sign-in link"}
              </Button>
            </form>
          )}

          <button
            type="button"
            className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors"
            onClick={() => {
              setMode(mode === "password" ? "magic" : "password");
              setError(null);
              setNotice(null);
            }}
          >
            {mode === "password" ? "Sign in with a magic link instead" : "Sign in with a password instead"}
          </button>

          <p className="text-center text-sm text-muted-foreground">
            Don't have an account?{" "}
            <Link href="/register" className="text-primary hover:underline font-medium">
              Create one
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
