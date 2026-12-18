// Dhoondo's own pages: Privacy Policy, Terms of Use, Returns and Contact (#privacy, #terms, #returns, #contact).
// The business details come from DHOONDO_BUSINESS in js/config.js. Anything still empty there shows as a
// highlighted "to be added" note, so nothing is made up.
"use strict";

(() => {
  const B = window.DHOONDO_BUSINESS || {};
  const UPDATED = "17 December 2026";
  const todo = what => `<mark class="todo">[${what} to be added]</mark>`;
  const name = B.name ? esc(B.name) : "Dhoondo";
  const email = B.email ? `<a href="mailto:${esc(B.email)}">${esc(B.email)}</a>` : todo("email");
  const wa = B.whatsapp ? `<a href="https://wa.me/${B.whatsapp.replace(/\D/g, "")}" target="_blank" rel="noopener">${esc(B.whatsapp)}</a>` : "";
  const city = B.city ? esc(B.city) : todo("city");
  const reach = `email ${email}${wa ? ` or WhatsApp ${wa}` : ""}`;
  const page = (title, body) => `<article class="legal"><h1>${title}</h1><p class="muted">Last updated ${UPDATED}</p>${body}
    <nav class="legal-nav"><a href="#privacy">Privacy</a><a href="#terms">Terms</a><a href="#returns">Returns</a><a href="#contact">Contact</a></nav></article>`;

  views.privacy = () => page("Privacy Policy", `
    <p>Dhoondo is a shopping search app for Pakistani brands, run by <b>${name}</b>${B.city ? ` in ${city}` : ""}. This page explains what information Dhoondo uses and why. If you have a question, ${reach}.</p>
    <h2>What stays on your phone or computer</h2>
    <p>Your profile (name, email, mobile, city and address, if you type them), wishlist, cart, followed brands, the products you look at, your searches, your own product photos and your sound settings are saved <b>only in your browser on this device</b>. Dhoondo uses them to show your picks and Dhoondu's suggestions. We don't receive them.</p>
    <p>To delete them, go to Profile and tap “Delete this profile”, or clear this site's data in your browser settings.</p>
    <h2>What we receive</h2>
    <ul>
      <li><b>Order requests.</b> When you order from a brand through Dhoondo, the request is kept in your profile on this device. Once Dhoondo's order database is switched on, we also record which brand, which items, the quantities and prices, and whether you went to the brand's website or WhatsApp. We don't record your name, phone number or address with it. We use this to show partner brands the orders Dhoondo sends them and to improve the app.</li>
      <li><b>Brand partners.</b> Brands that sign up on the partner page give us their brand details, an email to log in with, a contact name and phone number (seen only by the Dhoondo team) and their products.</li>
      <li><b>Messages to us.</b> If you email or message us, we keep the message to reply and help you.</li>
    </ul>
    <h2>When you order on WhatsApp or a brand's website</h2>
    <p>The brand receives what you send it, such as your WhatsApp number, name and address, and handles it under its own privacy policy. Dhoondo doesn't see payments and never asks for your card details.</p>
    <h2>Other services Dhoondo uses</h2>
    <ul>
      <li>The app is hosted on GitHub Pages, and its font comes from Google Fonts. Like any website, they receive your device's internet address when the page loads.</li>
      <li>Brand partner accounts, products and order requests are stored with our database provider.</li>
      <li>Links to brand websites, Google search and Pinterest open those sites, which have their own privacy policies.</li>
      <li>Phone and desktop alerts only appear if you turn them on and allow them.</li>
      <li>If you tap the microphone in a chat, your browser turns what you say into text, using its own speech service (Google's in Chrome, Microsoft's in Edge). Dhoondo only receives the text, and only while the microphone button is on.</li>
    </ul>
    <p>Dhoondo has no advertising trackers, and we don't sell your information.</p>
    <h2>Children</h2>
    <p>Dhoondo is meant for people aged 13 and over. Younger children should use it with a parent.</p>
    <h2>Your choices</h2>
    <p>You can use Dhoondo as a guest without giving any details. You can ask us what we hold about you, or ask us to correct or delete it: ${reach}.</p>
    <h2>Changes</h2>
    <p>If this policy changes, we'll update this page and the date at the top.</p>`);

  views.terms = () => page("Terms of Use", `
    <p>These terms apply when you use Dhoondo, the app and website run by <b>${name}</b>. By using Dhoondo you agree to them.</p>
    <h2>What Dhoondo is</h2>
    <p>Dhoondo is an independent guide that helps you search and compare products from Pakistani brands in one place. <b>Dhoondo doesn't sell products and doesn't take payments.</b> When you buy, you buy from the brand directly, on its website or by message.</p>
    <h2>Brands on Dhoondo</h2>
    <ul>
      <li>Brand names and logos belong to their owners.</li>
      <li>Brands marked <b>Dhoondo partner</b> have joined Dhoondo and list their own products.</li>
      <li>Other brands <b>haven't joined Dhoondo and aren't linked with or endorsing us.</b> For most of them, Dhoondo shows products, photos and prices from the brand's own public online shop, refreshed every night, and links to the brand's website to buy. A few show example products and pictures instead. The latest prices are always on the brand's website, and a brand can ask us to remove its products at any time.</li>
      <li>If you represent a brand and want its listing changed or removed, ${reach} and we'll do it.</li>
    </ul>
    <h2>Buying from a brand</h2>
    <p>Your order is between you and the brand. The brand sets the price, stock, delivery charges and times, payment methods, warranties and returns. Always check these on the brand's website or with the brand before you pay.</p>
    <h2>Accuracy</h2>
    <p>We try to keep Dhoondo correct, but prices and stock change, and partner brands supply their own information. If something looks wrong, please tell us.</p>
    <h2>Using Dhoondo fairly</h2>
    <p>Please don't misuse Dhoondo: don't try to break or overload it, copy its content in bulk, or upload anything unlawful. Photos you add to a product stay on your own device.</p>
    <h2>Brand partners</h2>
    <p>Brands that list on Dhoondo must be allowed to list the brand, and must keep their product names, prices, photos and links correct. We may remove listings that are wrong or misleading.</p>
    <h2>Responsibility</h2>
    <p>Dhoondo is provided as it is. As far as the law allows, ${name} isn't responsible for products, deliveries, payments or returns handled by brands, or for brand websites. Nothing here takes away your rights under Pakistan's consumer protection laws.</p>
    <h2>Law</h2>
    <p>These terms are governed by the laws of Pakistan, and the courts of ${city} can hear any dispute.</p>
    <h2>Changes and contact</h2>
    <p>We may update these terms and will change the date at the top when we do. Questions: ${reach}.</p>`);

  views.returns = () => page("Returns, exchanges and refunds", `
    <p>Dhoondo doesn't sell products itself, so <b>returns, exchanges and refunds are handled by the brand you bought from</b>, under that brand's own policy.</p>
    <h2>How to return or exchange</h2>
    <ol>
      <li>Find the order confirmation the brand sent you (by email, SMS or WhatsApp).</li>
      <li>Check the brand's return or exchange policy on its website. Time limits, conditions and who pays delivery are different for each brand.</li>
      <li>Contact the brand. If you ordered on WhatsApp, reply in the same chat.</li>
    </ol>
    <p>Your order requests are listed in <a href="#orders">Profile › Orders</a>, with a link to each brand.</p>
    <h2>If the brand doesn't help</h2>
    <p>If you ordered from a <b>Dhoondo partner</b> brand and can't sort it out, ${reach} with your order number and we'll contact the brand for you. You also have rights under the consumer protection law of your province, and can approach your local consumer court.</p>`);

  views.contact = () => page("Contact us", `
    <div class="contact-cards">
      <section class="panel"><h2>Shoppers</h2><p>Questions about Dhoondo, a problem with the app, or something that looks wrong?</p>
        <p>Email: ${email}${wa ? `<br>WhatsApp: ${wa}` : ""}</p>
        <p class="muted small">For an order, delivery, payment or return, please contact the brand you bought from first. <a href="#returns">How returns work</a></p></section>
      <section class="panel"><h2>Brands</h2><p>Want your products on Dhoondo? Listing is free.</p><a class="btn primary" href="partner.html">List your brand</a>
        <p class="muted small">If you represent a brand and want its listing changed or removed, email ${email}.</p></section>
    </div>
    <p class="muted">${name}${B.city ? ` · ${city}, Pakistan` : ` · ${todo("city")}`}</p>`);

  if (typeof render === "function" && ["privacy", "terms", "returns", "contact"].includes(location.hash.slice(1))) render();
})();
