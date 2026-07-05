import { Link, useLocation } from "wouter";
import type { ReactNode } from "react";
import { logoutUser } from "@/lib/userAuth";

type ActiveNav = "widgets" | "create" | "billing" | "docs" | "account";

export function DashboardLayout({
  active,
  children,
}: {
  active: ActiveNav;
  children: ReactNode;
}) {
  const [, setLocation] = useLocation();

  const signOut = async () => {
    try {
      await logoutUser();
    } finally {
      setLocation("/login");
    }
  };

  return (
    <div className="app-body" style={{ height: "100vh" }}>
      <div className="dashboard-shell">
        <aside className="dash-sidebar">
          <Link className="dash-brand" href="/">
            <span className="logo">W</span>
            <strong>WidgetThingy</strong>
          </Link>
          <nav className="dash-nav">
            <Link className={active === "widgets" ? "active" : ""} href="/dashboard">
              Widgets
            </Link>
            <Link className={active === "create" ? "active" : ""} href="/create">
              Create Widget
            </Link>
            <Link className={active === "billing" ? "active" : ""} href="/pricing">
              Billing
            </Link>
            <Link className={active === "docs" ? "active" : ""} href="/docs">
              Docs
            </Link>
          </nav>
          <button type="button" className="dash-signout" onClick={signOut}>
            Sign out
          </button>
        </aside>
        <main className="dash-main">{children}</main>
      </div>
    </div>
  );
}
