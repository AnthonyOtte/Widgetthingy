import { Link } from "wouter";
import { MarketingLayout } from "@/components/MarketingLayout";
import { VisualPanel } from "@/components/VisualPanel";
import { useReveal } from "@/hooks/useReveal";

export function Integrations() {
  useReveal();
  return (
    <MarketingLayout address="widgetthingy.com/integrations" active="/integrations">
      <section className="page-hero">
        <div className="eyebrow">Integrations</div>
        <h1>Website widgets that fit into the tools you already use.</h1>
        <p>Install WidgetThingy on common website platforms, static sites and custom builds. Keep the website clean while your team manages widget changes from one dashboard.</p>
      </section>

      <section className="section">
        <div className="grid cols-4">
          <div className="marketing-card reveal">
            <div className="icon text-icon">WP</div>
            <h3>WordPress</h3>
            <p>Add widgets through a theme, header manager, block area or Google Tag Manager.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">S</div>
            <h3>Shopify</h3>
            <p>Place widgets on product pages, collection pages, cart pages and support areas.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">W</div>
            <h3>Webflow</h3>
            <p>Use the embed component or site-wide custom code for clean widget placement.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">WX</div>
            <h3>Wix</h3>
            <p>Add the embed code through custom code settings or page-level HTML areas.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">SQ</div>
            <h3>Squarespace</h3>
            <p>Use code injection or embed blocks to add chat, reviews, feeds and files.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">FR</div>
            <h3>Framer</h3>
            <p>Place widgets inside custom code areas while keeping the page design clean.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">RP</div>
            <h3>Replit</h3>
            <p>Drop the static embed into your Replit app, landing page or marketing site.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">HTML</div>
            <h3>Custom HTML</h3>
            <p>Use a standard script embed on static sites, Laravel apps, React builds and CMS templates.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">GTM</div>
            <h3>Google Tag Manager</h3>
            <p>Deploy widgets across sites where marketing teams manage tags centrally.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">GA4</div>
            <h3>Google Analytics 4</h3>
            <p>Send chat starts, clicks, widget opens and other actions into reporting.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">Meta</div>
            <h3>Meta Pixel</h3>
            <p>Track widget actions that matter to campaign and retargeting work.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">API</div>
            <h3>Webhooks and API</h3>
            <p>Push selected widget events to internal tools, Slack, Zapier or your own endpoint.</p>
          </div>
        </div>
      </section>

      <section className="section split-section">
        <VisualPanel
          title="Install flow"
          sidebarItems={["Create", "Preview", "Embed", "Track"]}
          chipLabel="Copy, paste and publish"
        />
        <div className="section-copy reveal">
          <span className="eyebrow small">Simple install path</span>
          <h2>Use one embed method across most websites.</h2>
          <p>WidgetThingy gives each widget a clean embed snippet. Paste it directly into the page, add it through a tag manager or give it to your developer for theme-level placement.</p>
          <ul className="check-list">
            <li>Use page-level embeds for landing pages and campaign pages</li>
            <li>Use site-wide embeds for chat bubbles and support tools</li>
            <li>Use GTM when marketers need control without code deploys</li>
            <li>Use event tracking for reporting across paid and organic channels</li>
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="section-head reveal">
          <h2>Keep your website stack lighter.</h2>
          <p>Replace scattered one-purpose plugins with a widget system that is easier to manage, easier to brief and easier to support.</p>
        </div>
        <div className="grid cols-3">
          <div className="marketing-card reveal">
            <div className="icon text-icon">⌁</div>
            <h3>Fewer tools to maintain</h3>
            <p>Keep widget content, style and tracking in one place instead of chasing settings across separate plugins.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">↔</div>
            <h3>Cleaner handovers</h3>
            <p>Give teams a consistent way to update widgets after the site goes live.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">▣</div>
            <h3>Better reporting</h3>
            <p>Connect widget actions to GA4, Meta and internal reports so your site activity is easier to read.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="final-cta reveal">
          <div>
            <span className="eyebrow small">Next step</span>
            <h2>Install once. Manage your widgets from one place.</h2>
            <p>Create your first widget and choose the install route that suits your website.</p>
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
