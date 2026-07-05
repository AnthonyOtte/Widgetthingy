import { MarketingLayout } from "@/components/MarketingLayout";
import wordpressIcon from "@assets/icons/wordpress.webp";
import shopifyIcon from "@assets/icons/shopify.webp";
import gtmIcon from "@assets/icons/gtm.webp";
import analyticsIcon from "@assets/icons/analytics.webp";
import metaIcon from "@assets/icons/meta.webp";
import apiIcon from "@assets/icons/api.webp";
import otpIcon from "@assets/icons/otp.webp";
import receiptIcon from "@assets/icons/receipt.webp";
import alertIcon from "@assets/icons/alert.webp";

export function Integrations() {
  return (
    <MarketingLayout address="widgetthingy.com/integrations" active="/integrations">
      <section className="page-hero">
        <div className="eyebrow">Integrations</div>
        <h1>Works with the tools your clients already use.</h1>
        <p>
          Install the same embed across WordPress, Shopify, Webflow, Wix, Squarespace, Framer,
          custom HTML and Replit builds.
        </p>
      </section>
      <section className="section">
        <div className="grid cols-3">
          <div className="marketing-card">
            <div className="icon"><img src={wordpressIcon} alt="WordPress" /></div>
            <h3>WordPress</h3>
            <p>Paste the script into the theme, header manager or tag manager.</p>
          </div>
          <div className="marketing-card">
            <div className="icon"><img src={shopifyIcon} alt="Shopify" /></div>
            <h3>Shopify</h3>
            <p>Add widgets to product pages, cart pages and support areas.</p>
          </div>
          <div className="marketing-card">
            <div className="icon"><img src={gtmIcon} alt="Google Tag Manager" /></div>
            <h3>Google Tag Manager</h3>
            <p>Publish widgets across multiple websites without dev access.</p>
          </div>
          <div className="marketing-card">
            <div className="icon"><img src={analyticsIcon} alt="Analytics" /></div>
            <h3>Analytics</h3>
            <p>Send clicks, opens and conversion events to GA4.</p>
          </div>
          <div className="marketing-card">
            <div className="icon"><img src={metaIcon} alt="Meta" /></div>
            <h3>Meta Pixel</h3>
            <p>Track chat opens and feed engagement as campaign actions.</p>
          </div>
          <div className="marketing-card">
            <div className="icon"><img src={apiIcon} alt="API" /></div>
            <h3>API</h3>
            <p>Use widget settings in your own app or client portal.</p>
          </div>
          <div className="marketing-card">
            <div className="icon"><img src={otpIcon} alt="OTP" /></div>
            <h3>OTP Verification</h3>
            <p>Gate widget access with one-time passcode authentication flows.</p>
          </div>
          <div className="marketing-card">
            <div className="icon"><img src={receiptIcon} alt="Billing" /></div>
            <h3>Billing</h3>
            <p>Automated receipts, usage reports and invoice delivery.</p>
          </div>
          <div className="marketing-card">
            <div className="icon"><img src={alertIcon} alt="Webhooks" /></div>
            <h3>Webhooks</h3>
            <p>Push real-time widget events to Slack, Zapier or your own endpoint.</p>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
