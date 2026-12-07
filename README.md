# Dhoondo

Search, compare and buy products from Pakistani brands in one app. Type what you want, for example `turtle neckless`. Dhoondo fixes the spelling, shows every matching product with its picture, and tells you which brands sell it and at what price. You can then buy it without leaving the app.

**Live site:** https://6nmgmpzj54-coder.github.io/DHOONDO/

Plain HTML, CSS and JavaScript. No build step, nothing to install. The only external load is Google Fonts.

> **This is a demo store.** The brand names are real. The products, prices, sales and trending numbers are examples, and checkout doesn't charge any money. See [What is a demo](#what-is-a-demo-and-what-you-need-for-real) below.

## Features

- **Meet Dhoondu:** the app's character is called **Dhoondu**, a shopping bag with eyes, a waving hand and a magnifying glass. Dhoondu bobs, blinks, looks around and waves.
  - **Opening animation:** Dhoondu drops in and waves, the name rises letter by letter and a loading bar fills. Then Dhoondu calls out "Dhoondo!" and says "Hi! I'm Dhoondu. What should I dhoondo for you?", with its mouth moving and its words in a speech bubble over its head. The opening screen stays until Dhoondu finishes talking (tap again to skip). Browsers only allow sound after you tap, so the opening screen shows a "Tap to start" button and Dhoondu speaks when you tap it. If you already tapped on the page (for example after a reload), it speaks straight away.
  - **Sale animation:** when a brand you follow has a sale, Dhoondu jumps up holding a SALE sign with the discount, in a burst of confetti, with a "Shop the sale" button.
  - **Always there:** Dhoondu greets you on the home page and sits in the corner of every page. Tap Dhoondu to see the next sale. A red "!" means a brand you follow has a sale.
  - **Can't find it:** when a search finds nothing, a sad Dhoondu keeps searching.
  - **Dhoondu talks and makes sounds:** after your first tap or key press (browsers don't allow sound before that), Dhoondu says "Hi! I'm Dhoondu. What should I dhoondo for you?" in a cute, high cartoon voice (using your name if you have a profile), tells you what a search found ("I found 2 matches for jhumka, from 2 brands!"), sounds sad when nothing matches, and cheers out loud when a sale pops up. Its mouth moves while it talks and the words appear in a speech bubble. There are cartoon sound effects too: a boing when you tap Dhoondu, a pop for the wishlist, a ka-ching when you add to cart and a ta-da for sales. The voice is the browser's built-in text-to-speech, and the sounds are made in the browser, so there are no sound files to download.
  - **Voice:** a cute, natural-sounding childlike voice, used for the greeting, search results and sale announcements. It uses the most natural voice your device has: Microsoft Edge's child voice "Ana" is the best, then other natural online voices (Edge, Chrome), then the device's built-in voices, with a gentle pitch lift.
  - **Background music:** soft, original tunes made in code play gently in the background once sound is allowed: Music box, Happy bounce, Sleepy lullaby and Desi flute. Turn music on or off and pick a melody under **Profile → Sound and music**; your choice is saved on this device. Music gets quieter while Dhoondu talks and pauses when you switch to another tab.
  - **Mute button:** the small speaker button above Dhoondu turns the voice, sounds and music off or on. The app remembers your choice on this device.
  - Animations are turned off for people who choose reduced motion.
- **Style ideas (Pinterest-style):** a **Style** page with boards of complete looks put together from the products, for example "Eid day glow", "Mehndi night", "Office minimal", "Campus street style" and men's "Jumma classic". Each look card shows a collage of its pieces, its mood colours, the total price and a heart to save it.
  - Filter looks by occasion: Eid, Shaadi, Everyday, Office, Winter, Street style, Dinner and Men.
  - Open a look to read a styling tip, shop every piece, or add all the pieces that don't need a size to your cart in one tap.
  - Saved looks appear as **Your style board** on the Wishlist page.
  - Every product that's part of a look shows **Style it with** on its page, with the other pieces from that look.
  - **More ideas on Pinterest** links open Pinterest's own search for similar looks in a new tab. Nothing is copied from Pinterest into the app.
  - Add or change looks in `js/looks.js`; list each product by its exact name from `js/data.js`.
- **One search across 17 brands:** Khaadi, Sapphire, Gul Ahmed, J., Limelight, Outfitters, Alkaram Studio, Generation, Nishat Linen, Sana Safinaz, Zeen, Bonanza Satrangi, Maria B, Beechtree, Breakout, Stylo, Ego.
- **Spelling correction:** `neckless` → necklace, `jhumki` → jhumka, `perfum`, `perfumes`, `cologne` or `khushbu` → perfume, plus Urdu words like `churiyan` → bangles and `kachua` → turtle.
- **Which brand has it:** every product card shows its brand. Search results list the brands that have a match. Each product page has a "Which brands have this?" panel that compares the same kind of item across brands, cheapest first.
- **Real-product links:** every product has a **View on <brand website>** link, on its card and on its product page. It opens the brand's own website search for that product, so you see the brand's real matching products, photos and prices. If you add a product's exact page address as the 7th value in `js/data.js`, the link goes straight to that page instead. All links are listed in [product-links.md](product-links.md). A **Real photos** button also opens Google Images for that brand's website.
- **Real photos:** the app ships with drawings because the real product photos belong to each brand (and Pinterest pins to the people who posted them), so the app can't copy them without permission. There are two ways to add real photos:
  - **On your phone or computer:** open any product and tap **📷 Add your own photo**. The photo is shrunk and saved in that browser only, and it shows everywhere that product appears (cards, looks, cart). Tap **Remove my photo** to go back to the drawing.
  - **For everyone:** put the photo in `images/products/` and add its path, for example `"images/products/polki-jhumka.jpg"`, as the 6th value of that product in `js/data.js`. Only use photos you took, photos you have permission to use, or free-licence stock photos (credited).
- **Professional product pictures:** product-photo style on neutral studio backdrops, in muted fabric colours, with studio lighting and soft shadows, shiny gold and silver, glossy pearls and gems, see-through glass perfume bottles and woven fabric for clothes, bags and shoes. The pictures tilt in 3D towards your pointer, with a moving light reflection. Animations pause when a product is off screen, so long pages stay smooth.
- **Animated products:** calm, subtle motion like a product video. Clothes drape gently as if on a hanger, pendants and earrings sway slightly, bags and anklets swing a little, the watch's second hand ticks, and other items drift slowly. A soft light sweeps across each picture now and then. When you add something to the cart, its picture flies into the cart icon.
- **Trending:** trending products, and a trending-brands ranking. Products on sale and products you view rank higher.
- **Sale notifications:** follow brands to get an alert when they go on sale. Alerts appear in the bell menu and as pop-up messages. You can also turn on phone and desktop notifications when the app runs on its own website, such as GitHub Pages.
- **User profiles:** each person gets their own profile, with their own cart, wishlist, followed brands, saved cards, address and order history. You can have several profiles on one device and switch between them, or continue as a guest.
- **Buy inside the app:** pick a size and quantity, add to cart or use Buy now, then check out:
  - your delivery address, filled in from your profile,
  - standard or express delivery (free standard delivery over Rs 3,000),
  - payment by debit or credit card, saved card, JazzCash or Easypaisa, or cash on delivery.

  The card form checks the number (Luhn check), detects Visa or Mastercard, and checks the expiry date and security code. If you save a card, only the brand, last 4 digits and expiry are kept.
- **Order tracking:** after checkout you get an order number, a confirmation animation and a status timeline.
- **Install it as an app:** Dhoondo can be installed on phones and computers, with its own icon, full-screen window and offline use for pages you've visited. Go to **Profile → Get the app** and tap **Install Dhoondo** (Chrome, Edge, Android). On iPhone, open the site in Safari, tap **Share**, then **Add to Home Screen**.
- **Pro design:** clean layout, light and dark mode (follows your device), a phone bottom bar, and it works at phone width.

## Project structure

```
dhoondo/
├── index.html      # page shell: splash, top bar, bottom bar, About text, search and share tags
├── manifest.webmanifest  # app name, colours and icons for installing
├── sw.js           # lets the app install and open offline
├── sitemap.xml     # the page address for Google Search Console and Bing
├── images/share/   # the picture shown when the link is shared
├── css/
│   └── style.css   # theme (light + dark), layout, animations
├── js/
│   ├── looks.js    # style ideas: looks made from the products
│   ├── data.js     # brands (with website search links), products, spelling fixes, sales, sizes
│   ├── art.js      # draws the product pictures (SVG)
│   ├── mascot.js   # Dhoondu the character + the sale animation
│   ├── voice.js    # Dhoondu's voice, sound effects, music and mute button
│   ├── store.js    # user profiles saved on this device
│   ├── meta.js     # Meta Pixel for Facebook and Instagram ads (off until you add your Pixel ID)
│   └── app.js      # search, pages, trending, alerts, cart, checkout
├── product-links.md  # every product and its link on the brand's website
├── README.md
├── LICENSE
├── .gitignore
└── .nojekyll
```

## Editing the data (`js/data.js`)

Each product is one line:

```js
["limelight", "Turtle Charm Necklace", "Jewellery", 1490, "turtle pendant chain gold", "https://example.com/photo.jpg", "https://www.limelight.pk/products/..."],
// brand id,   product name,            category,   price, extra search words,           optional photo URL,               optional product page
```

- **Add a brand:** add it to `BRANDS` with an `id`, `name` and `domain`.
- **Add a sale:** add a line to `SALES`. Use `{ brand: "zeen", title: "Eid Sale", percent: 20, endsInDays: 4 }`, and add `category: "Jewellery"` to limit the sale to one category. Everyone who follows that brand gets an alert.
- **Change sizes:** edit `SIZES` (by category).

## What is a demo, and what you need for real

| Part | In this demo | For a real store |
|---|---|---|
| Products and prices | Example listings | Product feeds or APIs from each brand, under an agreement with them |
| Sales | The `SALES` list | Sales data from the brands, checked on a server |
| Trending | Example popularity, plus your own views | Real view and sales counts from a server |
| Profiles | Saved in this browser only (localStorage) | Sign-up and login with a server and database |
| Card payments | **No money is charged. Card numbers are never stored or sent.** | A Pakistani payment gateway, for example Safepay, PayFast, or JazzCash and Easypaisa merchant accounts, plus a backend. Never handle raw card numbers yourself. |
| Orders | Saved on this device | Sent to each brand's order system, which fulfils and ships them |
| Notifications | In-app, plus browser notifications while the page is open | Push notifications with a service worker and a push server |

Use the test card `4242 4242 4242 4242`, any future expiry and any 3-digit code. Don't type a real card into the demo.

## Run locally

Open `index.html` in a browser, keeping the `css/` and `js/` folders next to it. Or serve the folder, which is needed for browser notifications:

```bash
python3 -m http.server 8000
```

## Publish with GitHub Pages

This repository is published from the `main` branch (**Settings → Pages → Deploy from a branch → `main` / root**). Any change committed to `main` goes live within a minute or two.

## Marketing: Google, AI search and Meta

What's set up:

- **Google and other search engines:** a clear page title and description, a canonical address, `sitemap.xml`, and structured data in `index.html` (`application/ld+json`) that describes Dhoondo as a free shopping web app, with its questions and answers.
- **AI search (ChatGPT, Perplexity, Claude and others):** most AI crawlers don't run JavaScript, so a page that JavaScript builds looks almost empty to them. The **About Dhoondo** section is plain text in `index.html`, so they can read what Dhoondo is, which brands it covers and that it's a demo. The app shows the same section at the bottom of the home page and at `#about`. If you change a question there, change it in the FAQPage data in `<head>` too.
- **Link previews:** Open Graph and X tags plus `images/share/dhoondo-share.jpg` (1200 × 630, about 110 KB; WhatsApp skips heavy images, so keep it under 300 KB) give a picture, title and description when the link is shared on WhatsApp, Facebook, Instagram, LinkedIn or X. Apps cache previews: after changing them, open Meta's Sharing Debugger (developers.facebook.com/tools/debug) and click **Scrape Again**.
- **Meta Pixel:** `js/meta.js`, off until you paste your Pixel ID. It sends PageView, Search, ViewContent, AddToWishlist, AddToCart, InitiateCheckout, CompleteRegistration and FollowBrand, with product numbers, example prices and quantities only. While checkout is a demo, orders are sent as **DemoOrder** instead of Purchase, so Meta doesn't learn from fake sales.
- **Ad and share links that open a search:** add `?q=`, for example `https://6nmgmpzj54-coder.github.io/DHOONDO/?q=jhumka`. Tracking tags work too: `?q=jhumka&utm_source=facebook&utm_campaign=eid`.

To finish the setup:

1. **Google Search Console** (search.google.com/search-console): add a URL-prefix property for `https://6nmgmpzj54-coder.github.io/DHOONDO/`, verify it with the HTML tag (paste it in `<head>` under the ownership-codes note), then submit `sitemap.xml`.
2. **Bing Webmaster Tools** (bing.com/webmasters): import the site from Search Console and submit the sitemap. Bing also powers Microsoft Copilot's answers.
3. **Meta Pixel:** create one in Meta Events Manager, paste its ID in `js/meta.js`, publish, and check the events under **Test events**. Keep **Automatic advanced matching** off so the privacy answer on the About page stays true.

Limits of a GitHub Pages project site (`…github.io/DHOONDO/`): `robots.txt` and Meta's domain verification tag only work on a domain's home page, and that's `6nmgmpzj54-coder.github.io/`, not this project. Without a `robots.txt`, every crawler is allowed, which is what Dhoondo wants. A custom domain, for example `dhoondo.pk`, fixes both and is easier to remember.

## License

MIT. See [LICENSE](LICENSE). Brand names belong to their owners. This project isn't affiliated with any of the brands.
