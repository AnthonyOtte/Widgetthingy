import { Link } from "wouter";
import { MarketingLayout } from "@/components/MarketingLayout";
import { VisualPanel } from "@/components/VisualPanel";
import { useReveal } from "@/hooks/useReveal";

export function Widgets() {
  useReveal();
  return (
    <MarketingLayout address="widgetthingy.com/widgets" active="/widgets">
      <section className="page-hero">
        <div className="eyebrow">Widgets</div>
        <h1>Launch the website widgets visitors already understand.</h1>
        <p>Use WidgetThingy for the practical website widgets that support enquiries, trust, social proof and useful downloads.</p>
      </section>

      <section className="section">
        <div className="grid cols-4">
          <div className="marketing-card reveal">
            <div className="icon text-icon">WA</div>
            <h3>WhatsApp chat</h3>
            <p>Open direct WhatsApp enquiries with pre-filled messages, working hours and click tracking.</p>
            <Link className="text-link" href="/register">Create this widget →</Link>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">IG</div>
            <h3>Instagram feed</h3>
            <p>Show your latest posts in a clean grid or slider without rebuilding your page.</p>
            <Link className="text-link" href="/register">Create this widget →</Link>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">GR</div>
            <h3>Google Reviews</h3>
            <p>Place ratings, review snippets and trust signals close to buying decisions.</p>
            <Link className="text-link" href="/register">Create this widget →</Link>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">FB</div>
            <h3>Facebook feed</h3>
            <p>Bring page updates, campaigns and social content into your website layout.</p>
            <Link className="text-link" href="/register">Create this widget →</Link>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">FR</div>
            <h3>Facebook reviews</h3>
            <p>Turn Facebook recommendations into proof on service, product and location pages.</p>
            <Link className="text-link" href="/register">Create this widget →</Link>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">PDF</div>
            <h3>PDF embed</h3>
            <p>Display menus, catalogues, brochures and reports in a fast on-page viewer.</p>
            <Link className="text-link" href="/register">Create this widget →</Link>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">FILE</div>
            <h3>File embed</h3>
            <p>Make downloads easy with branded file cards, buttons and clear descriptions.</p>
            <Link className="text-link" href="/register">Create this widget →</Link>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">SOC</div>
            <h3>Social media suite</h3>
            <p>Manage social proof, feeds and content embeds from one reusable dashboard.</p>
            <Link className="text-link" href="/register">Create this widget →</Link>
          </div>
        </div>
      </section>

      <section className="section split-section">
        <div className="section-copy reveal">
          <span className="eyebrow small">Choose by goal</span>
          <h2>Match each widget to a clear website outcome.</h2>
          <p>Every widget should earn its place on the page. Use chat when visitors need quick answers. Use reviews when they need trust. Use feeds when freshness matters. Use embeds when content must stay easy to access.</p>
          <ul className="check-list">
            <li>Landing pages - WhatsApp chat and reviews</li>
            <li>Homepages - review badges, social feeds and featured content</li>
            <li>Product pages - proof, support files and enquiry buttons</li>
            <li>Blog pages - related downloads, PDFs and campaign content</li>
            <li>Location pages - local reviews and direct contact widgets</li>
          </ul>
        </div>
        <VisualPanel
          title="Widget library"
          sidebarItems={["Chat", "Reviews", "Feeds", "PDFs", "Files"]}
          chipLabel="Pick your next widget"
        />
      </section>

      <section className="section">
        <div className="section-head reveal">
          <h2>Designed to look native on your site.</h2>
          <p>WidgetThingy gives you enough control to make each widget feel like part of your website, not a pasted-on third-party box.</p>
        </div>
        <div className="grid cols-3">
          <div className="marketing-card reveal">
            <div className="icon text-icon">▦</div>
            <h3>Layout choices</h3>
            <p>Use floating bubbles, inline buttons, review carousels, feed grids, sliders and file cards.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">✓</div>
            <h3>Display control</h3>
            <p>Set labels, empty states, button copy, profile details, badges and item counts.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">↗</div>
            <h3>Tracking events</h3>
            <p>Send useful actions into your analytics setup so widget value can show in reports.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="final-cta reveal">
          <div>
            <span className="eyebrow small">Next step</span>
            <h2>Pick your first widget and build from there.</h2>
            <p>Start with the widget that supports your current website goal. Add more when you need them.</p>
          </div>
          <div className="cta-row">
            <Link href="/register" className="primary-cta">Start free →</Link>
            <Link href="/docs" className="secondary-cta">Read the docs</Link>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
