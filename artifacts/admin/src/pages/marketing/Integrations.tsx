import { MarketingLayout } from "@/components/MarketingLayout";

export function Integrations() {
  return (
    <MarketingLayout address="widgetthingy.com/integrations" active="/integrations">
      <section className="page-hero">
        <div className="eyebrow">Integrations</div>
        <h1>Works with the tools your clients already use.</h1>
        <p>
          Install the same embed across WordPress, Shopify, Webflow, Wix, Squarespace, Framer,
          custom HTML and Replit builds.
        </p>
      </section>
      <section className="section">
        <div className="grid cols-3">
          <div className="marketing-card">
            <div className="icon">WP</div>
            <h3>WordPress</h3>
            <p>Paste the script into the theme, header manager or tag manager.</p>
          </div>
          <div className="marketing-card">
            <div className="icon">S</div>
            <h3>Shopify</h3>
            <p>Add widgets to product pages, cart pages and support areas.</p>
          </div>
          <div className="marketing-card">
            <div className="icon">GTM</div>
            <h3>Google Tag Manager</h3>
            <p>Publish widgets across multiple websites without dev access.</p>
          </div>
          <div className="marketing-card">
            <div className="icon">GA4</div>
            <h3>Analytics</h3>
            <p>Send clicks, opens and conversion events to GA4.</p>
          </div>
          <div className="marketing-card">
            <div className="icon">META</div>
            <h3>Meta Pixel</h3>
            <p>Track chat opens and feed engagement as campaign actions.</p>
          </div>
          <div className="marketing-card">
            <div className="icon">API</div>
            <h3>API</h3>
            <p>Use widget settings in your own app or client portal.</p>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
