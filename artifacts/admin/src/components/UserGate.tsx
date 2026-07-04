// Gates the admin widget-management app behind a user session (auth-kit
// session_token cookie). While the check is in-flight shows a spinner; if
// there is no valid session redirects to /login; otherwise renders children
// with the resolved user available via UserContext.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import { Loader2 } from "lucide-react";
import { fetchCurrentUser, type AuthUser } from "@/lib/userAuth";

const UserContext = createContext<AuthUser | null>(null);

export function useCurrentUser(): AuthUser | null {
  return useContext(UserContext);
}

export function UserGate({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null | "loading">("loading");
  const [, setLocation] = useLocation();

  useEffect(() => {
    fetchCurrentUser()
      .then((u) => {
        if (u === null) {
          setLocation("/login");
        } else {
          setUser(u);
        }
      })
      .catch(() => setLocation("/login"));
  }, []);

  if (user === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) return null;

  return <UserContext.Provider value={user}>{children}</UserContext.Provider>;
}
