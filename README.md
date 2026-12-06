# SortSwift Wrapped

A fan-made year-in-review for SortSwift sellers. Upload a Sales Report CSV, rip open a pack, and flip through your stats one card at a time. Everything runs in the browser. Nothing is uploaded.

Not made by or affiliated with SortSwift.

## Files

- `index.html`: the page (pack opening, cards, summary, share images)
- `compute.js`: turns Sales Report rows into stats
- `favicon.svg`, `apple-touch-icon.png`: browser tab and home screen icons
- `og.jpg`: the preview image shown when the link is pasted into Discord, Facebook, iMessage and so on
- `worker.js`: the Cloudflare Worker that lets card art appear in the share image (deployed on Cloudflare, not needed on GitHub)

If the site moves to a new address, update `SITE_URL` in `index.html` (printed on the share image) and the `og:url` and `og:image` lines near the top.

## Put it on GitHub Pages

1. Create a new public repository on GitHub, for example `sortswift-wrapped`.
2. Upload `index.html`, `compute.js` and this README to the root of the repository.
3. Go to Settings, then Pages. Under "Build and deployment", set Source to "Deploy from a branch", choose `main` and `/ (root)`, then Save.
4. After a minute or two the site is live at `https://YOUR-USERNAME.github.io/sortswift-wrapped/`.

To use your own domain (for example `wrapped.brassandboard.com`), add it under Settings, Pages, Custom domain, and point a CNAME record at `YOUR-USERNAME.github.io`.

## Card art

The "Most sold card" and "Biggest single sale" cards show card art, looked up from the TCGplayer Id column in the Sales Report:

- All games: `https://tcgplayer-cdn.tcgplayer.com/product/{id}_in_1000x1000.jpg`
- Magic fallback: Scryfall, `https://api.scryfall.com/cards/tcgplayer/{id}?format=image&version=normal`

If an image cannot load, the card falls back to the plain design. The share image only includes art when the image host allows it (cross-origin access); otherwise those tiles are drawn without art.

## How to get the Sales Report

In SortSwift, open Orders, then Sales Report. Change the period to This Year and click Export CSV.
