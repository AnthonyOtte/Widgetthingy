import { MarketingLayout } from "@/components/MarketingLayout";

export function Widgets() {
  return (
    <MarketingLayout address="widgetthingy.com/widgets" active="/widgets">
      <section className="page-hero">
        <div className="eyebrow">Widgets</div>
        <h1>Launch the widgets clients ask for most.</h1>
        <p>Use one dashboard for chat, social content, reviews and website embeds.</p>
      </section>
      <section className="section">
        <div className="grid cols-4">
          <div className="marketing-card">
            <div className="icon">WA</div>
            <h3>WhatsApp</h3>
            <p>Floating bubble, inline button, business hours and pre-filled messages.</p>
          </div>
          <div className="marketing-card">
            <div className="icon">IG</div>
            <h3>Instagram Feed</h3>
            <p>Grid or slider feed with source controls and post styling.</p>
          </div>
          <div className="marketing-card">
            <div className="icon">G</div>
            <h3>Google Reviews</h3>
            <p>Review carousel, rating badges and location-based sources.</p>
          </div>
          <div className="marketing-card">
            <div className="icon">FB</div>
            <h3>Facebook</h3>
            <p>Page feed and review widgets with shared styling controls.</p>
          </div>
          <div className="marketing-card">
            <div className="icon">TT</div>
            <h3>TikTok</h3>
            <p>Video grid and campaign feed embeds.</p>
          </div>
          <div className="marketing-card">
            <div className="icon">IN</div>
            <h3>LinkedIn</h3>
            <p>Company posts, badges and hiring content embeds.</p>
          </div>
          <div className="marketing-card">
            <div className="icon">PDF</div>
            <h3>PDF Embed</h3>
            <p>Embed catalogues, menus, brochures and reports.</p>
          </div>
          <div className="marketing-card">
            <div className="icon">FILE</div>
            <h3>File Embed</h3>
            <p>Host and show downloadable assets inside branded blocks.</p>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
