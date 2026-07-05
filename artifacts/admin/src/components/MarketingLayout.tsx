import { Link } from "wouter";
import type { ReactNode } from "react";

const NAV = [
  { href: "/product", label: "Product" },
  { href: "/widgets", label: "Widgets" },
  { href: "/integrations", label: "Integrations" },
  { href: "/docs", label: "Docs" },
  { href: "/pricing", label: "Pricing" },
  { href: "/customers", label: "Customers" },
];

export function MarketingLayout({
  address,
  active,
  children,
}: {
  address: string;
  active?: string;
  children: ReactNode;
}) {
  return (
    <div className="site-page">
      <div className="browser-shell">
        <div className="browser-bar">
          <div className="window-dots">
            <span></span>
            <span></span>
            <span></span>
          </div>
          <div className="address">{address}</div>
        </div>
        <main className="marketing-stage">
          <div className="marketing-nav">
            <Link className="brand-mark" href="/">
              <span className="logo">W</span>
              <span>WidgetThingy</span>
            </Link>
            <nav>
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className={active === n.href ? "active" : ""}>
                  {n.label}
                </Link>
              ))}
            </nav>
            <div className="nav-actions">
              <Link className="signin" href="/login">
                Sign in
              </Link>
              <Link className="dark-btn" href="/register">
                Start free →
              </Link>
            </div>
          </div>

          {children}

          <footer className="footer">
            <div>© 2026 WidgetThingy · widgetthingy.com</div>
            <div>Docs · Changelog · Status · Privacy · Terms</div>
          </footer>
        </main>
      </div>
    </div>
  );
}
