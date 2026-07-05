import { MarketingLayout } from "@/components/MarketingLayout";
import igIcon from "@assets/instagram_1783264271044.png";
import googleIcon from "@assets/google_1783264251980.png";
import ttIcon from "@assets/tiktok_1783264271045.png";
import liIcon from "@assets/linkedin_1783264271045.png";
import waIcon from "@assets/whatsapp_1783264271043.png";
import fbIcon from "@assets/facebook_1783264271044.png";
import pdfIcon from "@assets/pdf_1783264251980.png";
import fileIcon from "@assets/file_1783264251979.png";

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
            <div className="icon"><img src={waIcon} alt="WhatsApp" /></div>
            <h3>WhatsApp</h3>
            <p>Floating bubble, inline button, business hours and pre-filled messages.</p>
          </div>
          <div className="marketing-card">
            <div className="icon"><img src={igIcon} alt="Instagram" /></div>
            <h3>Instagram Feed</h3>
            <p>Grid or slider feed with source controls and post styling.</p>
          </div>
          <div className="marketing-card">
            <div className="icon"><img src={googleIcon} alt="Google" /></div>
            <h3>Google Reviews</h3>
            <p>Review carousel, rating badges and location-based sources.</p>
          </div>
          <div className="marketing-card">
            <div className="icon"><img src={fbIcon} alt="Facebook" /></div>
            <h3>Facebook</h3>
            <p>Page feed and review widgets with shared styling controls.</p>
          </div>
          <div className="marketing-card">
            <div className="icon"><img src={ttIcon} alt="TikTok" /></div>
            <h3>TikTok</h3>
            <p>Video grid and campaign feed embeds.</p>
          </div>
          <div className="marketing-card">
            <div className="icon"><img src={liIcon} alt="LinkedIn" /></div>
            <h3>LinkedIn</h3>
            <p>Company posts, badges and hiring content embeds.</p>
          </div>
          <div className="marketing-card">
            <div className="icon"><img src={pdfIcon} alt="PDF" /></div>
            <h3>PDF Embed</h3>
            <p>Embed catalogues, menus, brochures and reports.</p>
          </div>
          <div className="marketing-card">
            <div className="icon"><img src={fileIcon} alt="File" /></div>
            <h3>File Embed</h3>
            <p>Host and show downloadable assets inside branded blocks.</p>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
