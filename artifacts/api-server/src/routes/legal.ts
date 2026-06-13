import { Router } from "express";

const router = Router();

// ---------------------------------------------------------------------------
// Business details — EDIT THESE.
// These placeholders appear throughout the legal pages. Replace them with your
// real legal entity name, contact email, and governing jurisdiction before
// relying on these documents (and before submitting the Privacy Policy URL to
// Meta App Review).
// ---------------------------------------------------------------------------
const COMPANY_NAME = process.env.LEGAL_COMPANY_NAME ?? "FGX Studios (Pty) Ltd";
const SERVICE_NAME = process.env.LEGAL_SERVICE_NAME ?? "Instagram Feed Widget";
const CONTACT_EMAIL = process.env.LEGAL_CONTACT_EMAIL ?? "anthony@fgx.co.za";
const GOVERNING_LAW = process.env.LEGAL_GOVERNING_LAW ?? "South Africa";
const LAST_UPDATED = "13 June 2026";

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function page(title: string, bodyHtml: string): string {
  const safeTitle = escapeHtml(title);
  const safeService = escapeHtml(SERVICE_NAME);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="index, follow" />
<title>${safeTitle} · ${safeService}</title>
<style>
  :root {
    --bg: #ffffff;
    --fg: #1a1a1a;
    --muted: #5b5b5b;
    --border: #e6e6e6;
    --accent: #d6336c;
    --accent-soft: #fce7ef;
    --max: 760px;
  }
  * { box-sizing: border-box; }
  html { -webkit-text-size-adjust: 100%; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--fg);
    font: 16px/1.7 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  }
  header.doc {
    border-bottom: 1px solid var(--border);
    background: linear-gradient(180deg, var(--accent-soft), #ffffff);
  }
  .wrap { max-width: var(--max); margin: 0 auto; padding: 0 24px; }
  header.doc .wrap { padding-top: 48px; padding-bottom: 40px; }
  .eyebrow {
    display: inline-block;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--accent);
    margin: 0 0 8px;
  }
  h1 { font-size: 34px; line-height: 1.15; margin: 0 0 8px; letter-spacing: -0.02em; }
  .updated { color: var(--muted); font-size: 14px; margin: 0; }
  main { padding: 40px 0 80px; }
  main .wrap { }
  h2 { font-size: 21px; margin: 40px 0 12px; letter-spacing: -0.01em; }
  h2:first-child { margin-top: 0; }
  h3 { font-size: 17px; margin: 24px 0 8px; }
  p, li { color: var(--fg); }
  p { margin: 0 0 14px; }
  ul, ol { margin: 0 0 14px; padding-left: 22px; }
  li { margin: 0 0 8px; }
  a { color: var(--accent); }
  .lead { font-size: 17px; color: var(--muted); }
  .note {
    background: #f7f7f8;
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 14px 16px;
    font-size: 14.5px;
    color: var(--muted);
    margin: 0 0 20px;
  }
  .toc { font-size: 14.5px; }
  .toc a { text-decoration: none; }
  .toc a:hover { text-decoration: underline; }
  footer.doc {
    border-top: 1px solid var(--border);
    padding: 28px 0;
    color: var(--muted);
    font-size: 14px;
  }
  footer.doc a { color: var(--muted); }
  .pill-links { display: flex; gap: 16px; flex-wrap: wrap; margin-top: 8px; }
</style>
</head>
<body>
<header class="doc">
  <div class="wrap">
    <span class="eyebrow">${safeService}</span>
    <h1>${safeTitle}</h1>
    <p class="updated">Last updated: ${escapeHtml(LAST_UPDATED)}</p>
  </div>
</header>
<main>
  <div class="wrap">
    ${bodyHtml}
  </div>
</main>
<footer class="doc">
  <div class="wrap">
    <div>&copy; ${new Date().getFullYear()} ${escapeHtml(COMPANY_NAME)}. All rights reserved.</div>
    <div class="pill-links">
      <a href="/api/privacy">Privacy Policy</a>
      <a href="/api/terms">Terms &amp; Conditions</a>
      <a href="/api/datadeletion">Data Deletion</a>
    </div>
  </div>
