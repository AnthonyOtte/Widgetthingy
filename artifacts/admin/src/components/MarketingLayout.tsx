import { Link } from "wouter";
import type { ReactNode } from "react";
import { useState } from "react";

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
  const [menuOpen, setMenuOpen] = useState(false);
  const close = () => setMenuOpen(false);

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
              <Link className="signin" href="/login">Sign in</Link>
              <Link className="dark-btn" href="/register">Start free →</Link>
            </div>
            <button className="hamburger" onClick={() => setMenuOpen(true)} aria-label="Open menu">
              <svg width="20" height="16" viewBox="0 0 20 16" fill="none">
                <rect width="20" height="2" rx="1" fill="currentColor" />
                <rect y="7" width="20" height="2" rx="1" fill="currentColor" />
                <rect y="14" width="20" height="2" rx="1" fill="currentColor" />
              </svg>
            </button>
          </div>

          {menuOpen && (
            <div className="mob-nav-overlay" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
              <div className="mob-nav-panel">
                <div className="mob-nav-head">
                  <Link className="brand-mark" href="/" onClick={close}>
                    <span className="logo">W</span>
                    <span>WidgetThingy</span>
                  </Link>
                  <button className="mob-nav-close" onClick={close} aria-label="Close menu">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M1 1l14 14M15 1L1 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>
                <div className="mob-nav-links">
                  {NAV.map((n) => (
                    <Link
                      key={n.href}
                      href={n.href}
                      className={active === n.href ? "active" : ""}
                      onClick={close}
                    >
                      {n.label}
                    </Link>
                  ))}
                </div>
                <div className="mob-nav-ctas">
                  <Link className="mob-signin" href="/login" onClick={close}>Sign in</Link>
                  <Link className="dark-btn mob-start" href="/register" onClick={close}>Start free →</Link>
                </div>
              </div>
            </div>
          )}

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
