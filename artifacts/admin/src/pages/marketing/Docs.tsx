import { Link } from "wouter";
import { MarketingLayout } from "@/components/MarketingLayout";
import { VisualPanel } from "@/components/VisualPanel";
import { useReveal } from "@/hooks/useReveal";

export function Docs() {
  useReveal();
  return (
    <MarketingLayout address="widgetthingy.com/docs" active="/docs">
      <section className="page-hero">
        <div className="eyebrow">Docs</div>
        <h1>Clear setup guides for every WidgetThingy widget.</h1>
        <p>Use these guides to install widgets, connect sources, customise layouts, track actions and troubleshoot common setup issues.</p>
      </section>

      <section className="section">
        <div className="grid cols-3">
          <div className="marketing-card reveal">
            <h3>Quick start</h3>
            <p>Create a widget, choose a source, preview the design and copy the embed code into your website.</p>
            <pre><code>{'<script src="https://widgetthingy.com/api/widget.js"\n  data-widget-id="YOUR_WIDGET_ID" async></script>'}</code></pre>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">ED</div>
            <h3>Editor structure</h3>
            <p>Every widget follows the same structure: sources, layout, content, style, behaviour and tracking.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">IN</div>
            <h3>Install guides</h3>
            <p>Use platform guides for WordPress, Shopify, Webflow, Wix, Squarespace, Framer, GTM and custom HTML.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">GA4</div>
            <h3>Analytics events</h3>
            <p>Track opens, clicks, chat starts, review interactions and download actions where useful.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">Aa</div>
            <h3>Styling help</h3>
            <p>Control colours, spacing, corners, shadows, buttons, labels and empty states so each widget matches your site.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">?</div>
            <h3>Troubleshooting</h3>
            <p>Check embed placement, script loading, blocked sources, display rules and tracking events.</p>
          </div>
        </div>
      </section>

      <section className="section split-section">
        <div className="section-copy reveal">
          <span className="eyebrow small">For marketers and developers</span>
          <h2>Docs that help your team move without guesswork.</h2>
          <p>The docs are written for practical website work. A marketer can follow the quick steps. A developer can use the code notes when the build needs custom placement or event handling.</p>
          <ul className="check-list">
            <li>Step-by-step widget publishing</li>
            <li>Platform-specific install paths</li>
            <li>Accessibility and copy checks</li>
            <li>Tracking event examples</li>
            <li>Custom CSS guidance</li>
          </ul>
        </div>
        <VisualPanel
          title="Docs library"
          sidebarItems={["Quick start", "WordPress", "GTM", "Events", "CSS"]}
          chipLabel="Guides and examples"
        />
      </section>

      <section className="section">
        <div className="section-head reveal">
          <h2>Common setup questions.</h2>
          <p>Use these answers on the live site to reduce support requests and help visitors start faster.</p>
        </div>
        <div className="faq-list reveal">
          <details open>
            <summary>Do I need a developer to install WidgetThingy?</summary>
            <p>You can install most widgets with a simple embed. A developer can help when you want theme-level placement, custom CSS or advanced tracking.</p>
          </details>
          <details>
            <summary>Can I add more than one widget to a website?</summary>
            <p>Yes. You can run chat, review, feed and embed widgets on the same site, then manage them from the same dashboard.</p>
          </details>
          <details>
            <summary>Can I track widget actions?</summary>
            <p>Yes. You can send key actions such as opens, clicks, chat starts and downloads into your analytics setup.</p>
          </details>
        </div>
      </section>

      <section className="section">
        <div className="final-cta reveal">
          <div>
            <span className="eyebrow small">Next step</span>
            <h2>Build your first widget with the docs open.</h2>
            <p>Start with the quick start guide, then move to the platform guide that matches your website.</p>
          </div>
          <div className="cta-row">
            <Link href="/register" className="primary-cta">Create a widget →</Link>
            <Link href="/docs" className="secondary-cta">Read the docs</Link>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
