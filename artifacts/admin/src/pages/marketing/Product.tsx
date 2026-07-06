import { Link } from "wouter";
import { MarketingLayout } from "@/components/MarketingLayout";
import { VisualPanel } from "@/components/VisualPanel";
import { useReveal } from "@/hooks/useReveal";

export function Product() {
  useReveal();
  return (
    <MarketingLayout address="widgetthingy.com/product" active="/product">
      <section className="page-hero">
        <div className="eyebrow">Product</div>
        <h1>One dashboard for every website widget your team needs.</h1>
        <p>Create, customise and publish no-code website widgets from one clean workspace. Keep chat, reviews, feeds and embeds under control without plugin sprawl.</p>
      </section>

      <section className="section">
        <div className="grid cols-3">
          <div className="marketing-card reveal">
            <div className="icon text-icon">1</div>
            <h3>Pick a widget</h3>
            <p>Choose WhatsApp chat, Instagram feeds, Google Reviews, Facebook content, PDFs or file embeds from the same library.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">2</div>
            <h3>Set the rules</h3>
            <p>Connect a source, choose what appears, match the layout to your page and control how visitors interact.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">3</div>
            <h3>Publish and improve</h3>
            <p>Add the embed code once, then update content, styles and tracking from the dashboard any time.</p>
          </div>
        </div>
      </section>

      <section className="section split-section">
        <VisualPanel
          title="Product workspace"
          sidebarItems={["Sources", "Layout", "Content", "Style", "Tracking"]}
          chipLabel="Sources, layout and style"
        />
        <div className="section-copy reveal">
          <span className="eyebrow small">Reusable editor</span>
          <h2>A familiar setup flow across every widget.</h2>
          <p>Every widget follows the same logic, so your team does not need to learn a new tool each time. That keeps setup simple and keeps client handovers clear.</p>
          <ul className="check-list">
            <li>Sources for accounts, URLs, locations and uploads</li>
            <li>Layout controls for grid, slider, badge, bubble and inline display</li>
            <li>Content controls for labels, calls to action and display rules</li>
            <li>Style controls for colours, borders, shadows and spacing</li>
            <li>Tracking controls for clicks, opens and conversion events</li>
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="section-head reveal">
          <h2>Built for production websites.</h2>
          <p>WidgetThingy is made for teams that care about speed, design control, search visibility and clean site management.</p>
        </div>
        <div className="grid cols-3">
          <div className="marketing-card reveal">
            <div className="icon text-icon">⚡</div>
            <h3>Lightweight embeds</h3>
            <p>Load only the widget you need on the page you place it on. Avoid bloated plugin stacks that slow pages down.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">SEO</div>
            <h3>SEO-safe content areas</h3>
            <p>Use clear headings, useful support copy and accessible labels around embedded content to support search pages.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">GA4</div>
            <h3>Action tracking</h3>
            <p>Track widget opens, clicks, chat starts and review interactions in your reporting setup.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">Aa</div>
            <h3>Brand-safe styling</h3>
            <p>Keep the widget aligned with your site design through fonts, colours, corners and spacing settings.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">AG</div>
            <h3>Agency workflow</h3>
            <p>Reuse structures across client websites so teams can ship faster and support fewer one-off builds.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">{"{ }"}</div>
            <h3>Developer access</h3>
            <p>Use custom CSS, event hooks and embed settings when your build needs more control.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head reveal">
          <h2>What you can manage.</h2>
          <p>Keep day-to-day widget changes in one place while your website stays stable.</p>
        </div>
        <div className="process-line reveal">
          <div><strong>Source</strong><span>Connect, paste or upload</span></div>
          <div><strong>Design</strong><span>Match the page style</span></div>
          <div><strong>Publish</strong><span>Place the embed once</span></div>
          <div><strong>Measure</strong><span>Track useful actions</span></div>
        </div>
      </section>

      <section className="section">
        <div className="final-cta reveal">
          <div>
            <span className="eyebrow small">Next step</span>
            <h2>Give your team one place to manage website widgets.</h2>
            <p>Create a widget, preview it, publish it and keep improving it from the same dashboard.</p>
          </div>
          <div className="cta-row">
            <Link href="/register" className="primary-cta">Start building →</Link>
            <Link href="/docs" className="secondary-cta">Read the docs</Link>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
