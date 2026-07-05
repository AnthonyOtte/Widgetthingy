import { Link } from "wouter";
import { MarketingLayout } from "@/components/MarketingLayout";

export function Landing() {
  const heroImg = `${import.meta.env.BASE_URL}assets/img/hero-banner.jpg`;
  return (
    <MarketingLayout address="widgetthingy.com">
      <section className="hero">
        <div>
          <div className="eyebrow">
            <span className="dot"></span>Now with WhatsApp Business API support
          </div>
          <h1>
            Turn every visitor into a <span className="gradient-text">WhatsApp chat</span> — in 30
            seconds.
          </h1>
          <p>
            Drop one line of code and your site gets a slick, brand-matched chat widget that opens
            WhatsApp directly. No plugins, no code, no monthly per-agent tax.
          </p>
          <div className="cta-row">
            <Link className="primary-cta" href="/register">
              Get your widget →
            </Link>
            <Link className="secondary-cta" href="/docs">
              ▶ Watch demo
            </Link>
          </div>
          <div className="hero-stats">
            <div>
              <strong>14,200+</strong>
              <span>Sites embedding</span>
            </div>
            <div>
              <strong>3.1M</strong>
              <span>Chats opened / mo</span>
            </div>
            <div>
              <strong>4.9★</strong>
              <span>G2 &amp; Capterra</span>
            </div>
          </div>
        </div>
        <div className="hero-card">
          <img src={heroImg} alt="WidgetThingy WhatsApp widget preview" />
        </div>
      </section>

      <section className="logo-strip">
        <p>Trusted by teams at</p>
        <div className="logos">
          <span>Northwind</span>
          <span>Acme Co</span>
          <span>Loomly</span>
          <span>Kestrel</span>
          <span>Halo Labs</span>
          <span>Meridian</span>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>One embed. Every widget your site needs.</h2>
          <p>
            Start with WhatsApp. Add Instagram feeds, Google Reviews, TikTok videos, LinkedIn posts,
            files or PDFs later from the same dashboard.
          </p>
        </div>
        <div className="grid cols-3">
          <div className="marketing-card">
            <div className="icon">WA</div>
            <h3>WhatsApp chat</h3>
            <p>Open chats from any page with pre-filled messages, working hours and routing.</p>
          </div>
          <div className="marketing-card">
            <div className="icon">IG</div>
            <h3>Social feeds</h3>
            <p>Show Instagram, TikTok, Facebook and LinkedIn content without rebuilding the site.</p>
          </div>
          <div className="marketing-card">
            <div className="icon">★</div>
            <h3>Reviews and proof</h3>
            <p>Embed Google and Facebook reviews to build trust where buyers make decisions.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Designed for agencies and small teams.</h2>
          <p>
            Create, style and publish widgets from one workspace. The dashboard design is shared
            across every plugin type.
          </p>
        </div>
        <div className="grid cols-4">
          <div className="marketing-card">
            <h3>One script</h3>
            <p>Install once. Update widgets without touching the website again.</p>
          </div>
          <div className="marketing-card">
            <h3>Live preview</h3>
            <p>See every change before you publish it.</p>
          </div>
          <div className="marketing-card">
            <h3>Reusable settings</h3>
            <p>Sources, layout, content, style and settings work across all plugins.</p>
          </div>
          <div className="marketing-card">
            <h3>Client ready</h3>
            <p>Simple screens that clients can understand and approve fast.</p>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
