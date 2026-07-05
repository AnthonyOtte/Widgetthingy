import { MarketingLayout } from "@/components/MarketingLayout";

export function Product() {
  return (
    <MarketingLayout address="widgetthingy.com/product" active="/product">
      <section className="page-hero">
        <div className="eyebrow">Product</div>
        <h1>All your website widgets in one clean dashboard.</h1>
        <p>
          Build chat widgets, feeds, reviews and embeds from one place. Keep each plugin familiar
          with the same settings structure.
        </p>
      </section>
      <section className="section">
        <div className="grid cols-3">
          <div className="marketing-card">
            <div className="icon">1</div>
            <h3>Pick a widget</h3>
            <p>Choose WhatsApp, Instagram, Google Reviews, TikTok, LinkedIn, Facebook, PDF or file embed.</p>
          </div>
          <div className="marketing-card">
            <div className="icon">2</div>
            <h3>Set it up</h3>
            <p>Add sources, choose a layout, control content and style the widget to match the brand.</p>
          </div>
          <div className="marketing-card">
            <div className="icon">3</div>
            <h3>Publish once</h3>
            <p>Copy the embed code and update the widget from the dashboard any time.</p>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="section-head">
          <h2>Built around a reusable editor.</h2>
          <p>Every plugin uses the same pattern: Sources, Layout, Content, Style and Settings.</p>
        </div>
        <div className="grid cols-4">
          <div className="marketing-card">
            <h3>Sources</h3>
            <p>Connect accounts, paste URLs or upload files.</p>
          </div>
          <div className="marketing-card">
            <h3>Layout</h3>
            <p>Grid, slider, list, bubble or inline display controls.</p>
          </div>
          <div className="marketing-card">
            <h3>Content</h3>
            <p>Choose what shows and how visitors interact.</p>
          </div>
          <div className="marketing-card">
            <h3>Style</h3>
            <p>Control colours, spacing, type and custom CSS.</p>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
