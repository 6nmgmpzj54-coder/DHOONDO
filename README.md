# Dhoondo

Search and filter products across Pakistani brands. Type what you want, for example `turtle neckless`, and Dhoondo fixes the spelling, finds the matching products and shows which brands sell them.

Plain HTML, CSS and JavaScript. No build step, nothing to install. The only external load is Google Fonts.

## Features

- **One search across 17 brands:** Khaadi, Sapphire, Gul Ahmed, J., Limelight, Outfitters, Alkaram Studio, Generation, Nishat Linen, Sana Safinaz, Zeen, Bonanza Satrangi, Maria B, Beechtree, Breakout, Stylo, Ego.
- **Spelling correction:** `neckless` → necklace, `jhumki` → jhumka, `perfum` → perfume, plus Urdu words like `churiyan` → bangles and `kachua` → turtle.
- **Whole-word matching:** "turtle necklace" finds necklaces, while "turtle neck" finds turtleneck sweaters.
- **Filters:** category, brand and maximum price, with sorting by best match or price.
- **Links to the real shops:** every result, and every brand, links to a web search limited to that brand's own website.
- **Intro animation:** the search box types "turtle neckless" by itself and the results pop in. Click "Replay demo" to watch it again.

## Project structure

```
dhoondo/
├── index.html      # page layout
├── css/
│   └── style.css   # pink theme, stickers, cards, animations
├── js/
│   ├── data.js     # brand list, product catalogue, spelling fixes
│   └── app.js      # search, filters, results, intro animation
├── README.md
├── LICENSE
├── .gitignore
└── .nojekyll
```

## Important: the product data is a sample

The brand names and website addresses are real. The products and prices in `js/data.js` are **example listings** written to show how the app works. They are not live stock. To make Dhoondo show real products, replace the `PRODUCTS` list with real data, for example:

- product feeds or exports the brands provide,
- your own spreadsheet saved as JSON,
- a small backend that collects products from each brand's site (check each site's terms of use first).

Each product is one line:

```js
["limelight", "Turtle Charm Necklace", "Jewellery", 1490, "turtle pendant chain gold"],
// brand id,   product name,            category,   price, extra search words
```

To add a brand, add it to `BRANDS` with an `id`, `name` and `domain`.

## Run locally

Open `index.html` in a browser, keeping the `css/` and `js/` folders next to it. Or serve the folder:

```bash
python3 -m http.server 8000
```

## Publish with GitHub Pages

1. Push this repository to GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` and `/ (root)`, then **Save**.
4. The site goes live at `https://<your-username>.github.io/<repo-name>/`.

## License

MIT. See [LICENSE](LICENSE). Brand names belong to their owners. This project isn't affiliated with any of the brands.