</footer>
</body>
</html>`;
}

const C = escapeHtml(COMPANY_NAME);
const S = escapeHtml(SERVICE_NAME);
const EMAIL = escapeHtml(CONTACT_EMAIL);
const LAW = escapeHtml(GOVERNING_LAW);

// ---------------------------------------------------------------------------
// Privacy Policy
// ---------------------------------------------------------------------------
const privacyBody = `
<p class="lead">This Privacy Policy explains how ${C} ("we", "us", or "our") collects, uses, stores, and protects information when you use ${S} (the "Service") — a tool that lets you connect an Instagram account and embed Instagram content on your own website.</p>

<div class="note">By using the Service you agree to the collection and use of information in accordance with this policy. If you do not agree, please do not use the Service.</div>

<nav class="toc">
  <strong>Contents</strong>
  <ul>
    <li><a href="#info-we-collect">1. Information We Collect</a></li>
    <li><a href="#instagram-data">2. Instagram &amp; Meta Platform Data</a></li>
    <li><a href="#how-we-use">3. How We Use Information</a></li>
    <li><a href="#legal-bases">4. Legal Bases for Processing</a></li>
    <li><a href="#sharing">5. How We Share Information</a></li>
    <li><a href="#retention">6. Data Retention</a></li>
    <li><a href="#deletion">7. Data Deletion &amp; Revoking Access</a></li>
    <li><a href="#rights">8. Your Privacy Rights</a></li>
    <li><a href="#cookies">9. Cookies &amp; Local Storage</a></li>
    <li><a href="#security">10. Security</a></li>
    <li><a href="#children">11. Children's Privacy</a></li>
    <li><a href="#international">12. International Transfers</a></li>
    <li><a href="#changes">13. Changes to This Policy</a></li>
    <li><a href="#contact">14. Contact Us</a></li>
  </ul>
</nav>

<h2 id="info-we-collect">1. Information We Collect</h2>
<p>We collect the following categories of information:</p>
<h3>Information you provide</h3>
<ul>
  <li><strong>Account &amp; widget configuration:</strong> widget names, layout settings, the hashtags and accounts you choose as content sources, and similar settings you enter in the dashboard.</li>
  <li><strong>Communications:</strong> information you send us when you contact us for support.</li>
</ul>
<h3>Information collected automatically</h3>
<ul>
  <li><strong>Technical data:</strong> IP address, browser type, device information, and timestamps captured in standard server logs when your widget or dashboard makes requests.</li>
  <li><strong>Usage data:</strong> which widgets are loaded and how often content is refreshed, used to operate and improve the Service.</li>
</ul>

<h2 id="instagram-data">2. Instagram &amp; Meta Platform Data</h2>
<p>When you connect an Instagram account through Meta's authorization flow, you grant the Service access to certain data via the Instagram and Meta Platform APIs. Depending on the permissions you approve, this may include:</p>
<ul>
  <li>Your Instagram account ID, username, and account type.</li>
  <li>An OAuth access token issued by Meta that allows the Service to retrieve content on your behalf.</li>
  <li>Media you have published (images, videos, captions, permalinks, timestamps) and aggregate engagement counts such as likes and comments.</li>
  <li>For hashtag-based widgets, publicly available recent media associated with the hashtags you configure, as returned by Meta's APIs.</li>
</ul>
<p>We only request the minimum permissions necessary to display the Instagram content you choose to embed. We do <strong>not</strong> request access to direct messages content, your password, or unrelated personal information. Our use of information received from Meta APIs adheres to the <a href="https://developers.facebook.com/terms/" target="_blank" rel="noopener">Meta Platform Terms</a> and <a href="https://developers.facebook.com/devpolicy/" target="_blank" rel="noopener">Developer Policies</a>, including applicable limited use requirements.</p>

