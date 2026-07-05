import { Link } from "wouter";
import { MarketingLayout } from "@/components/MarketingLayout";

export function Pricing() {
  return (
    <MarketingLayout address="widgetthingy.com/pricing" active="/pricing">
      <section className="page-hero">
        <div className="eyebrow">Pricing</div>
        <h1>Fair pricing for agencies and growing websites.</h1>
        <p>No per-agent tax. Start free and upgrade when clients need more widgets and traffic.</p>
      </section>
      <section className="section">
        <div className="grid cols-3">
          <div className="plan">
            <h3>Starter</h3>
            <p>For one website.</p>
            <div className="price">
              $0<span>/mo</span>
            </div>
            <ul>
              <li>1 widget</li>
              <li>1,000 views</li>
              <li>WidgetThingy badge</li>
              <li>Basic analytics</li>
            </ul>
            <Link href="/register" className="primary-cta">
              Start free
            </Link>
          </div>
          <div className="plan featured">
            <span className="tag">Popular</span>
            <h3>Pro</h3>
            <p>For growing businesses.</p>
            <div className="price">
              $19<span>/mo</span>
            </div>
            <ul>
              <li>Unlimited widgets</li>
              <li>25,000 views</li>
              <li>Remove branding</li>
              <li>GA4 and Meta events</li>
              <li>Custom CSS</li>
            </ul>
            <Link href="/register" className="primary-cta">
              Start trial
            </Link>
          </div>
          <div className="plan">
            <h3>Agency</h3>
            <p>For multi-site teams.</p>
            <div className="price">
              $59<span>/mo</span>
            </div>
            <ul>
              <li>Unlimited client widgets</li>
              <li>Shared templates</li>
              <li>White-label embed</li>
              <li>Priority support</li>
            </ul>
            <Link href="/customers" className="primary-cta">
              Talk to sales
            </Link>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
