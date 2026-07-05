import { MarketingLayout } from "@/components/MarketingLayout";

export function Customers() {
  return (
    <MarketingLayout address="widgetthingy.com/customers" active="/customers">
      <section className="page-hero">
        <div className="eyebrow">Customers</div>
        <h1>Made for teams that ship websites often.</h1>
        <p>
          Agencies, ecommerce brands, malls, property groups and local service businesses can manage
          all widget needs from one place.
        </p>
      </section>
      <section className="section">
        <div className="grid cols-3">
          <div className="marketing-card">
            <h3>Agencies</h3>
            <p>Use one reusable system across client websites.</p>
          </div>
          <div className="marketing-card">
            <h3>Ecommerce</h3>
            <p>Drive WhatsApp enquiries, reviews and social proof on key pages.</p>
          </div>
          <div className="marketing-card">
            <h3>Local business</h3>
            <p>Make it easier for customers to chat, trust and act.</p>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="section-head">
          <h2>Example client workflow</h2>
          <p>
            Create a WhatsApp chat bubble, add a Google Reviews carousel, then publish an Instagram
            feed in the footer. All from the same dashboard pattern.
          </p>
        </div>
      </section>
    </MarketingLayout>
  );
}