<h2 id="how-we-use">3. How We Use Information</h2>
<p>We use the information we collect to:</p>
<ul>
  <li>Authenticate your Instagram account and maintain your connection to the Service.</li>
  <li>Fetch, cache, and display the Instagram content you configure in your embedded widgets.</li>
  <li>Operate, maintain, secure, debug, and improve the Service.</li>
  <li>Respond to your support requests and communicate important changes.</li>
  <li>Comply with legal obligations and enforce our Terms &amp; Conditions.</li>
</ul>
<p>We do not sell your personal information, and we do not use Instagram data for advertising or to build user profiles unrelated to the Service.</p>

<h2 id="legal-bases">4. Legal Bases for Processing</h2>
<p>Where the EU/UK General Data Protection Regulation (GDPR) applies, we process personal data on the following bases: <strong>performance of a contract</strong> (to provide the Service you request), <strong>legitimate interests</strong> (to secure and improve the Service), <strong>consent</strong> (which you give when connecting an Instagram account, and which you may withdraw at any time), and <strong>legal obligation</strong>.</p>

<h2 id="sharing">5. How We Share Information</h2>
<p>We share information only as needed to run the Service:</p>
<ul>
  <li><strong>Service providers:</strong> hosting, database, and infrastructure providers that process data on our behalf under appropriate confidentiality and data-protection terms.</li>
  <li><strong>Meta Platforms:</strong> we exchange data with Meta/Instagram APIs to authenticate and retrieve the content you request.</li>
  <li><strong>Legal &amp; safety:</strong> where required by law, regulation, legal process, or to protect the rights, property, or safety of ${C}, our users, or the public.</li>
  <li><strong>Business transfers:</strong> in connection with a merger, acquisition, or sale of assets, subject to this policy.</li>
</ul>
<p>Instagram content displayed by a widget is, by design, shown publicly on the website where you embed it.</p>

<h2 id="retention">6. Data Retention</h2>
<p>We retain access tokens and cached Instagram content only for as long as your account connection is active and as needed to provide the Service. Cached posts are periodically refreshed and overwritten. Server logs are retained for a limited period for security and diagnostic purposes. When you disconnect an account or delete a widget, we delete or de-identify the associated data within a commercially reasonable period, except where retention is required by law.</p>

<h2 id="deletion">7. Data Deletion &amp; Revoking Access</h2>
<p>You are in control of your data and can remove it at any time:</p>
<ul>
  <li><strong>Disconnect within the Service:</strong> remove the connected account or delete the widget in your dashboard to delete the stored access token and cached content for that widget.</li>
  <li><strong>Revoke at the source:</strong> you may revoke the Service's access from your Instagram or Facebook settings, under <em>Settings &rarr; Apps and Websites</em>. Revoking access immediately stops further data retrieval.</li>
  <li><strong>Request deletion:</strong> email us at <a href="mailto:${EMAIL}">${EMAIL}</a> with the subject line "Data Deletion Request" and we will delete the personal data we hold about you, subject to legal retention requirements.</li>
</ul>

<h2 id="rights">8. Your Privacy Rights</h2>
<p>Depending on where you live, you may have the right to access, correct, delete, or port your personal data; to object to or restrict certain processing; and to withdraw consent. If you are in the European Economic Area or the UK, you may lodge a complaint with your local data-protection authority. If you are a California resident, you have rights under the CCPA/CPRA, including the right to know, delete, and opt out of "sales" (we do not sell personal information). To exercise any right, contact us at <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>

<h2 id="cookies">9. Cookies &amp; Local Storage</h2>
<p>The Service uses cookies or similar local-storage technologies only as necessary to operate the dashboard (for example, to keep you signed in and to maintain session state). The embeddable widget does not set advertising or tracking cookies. You can control cookies through your browser settings, though disabling them may affect dashboard functionality.</p>

<h2 id="security">10. Security</h2>
<p>We use reasonable technical and organizational measures to protect your information, including encrypted transport (HTTPS) and restricted access to stored credentials. However, no method of transmission or storage is completely secure, and we cannot guarantee absolute security.</p>

