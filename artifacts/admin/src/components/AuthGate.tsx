import { useState, type FormEvent, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetAuthSession,
  useLogin,
  getGetAuthSessionQueryKey,
} from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Loader2, Lock } from "lucide-react";

// Gates the whole admin app behind the session check. While the check is in
// flight we show a spinner; if there is no valid session we show the login
// screen; otherwise the app renders. Child queries (widgets, etc.) only run
// once authenticated, so they never fire unauthenticated 401s.
export function AuthGate({ children }: { children: ReactNode }) {
  const { data, isLoading } = useGetAuthSession({
    query: {
      queryKey: getGetAuthSessionQueryKey(),
      retry: false,
      refetchOnWindowFocus: false,
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (data?.authenticated) return <>{children}</>;

  return <LoginScreen />;
}

function LoginScreen() {
  const queryClient = useQueryClient();
  const login = useLogin();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setError(null);
    login.mutate(
      { data: { password } },
      {
        onSuccess: () => {
          setPassword("");
          // Re-run the session check; it now resolves to authenticated and the
          // app renders in place of this screen.
          queryClient.invalidateQueries({ queryKey: getGetAuthSessionQueryKey() });
        },
        onError: (err: unknown) => {
          const status = (err as { status?: number } | null)?.status;
          setError(
            status === 429
              ? "Too many attempts. Please wait a few minutes and try again."
              : "Incorrect password. Please try again.",
          );
        },
      },
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 font-sans">
      <Card className="w-full max-w-sm">
        <CardHeader className="space-y-1 text-center">
          <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-2">
            <Lock className="h-6 w-6 text-primary" />
          </div>
          <CardTitle className="text-2xl">Admin sign in</CardTitle>
          <CardDescription>Enter the admin password to manage your widgets.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="admin-password">Password</Label>
              <Input
                id="admin-password"
                type="password"
                value={password}
                autoFocus
                autoComplete="current-password"
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="••••••••"
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={!password || login.isPending}>
              {login.isPending ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
