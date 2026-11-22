# PromptLux — web

The public web presence of **PromptLux** (iOS prompt vault + Visual Prompt Deck keyboard).
Static HTML, no build step, hosted on GitHub Pages.

| Page | Purpose |
|---|---|
| `index.html` | Landing page (live since 2026-09-14; promptlux.app since 2026-09-21) |
| `support.html` | **App Store Support URL** — support address, FAQ, § 5 ECG Impressum (`#impressum`) |
| `privacy.html` | **App Store Privacy Policy URL** — "Data Not Collected", keyboard privacy rules, full German statement |
| `troubleshooting.html` | The problems we hear about most, and their fixes; linked from the support page; no script |
| `go/us/` | The page our ChatGPT ads in the USA open — **not linked** from any other page, not in `sitemap.xml`, `noindex`; the site's only script (see below) |
| *(no notices file)* | Deck glyphs, pad art and effects are original PromptLux artwork since 2026-10-30; no third-party icon sets ship or are shown |
| `robots.txt`, `sitemap.xml`, `404.html` | Crawl hints and the not-found page |

## Addresses

- Canonical: `https://promptlux.app/` (since 2026-09-21; HTTPS enforced by GitHub Pages, Let's Encrypt certificate renewed by GitHub)
- History: `https://promptwhisker.com/` (2026-09-19 → 09-21), `https://promptfox.psystream.net/` (2026-09-14 → 09-19) and `https://winzmiau.github.io/promptfox-web/` — all retired, **no redirects** (decision 2026-10-18: promptlux.app is the only address; the old domains may be reused for other purposes). Old links simply stop working

Support mail: `promptfox@psystream.net` (iCloud+ custom domain; DNS on Cloudflare).

## Updating

Edit a file on github.com (pencil icon) or commit and push. Pages redeploys in about a minute.
The three page names (`index`, `support`, `privacy`) never change once submitted — edit the pages, never rename them. The host may move (it did twice); App Store Connect must then be updated to the new URLs.

## Custom domain (promptlux.app — set up 2026-09-21; the 09-14/09-19 recipes are superseded)

1. Cloudflare → promptlux.app → DNS → Records, proxy **off** (grey cloud): **A** `@` → 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153 and **AAAA** `@` → 2606:50c0:8000::153, 2606:50c0:8001::153, 2606:50c0:8002::153, 2606:50c0:8003::153 (apex domain — GitHub Pages needs A/AAAA, not a CNAME). Optional `www` CNAME → `winzmiau.github.io`.
2. Push this repo with `CNAME` = `promptlux.app`; GitHub → Settings → Pages shows the custom domain; tick **Enforce HTTPS** once the certificate is issued (minutes to an hour). `.app` is HSTS-preloaded, so the site only works over HTTPS — expected.
3. The `CNAME` file must stay. No redirect rules on the old zones — the old addresses are retired, not forwarded.

## Rules

- Everything here is public. No drafts, no secrets, no internal notes.
- Every statement about the app must be true of the shipped build. Source of truth: the app repo's
  `RELEASE_CHECKLIST.md` and `APP_STORE.md`.
- Keep the three page names stable; App Store Connect points at them.

## Video loops (added 2026-11-05)

`assets/video/` holds two short muted loops with poster frames: `demo-keyboard-loop.mp4` (an AI-generated animation of a prompt tapped on a stylised PromptLux keyboard, inserted into a chat app, the picture bursting out — not a recording of the app) and `fox-dj-loop.mp4` (the fox at the deck, brand animation). Both are our own generated content, captioned as animations on the page, tap to play, no autoplay, no scripts.

## Version 1.2 (prepared 2026-11-16)

- `index.html` and `support.html` describe version 1.2: text decks, the Short Messages deck, Draft Message, the Reply key, and the free download with PromptLux Pro. They go live when 1.2 is on sale.
- The framed screens are captures of the 1.2 build (`assets/shots/v5-*.jpg`), cropped and resized only. `v4-genai.jpg` is still the 1.1 capture. The older `v4-*.jpg` files the page no longer uses stay in the repository.
- **Event ribbon:** the block between `EVENT RIBBON START` and `EVENT RIBBON END` in `index.html` announces the in-app event "Respond First" (16 to 22 November 2026). Delete that block after 22 November.
- Apple's names keep their own capitals: the class `asis` stops a line set in capitals from turning "iPhone" into capitals.

## The ChatGPT-ad page `go/us/` (prepared 2026-11-22)

- A page of its own for our ChatGPT ads in the USA: `go/us/index.html` with `promo.jpg` (Apple's promotion card of the app), an optional `promo.mp4` (a muted loop that plays inline; `promo.jpg` is its still frame) and `qr.png`. iPhone first: the promotion fills the first screen and is itself the App Store link (campaign `chatgpt-ads-us`; the QR code: `chatgpt-ads-us-qr`).
- No other page links to it, `sitemap.xml` does not list it, and it carries `noindex` — keep it that way. `robots.txt` still lets every crawler in: OpenAI's ad review has to read the page.
- It is the only page that loads `assets/pl-consent.js`, and the only page where OpenAI's measurement pixel can run. The home, support, troubleshooting, privacy and not-found pages run no script.
- One tap: a visitor from a ChatGPT ad (`?oppref=…` or `?utm_source=openai`) and OpenAI's pixel test page see the consent question first, and both answers open the App Store. "Allow and open the App Store" starts the pixel, sends the page view and the store tap, and goes on as soon as the pixel has sent (at most 1.5 s); "Open the App Store without measuring" goes at once and loads nothing of OpenAI's. A tap on the promotion without an answer opens the App Store without the pixel. The page never moves on by itself.
- "Privacy choices" (on the second screen, and in the computer view) changes or withdraws the answer. Owner's test switch: `?privacy_choices=1`; debug output only with `?oaiq_debug=1`.
- Any change to what the pixel sends or stores, or to the question, changes the privacy page ("This website" and "Diese Website") in the same publish and raises `textVersion` in `assets/pl-consent.js` (2 since 2026-11-22), so that everybody is asked again.
- Changing the picture: replace `go/us/promo.jpg`, keeping the name. A video: add `go/us/promo.mp4` (H.264, upright).
