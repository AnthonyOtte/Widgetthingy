import { Link } from "wouter";
import { MarketingLayout } from "@/components/MarketingLayout";
import { VisualPanel } from "@/components/VisualPanel";
import { useReveal } from "@/hooks/useReveal";

export function Customers() {
  useReveal();
  return (
    <MarketingLayout address="widgetthingy.com/customers" active="/customers">
      <section className="page-hero">
        <div className="eyebrow">Customers</div>
        <h1>Made for teams that need useful website changes without the wait.</h1>
        <p>WidgetThingy works for agencies, ecommerce teams, local service brands and content teams that need better website actions without redesigning the site every time.</p>
      </section>

      <section className="section">
        <div className="grid cols-3">
          <div className="marketing-card reveal">
            <div className="icon text-icon">AG</div>
            <h3>Agencies</h3>
            <p>Ship reusable widget setups across client websites while keeping the design and reporting clean.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">EC</div>
            <h3>Ecommerce teams</h3>
            <p>Add chat, reviews, social proof and useful files to product and collection pages.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">LS</div>
            <h3>Local service brands</h3>
            <p>Make it easier for visitors to ask questions, check proof and contact the right team.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">PR</div>
            <h3>Property teams</h3>
            <p>Use widgets for location pages, enquiry pages, tenant resources and brochure embeds.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">HT</div>
            <h3>Hospitality brands</h3>
            <p>Place menus, reviews, social feeds and chat widgets where guests plan and book.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">CT</div>
            <h3>Content teams</h3>
            <p>Add PDFs, file embeds, campaign assets and social feeds without rebuilding page sections.</p>
          </div>
        </div>
      </section>

      <section className="section split-section">
        <div className="section-copy reveal">
          <span className="eyebrow small">Practical workflows</span>
          <h2>Use widgets where they support a real visitor decision.</h2>
          <p>A good widget reduces friction. It answers a question, builds trust or gives the visitor a useful next step. That makes it easier to brief, approve and measure.</p>
          <ul className="check-list">
            <li>Lead pages - WhatsApp chat and direct enquiry prompts</li>
            <li>Service pages - Google Reviews and FAQ support</li>
            <li>Product pages - files, social proof and contact prompts</li>
            <li>Homepages - social feeds and trust badges</li>
            <li>Resource pages - PDF and file embeds</li>
          </ul>
        </div>
        <VisualPanel
          title="Customer workflow"
          sidebarItems={["Brief", "Design", "Preview", "Publish", "Report"]}
          chipLabel="Build, approve, publish"
        />
      </section>

      <section className="section">
        <div className="section-head reveal">
          <h2>What teams gain from a widget platform.</h2>
          <p>WidgetThingy helps you keep smaller website requests moving while protecting the main site design.</p>
        </div>
        <div className="grid cols-3">
          <div className="marketing-card reveal">
            <div className="icon text-icon">↔</div>
            <h3>Less developer back-and-forth</h3>
            <p>Small content and widget changes can happen from the dashboard once the embed is in place.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">✓</div>
            <h3>Cleaner client approvals</h3>
            <p>Preview widgets before publishing and keep the approval focused on content, layout and call to action.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">▣</div>
            <h3>More useful reporting</h3>
            <p>Track the website actions that normally sit outside form submissions and page views.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="final-cta reveal">
          <div>
            <span className="eyebrow small">Next step</span>
            <h2>Give your team a faster way to improve live websites.</h2>
            <p>Start with the widget your visitors need most, then expand your setup from the same dashboard.</p>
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