<h2 id="children">11. Children's Privacy</h2>
<p>The Service is not directed to children under 13 (or the minimum age required in your jurisdiction), and we do not knowingly collect personal information from them. If you believe a child has provided us with personal data, please contact us so we can delete it.</p>

<h2 id="international">12. International Transfers</h2>
<p>Your information may be processed and stored in countries other than your own. Where we transfer personal data internationally, we take steps to ensure an adequate level of protection consistent with applicable law.</p>

<h2 id="changes">13. Changes to This Policy</h2>
<p>We may update this Privacy Policy from time to time. When we do, we will revise the "Last updated" date above and, where appropriate, provide additional notice. Your continued use of the Service after changes take effect constitutes acceptance of the updated policy.</p>

<h2 id="contact">14. Contact Us</h2>
<p>If you have questions or requests regarding this Privacy Policy or your data, contact:</p>
<p>${C}<br/>Email: <a href="mailto:${EMAIL}">${EMAIL}</a></p>
`;

// ---------------------------------------------------------------------------
// Terms & Conditions
// ---------------------------------------------------------------------------
const termsBody = `
<p class="lead">These Terms &amp; Conditions ("Terms") govern your access to and use of ${S} (the "Service") provided by ${C} ("we", "us", or "our"). Please read them carefully.</p>

<div class="note">By accessing or using the Service, you agree to be bound by these Terms and by our <a href="/api/privacy">Privacy Policy</a>. If you do not agree, do not use the Service.</div>

<nav class="toc">
  <strong>Contents</strong>
  <ul>
    <li><a href="#acceptance">1. Acceptance of Terms</a></li>
    <li><a href="#service">2. Description of the Service</a></li>
    <li><a href="#eligibility">3. Eligibility &amp; Accounts</a></li>
    <li><a href="#instagram-terms">4. Instagram &amp; Meta Requirements</a></li>
    <li><a href="#acceptable-use">5. Acceptable Use</a></li>
    <li><a href="#user-content">6. Content &amp; Intellectual Property</a></li>
    <li><a href="#third-party">7. Third-Party Services</a></li>
    <li><a href="#availability">8. Availability &amp; Changes</a></li>
    <li><a href="#disclaimer">9. Disclaimer of Warranties</a></li>
    <li><a href="#liability">10. Limitation of Liability</a></li>
    <li><a href="#indemnification">11. Indemnification</a></li>
    <li><a href="#termination">12. Termination</a></li>
    <li><a href="#governing-law">13. Governing Law</a></li>
    <li><a href="#changes">14. Changes to These Terms</a></li>
    <li><a href="#contact">15. Contact Us</a></li>
  </ul>
</nav>

<h2 id="acceptance">1. Acceptance of Terms</h2>
<p>These Terms form a binding agreement between you and ${C}. If you use the Service on behalf of an organization, you represent that you have authority to bind that organization to these Terms.</p>

<h2 id="service">2. Description of the Service</h2>
<p>The Service allows you to connect an Instagram account, configure content sources such as your own posts or hashtags, and embed the resulting feed on websites you control. Features may be added, changed, or removed over time.</p>

<h2 id="eligibility">3. Eligibility &amp; Accounts</h2>
<p>You must be at least 18 years old, or the age of majority in your jurisdiction, to use the Service. You are responsible for the accuracy of information you provide, for maintaining the security of any credentials, and for all activity that occurs under your account or widgets.</p>

<h2 id="instagram-terms">4. Instagram &amp; Meta Requirements</h2>
<p>The Service relies on the Instagram and Meta Platform APIs. By connecting an account, you agree to comply with the <a href="https://help.instagram.com/581066165581870" target="_blank" rel="noopener">Instagram Terms of Use</a>, the <a href="https://www.facebook.com/legal/terms" target="_blank" rel="noopener">Meta Terms of Service</a>, and the <a href="https://developers.facebook.com/terms/" target="_blank" rel="noopener">Meta Platform Terms</a>. You confirm that you own or are authorized to connect the Instagram account you link, and to display the content surfaced through your widgets. We may suspend access if Meta restricts, changes, or revokes API access, or if your use violates Meta's policies.</p>

