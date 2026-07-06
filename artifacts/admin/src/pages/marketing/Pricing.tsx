import { Link } from "wouter";
import { MarketingLayout } from "@/components/MarketingLayout";
import { useReveal } from "@/hooks/useReveal";

export function Pricing() {
  useReveal();
  return (
    <MarketingLayout address="widgetthingy.com/pricing" active="/pricing">
      <section className="page-hero">
        <div className="eyebrow">Pricing</div>
        <h1>Simple plans for websites, teams and agencies.</h1>
        <p>Start free, then upgrade when you need more widgets, more views, cleaner branding and stronger reporting.</p>
      </section>

      <section className="section">
        <div className="grid cols-3">
          <div className="plan reveal">
            <h3>Starter</h3>
            <p>For one website testing its first widget.</p>
            <div className="price">$0<span>/mo</span></div>
            <ul>
              <li>1 published widget</li>
              <li>Basic styling controls</li>
              <li>1 website</li>
              <li>WidgetThingy badge</li>
              <li>Community support</li>
            </ul>
            <Link href="/register" className="primary-cta">Start free</Link>
          </div>
          <div className="plan featured reveal">
            <span className="tag">Popular</span>
            <h3>Pro</h3>
            <p>For businesses that want full control across key pages.</p>
            <div className="price">$19<span>/mo</span></div>
            <ul>
              <li>Unlimited widgets</li>
              <li>25,000 monthly views</li>
              <li>Remove WidgetThingy badge</li>
              <li>GA4 and Meta events</li>
              <li>Custom CSS controls</li>
              <li>Email support</li>
            </ul>
            <Link href="/register" className="primary-cta">Start trial</Link>
          </div>
          <div className="plan reveal">
            <h3>Agency</h3>
            <p>For teams managing widgets across client sites.</p>
            <div className="price">$59<span>/mo</span></div>
            <ul>
              <li>Unlimited client widgets</li>
              <li>Shared widget templates</li>
              <li>White-label embed options</li>
              <li>Priority support</li>
              <li>Multi-site workflow</li>
              <li>Advanced event controls</li>
            </ul>
            <Link href="/register" className="primary-cta">Talk to sales</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head reveal">
          <h2>What every plan is built around.</h2>
          <p>The goal is simple: useful website widgets at a fair price, without adding a pile of tools to your website stack.</p>
        </div>
        <div className="grid cols-3">
          <div className="marketing-card reveal">
            <div className="icon text-icon">£</div>
            <h3>No per-agent fee</h3>
            <p>Pay for the widget system, not a growing list of seats for every team member who needs to help.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">1</div>
            <h3>Start with one need</h3>
            <p>Launch the widget you need now, then add other widgets when the website requires them.</p>
          </div>
          <div className="marketing-card reveal">
            <div className="icon text-icon">↗</div>
            <h3>Easy to hand over</h3>
            <p>Give clients and internal teams a clear dashboard pattern they can understand.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head reveal">
          <h2>Pricing questions.</h2>
          <p>Answer the questions buyers normally ask before they create an account.</p>
        </div>
        <div className="faq-list reveal">
          <details open>
            <summary>Can I start without a credit card?</summary>
            <p>Yes. The Starter plan lets you test WidgetThingy before you move to a paid plan.</p>
          </details>
          <details>
            <summary>Can agencies manage more than one website?</summary>
            <p>Yes. The Agency plan is made for teams that manage widgets across multiple client websites.</p>
          </details>
          <details>
            <summary>Can I remove WidgetThingy branding?</summary>
            <p>Yes. Badge removal is available on paid plans.</p>
          </details>
          <details>
            <summary>Can I change plans later?</summary>
            <p>Yes. Start with the plan that fits your current website and upgrade when your usage grows.</p>
          </details>
        </div>
      </section>

      <section className="section">
        <div className="final-cta reveal">
          <div>
            <span className="eyebrow small">Next step</span>
            <h2>Choose the plan that matches your next website goal.</h2>
            <p>Start free now and upgrade when your widgets become part of your live conversion path.</p>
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
