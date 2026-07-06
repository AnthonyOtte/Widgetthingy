import { useState, useEffect } from "react";
import { Link } from "wouter";
import { MarketingLayout } from "@/components/MarketingLayout";
import { VisualPanel } from "@/components/VisualPanel";
import { useReveal } from "@/hooks/useReveal";

const WIDGETS = [
  { key: "WA", label: "WhatsApp chat", name: "WhatsApp chat widget", pitch: "Open direct WhatsApp enquiries with pre-filled messages, working hours and click tracking." },
  { key: "IG", label: "Instagram feed", name: "Instagram feed", pitch: "Show your latest posts in a clean grid or slider without rebuilding your page." },
  { key: "GR", label: "Google Reviews", name: "Google Reviews widget", pitch: "Place ratings, review snippets and trust signals close to buying decisions." },
  { key: "FB", label: "Facebook feed", name: "Facebook feed", pitch: "Bring page updates, campaigns and social content into your website layout." },
  { key: "FR", label: "Facebook reviews", name: "Facebook reviews widget", pitch: "Turn Facebook recommendations into proof on service, product and location pages." },
  { key: "PDF", label: "PDF embed", name: "PDF embed", pitch: "Display menus, catalogues, brochures and reports in a fast on-page viewer." },
  { key: "FILE", label: "File embed", name: "File embed", pitch: "Make downloads easy with branded file cards, buttons and clear descriptions." },
];

export function Landing() {
  const [activeIdx, setActiveIdx] = useState(0);
  useReveal();

  useEffect(() => {
    const t = setInterval(() => setActiveIdx((i) => (i + 1) % WIDGETS.length), 3200);
    return () => clearInterval(t);
  }, []);

  const heroImg = `${import.meta.env.BASE_URL}assets/img/hero-banner.jpg`;
  const w = WIDGETS[activeIdx];

  return (
    <MarketingLayout address="widgetthingy.com">
      <section className="hero home-hero">
        <div className="reveal">
          <div className="eyebrow"><span className="dot"></span>No-code website widgets</div>
          <h1>Add a <span className="gradient-text">{w.name}</span> that helps visitors act.</h1>
          <p>{w.pitch}</p>
          <div className="cta-row">
            <Link href="/register" className="primary-cta">Start free →</Link>
            <Link href="/widgets" className="secondary-cta">Explore widgets</Link>
          </div>
          <div className="hero-stats proof-row">
            <div><strong>One embed</strong><span>Install once and manage from the dashboard</span></div>
            <div><strong>All key widgets</strong><span>Chat, feeds, reviews, PDFs and file embeds</span></div>
            <div><strong>Brand control</strong><span>Match your colours, layout and website style</span></div>
          </div>
        </div>
        <div className="hero-card reveal hero-media">
          <img alt="WidgetThingy website widget preview" src={heroImg} />
          <div className="hero-pills">
            {WIDGETS.map((widget, i) => (
              <button
                key={widget.key}
                type="button"
                className={`widget-pill${i === activeIdx ? " active" : ""}`}
                onClick={() => setActiveIdx(i)}
              >
                <strong>{widget.key}</strong>
                <span>{widget.label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="logo-strip">
        <p>Built for websites that need faster action</p>
        <div className="logos category-strip">
          <span>Agencies</span>
          <span>Ecommerce</span>
          <span>Local services</span>
          <span>Property</span>
          <span>Hospitality</span>
          <span>Publishers</span>
        </div>
      </section>

      <section className="section">
        <div className="section-head reveal">
          <h2>One clean widget system for the parts of your site that need to work harder.</h2>
          <p>WidgetThingy helps you add chat, reviews, feeds and content embeds without stacking heavy plugins or waiting on a developer for every change.</p>
        </div>
        <div className="grid cols-3">
          <div className="marketing-card reveal">
            <div className="icon text-icon">WA</div>
            <h3>Turn visits into conversations</h3>
            <p>Add a WhatsApp chat widget with routed numbers, default messages and click events so visitors can contact you while they are ready to act.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">★</div>
            <h3>Show proof where trust matters</h3>
            <p>Use Google Reviews and Facebook Reviews widgets on service pages, location pages and landing pages where buyers need reassurance.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">IG</div>
            <h3>Keep content fresh</h3>
            <p>Pull social feeds and website embeds into pages without redesigning sections each time the business has new content.</p>
          </div>
        </div>
      </section>

      <section className="section split-section">
        <div className="section-copy reveal">
          <span className="eyebrow small">Built for daily website work</span>
          <h2>Update a widget in minutes, not in your next development sprint.</h2>
          <p>Your team can create a widget, choose a source, adjust the layout, match the brand and publish a clean embed. Developers still get control when they need it. Marketers get speed when they need it.</p>
          <ul className="check-list">
            <li>Style controls for colours, corners, spacing and labels</li>
            <li>Layouts for bubbles, grids, sliders, badges and inline embeds</li>
            <li>GA4, Meta Pixel and webhook-ready events for key actions</li>
            <li>Reusable setup pattern across every widget type</li>
          </ul>
          <div className="cta-row">
            <Link href="/product" className="primary-cta">See how it works →</Link>
          </div>
        </div>
        <VisualPanel
          title="WidgetThingy dashboard"
          sidebarItems={["Sources", "Layout", "Content", "Style", "Tracking"]}
          chipLabel="Publish-ready preview"
        />
      </section>

      <section className="section">
        <div className="section-head reveal">
          <h2>Website widgets without plugin clutter.</h2>
          <p>Use WidgetThingy when you want practical website tools that look good, load cleanly and stay easy to manage after launch.</p>
        </div>
        <div className="grid cols-4">
          <div className="marketing-card reveal">
            <div className="icon text-icon">1</div>
            <h3>Fast install</h3>
            <p>Paste one embed on your website or add it through Google Tag Manager. Keep changes inside WidgetThingy.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">2</div>
            <h3>Consistent editing</h3>
            <p>Sources, layout, content, style and tracking follow the same pattern across every widget.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">3</div>
            <h3>Client friendly</h3>
            <p>Preview changes before publishing so clients can approve the look without touching code.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">4</div>
            <h3>Built for growth</h3>
            <p>Start with one widget and add more as campaigns, landing pages and support needs grow.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="final-cta reveal">
          <div>
            <span className="eyebrow small">Next step</span>
            <h2>Ready to make your website easier to act on?</h2>
            <p>Start with a free WidgetThingy account. Build your first chat, review, feed or embed widget today.</p>
          </div>
          <div className="cta-row">
            <Link href="/register" className="primary-cta">Create your free account →</Link>
            <Link href="/docs" className="secondary-cta">Read the docs</Link>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