<h2 id="acceptable-use">5. Acceptable Use</h2>
<p>You agree not to:</p>
<ul>
  <li>Use the Service for any unlawful, infringing, deceptive, or harmful purpose.</li>
  <li>Display content that is illegal, defamatory, obscene, hateful, or that infringes the rights of others.</li>
  <li>Attempt to gain unauthorized access to the Service, other users' data, or related systems.</li>
  <li>Interfere with or disrupt the integrity or performance of the Service, including by scraping, overloading, or circumventing rate limits.</li>
  <li>Reverse engineer, resell, or sublicense the Service except as expressly permitted.</li>
  <li>Use the Service in any way that violates Meta's or Instagram's terms or policies.</li>
</ul>

<h2 id="user-content">6. Content &amp; Intellectual Property</h2>
<p>Instagram content displayed through the Service remains the property of its respective owners and is subject to Instagram's and the content owners' rights. You are responsible for ensuring you have the necessary rights to display any content through your widgets. The Service itself — including its software, design, and branding — is owned by ${C} and protected by intellectual-property laws. We grant you a limited, non-exclusive, non-transferable, revocable license to use the Service in accordance with these Terms.</p>

<h2 id="third-party">7. Third-Party Services</h2>
<p>The Service integrates with third-party platforms, including Meta and Instagram. We are not responsible for the availability, accuracy, content, or practices of third-party services, and your use of them is governed by their own terms and policies.</p>

<h2 id="availability">8. Availability &amp; Changes</h2>
<p>We strive to keep the Service available but do not guarantee uninterrupted or error-free operation. We may modify, suspend, or discontinue any part of the Service at any time, with or without notice. Content displayed by widgets depends on third-party APIs and may be delayed, incomplete, or unavailable.</p>

<h2 id="disclaimer">9. Disclaimer of Warranties</h2>
<p>THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, WHETHER EXPRESS, IMPLIED, OR STATUTORY, INCLUDING IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, TITLE, AND NON-INFRINGEMENT. WE DO NOT WARRANT THAT THE SERVICE WILL BE UNINTERRUPTED, SECURE, OR ERROR-FREE, OR THAT CONTENT RETRIEVED WILL BE ACCURATE OR COMPLETE.</p>

<h2 id="liability">10. Limitation of Liability</h2>
<p>TO THE MAXIMUM EXTENT PERMITTED BY LAW, ${C.toUpperCase()} AND ITS AFFILIATES WILL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS, REVENUE, DATA, OR GOODWILL, ARISING OUT OF OR RELATED TO YOUR USE OF THE SERVICE. OUR TOTAL LIABILITY FOR ANY CLAIM RELATING TO THE SERVICE WILL NOT EXCEED THE GREATER OF THE AMOUNT YOU PAID US IN THE TWELVE MONTHS PRECEDING THE CLAIM OR ONE HUNDRED (100) UNITS OF THE APPLICABLE CURRENCY.</p>

<h2 id="indemnification">11. Indemnification</h2>
<p>You agree to indemnify and hold harmless ${C} and its affiliates, officers, and employees from any claims, liabilities, damages, losses, and expenses (including reasonable legal fees) arising from your use of the Service, your content, or your violation of these Terms or any third-party rights.</p>

<h2 id="termination">12. Termination</h2>
<p>You may stop using the Service at any time and disconnect your account as described in our Privacy Policy. We may suspend or terminate your access if you violate these Terms, if required to do so by Meta or by law, or to protect the Service. Upon termination, the rights granted to you under these Terms will cease, and provisions that by their nature should survive (such as intellectual property, disclaimers, and limitation of liability) will remain in effect.</p>

<h2 id="governing-law">13. Governing Law</h2>
<p>These Terms are governed by and construed in accordance with the laws of ${LAW}, without regard to its conflict-of-law principles. You agree to the exclusive jurisdiction of the courts located in ${LAW} for any disputes arising out of or relating to these Terms or the Service, except where prohibited by applicable law.</p>

