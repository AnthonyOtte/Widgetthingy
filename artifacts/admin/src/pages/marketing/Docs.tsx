import { MarketingLayout } from "@/components/MarketingLayout";

export function Docs() {
  return (
    <MarketingLayout address="widgetthingy.com/docs" active="/docs">
      <section className="page-hero">
        <div className="eyebrow">Docs</div>
        <h1>Clear setup guides for every widget.</h1>
        <p>
          Give developers and clients simple instructions for install, styling, events and
          troubleshooting.
        </p>
      </section>
      <section className="section">
        <div className="grid cols-3">
          <div className="marketing-card">
            <h3>Quick start</h3>
            <p>Create a widget, publish it and copy the embed code.</p>
            <pre>
              <code>{'<script src="https://widgetthingy.com/api/widget.js" data-widget-id="demo"></script>'}</code>
            </pre>
          </div>
          <div className="marketing-card">
            <h3>Editor structure</h3>
            <p>Sources, Layout, Content, Style and Settings stay consistent across plugins.</p>
          </div>
          <div className="marketing-card">
            <h3>Events</h3>
            <p>Track opens, clicks, chat starts, reviews shown and feed engagement.</p>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
