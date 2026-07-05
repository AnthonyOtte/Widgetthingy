import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { DashboardLayout } from "@/components/DashboardLayout";
import { fetchCurrentUser, logoutUser, type AuthUser } from "@/lib/userAuth";

export function Account() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((u) => {
        if (!active) return;
        if (!u) {
          setLocation("/login");
          return;
        }
        setUser(u);
      })
      .catch(() => {
        if (active) setLocation("/login");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [setLocation]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logoutUser();
    } finally {
      setLocation("/login");
    }
  };

  if (loading) {
    return (
      <div className="app-body" style={{ height: "100vh", display: "grid", placeItems: "center", color: "#667085", fontWeight: 700 }}>
        Loading your account…
      </div>
    );
  }

  if (!user) return null;

  return (
    <DashboardLayout active="account">
      <div className="dash-header">
        <div>
          <h1>Account</h1>
          <p>Manage your WidgetThingy sign-in.</p>
        </div>
      </div>
      <div className="marketing-card" style={{ maxWidth: 520 }}>
        <h3>Signed in</h3>
        <div className="settings-list" style={{ marginTop: 12 }}>
          <div className="settings-row">
            <span className="label">Email</span>
            <span className="value">{user.email}</span>
          </div>
          <div className="settings-row">
            <span className="label">Role</span>
            <span className="value" style={{ textTransform: "capitalize" }}>{user.role}</span>
          </div>
        </div>
        <button
          className="secondary-cta"
          style={{ marginTop: 18 }}
          onClick={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </DashboardLayout>
  );
}