<h2 id="changes">14. Changes to These Terms</h2>
<p>We may update these Terms from time to time. When we do, we will revise the "Last updated" date above. Material changes will be communicated where appropriate. Your continued use of the Service after changes take effect constitutes acceptance of the revised Terms.</p>

<h2 id="contact">15. Contact Us</h2>
<p>If you have questions about these Terms, contact:</p>
<p>${C}<br/>Email: <a href="mailto:${EMAIL}">${EMAIL}</a></p>
`;

// ---------------------------------------------------------------------------
// Data Deletion Instructions (required for Meta App Review)
// ---------------------------------------------------------------------------
const dataDeletionBody = `
<p class="lead">${C} ("we", "us", or "our") respects your right to control your data. This page explains how to delete the data associated with your use of ${S} (the "Service") and the Instagram account you connected through it.</p>

<div class="note">If you connected an Instagram account to ${S} and want your data removed, follow any of the methods below. All methods result in deletion of the access token and cached Instagram content we hold for you.</div>

<h2 id="what-we-store">What data we hold</h2>
<p>When you connect an Instagram account, we store:</p>
<ul>
  <li>The OAuth access token Meta issues so we can retrieve content on your behalf.</li>
  <li>Your Instagram account ID, username, and account type.</li>
  <li>A cached copy of the media (images, videos, captions, permalinks, timestamps, and aggregate like/comment counts) shown by your widgets.</li>
  <li>The widget configuration you created (names, layout settings, and the accounts/hashtags chosen as sources).</li>
</ul>
<p>For more detail, see our <a href="/api/privacy">Privacy Policy</a>.</p>

<h2 id="how-to-delete">How to delete your data</h2>

<h3>Method 1 — Delete it yourself in the dashboard</h3>
<ol>
  <li>Sign in to your ${S} dashboard.</li>
  <li>Open the widget connected to your Instagram account.</li>
  <li>Disconnect the Instagram account, or delete the widget entirely.</li>
</ol>
<p>Disconnecting removes the stored access token and the cached Instagram content for that widget. Deleting the widget removes its configuration as well. This takes effect immediately.</p>

<h3>Method 2 — Revoke access from Instagram / Facebook</h3>
<ol>
  <li>Open Instagram or Facebook settings.</li>
  <li>Go to <strong>Settings &amp; privacy &rarr; Apps and websites</strong> (on Facebook) or <strong>Settings &rarr; Website permissions &rarr; Apps and websites</strong> (on Instagram).</li>
  <li>Find <strong>${S}</strong> in the list and select <strong>Remove</strong>.</li>
</ol>
<p>Revoking access immediately invalidates our access token so we can no longer retrieve any data from your account. Any data already cached will be deleted on our next cleanup cycle, or sooner on request (see Method 3).</p>

<h3>Method 3 — Send us a deletion request</h3>
<p>Email us and we will delete the personal data we hold about you:</p>
<ul>
  <li><strong>Email:</strong> <a href="mailto:${EMAIL}?subject=Data%20Deletion%20Request">${EMAIL}</a></li>
  <li><strong>Subject line:</strong> <em>Data Deletion Request</em></li>
  <li><strong>Please include:</strong> the Instagram username (or account ID) you connected, so we can locate and verify your data.</li>
</ul>

<h2 id="timeline">Confirmation &amp; timeline</h2>
<p>We process deletion requests promptly. Requests made by email are completed within <strong>30 days</strong>, and we will confirm by reply once your data has been deleted. Data you remove yourself through the dashboard or by revoking access is deleted immediately or during our next scheduled cleanup. We may retain a limited amount of information where required by law, after which it is securely deleted.</p>

<h2 id="contact">Contact</h2>
<p>For any questions about deleting your data, contact:</p>
<p>${C}<br/>Email: <a href="mailto:${EMAIL}">${EMAIL}</a></p>
`;

router.get("/privacy", (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(page("Privacy Policy", privacyBody));
});

router.get("/terms", (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(page("Terms & Conditions", termsBody));
});

router.get("/datadeletion", (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(page("Data Deletion Instructions", dataDeletionBody));
});

export default router;
