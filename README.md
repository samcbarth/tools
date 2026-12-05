# Toolbench (tools.samcbarth.com)

71 free browser tools for marketers, HubSpot admins, developers and small business, plus a news section (Toolbench Dispatch). Part of the samcbarth.com site network; shared rules live in `C:\SamSites\NETWORK.md`.

Every tool runs entirely in the visitor's browser. Nothing a visitor enters is uploaded.

## Build and preview

```
python build.py                       # regenerates every page, feed, sitemap, llms.txt
python -m http.server 8822            # preview at http://localhost:8822/
```

`.claude/launch.json` has the same preview entry (`tools-site`, port 8822). Pillow is optional; it is only used once to draw `assets/og.png`.

Generated output sits at the repo root (GitHub Pages serves `main` root): `index.html`, `<tool-slug>/`, `news/`, `about/`, `contact/`, `privacy/`, `terms/`, `404.html`, `feed.xml`, `news/feed.json`, `sitemap.xml`, `robots.txt`, `llms.txt`, `CNAME`. Do not edit those by hand; edit `content/` and rebuild.

## How to add content

**A news story:** add one file `content/news/<slug>.json`:

```json
{
 "title": "Headline",
 "date": "2026-11-09",
 "tags": ["SEO and AI search"],
 "summary": "One or two sentence answer-first summary.",
 "body": ["What happened, paragraph 1.", "Paragraph 2."],
 "why": ["Why it matters to marketers, devs or small business."],
 "sources": [{"name": "Primary source title", "url": "https://..."}],
 "related_tools": ["utm-builder"]
}
```

Rules from NETWORK.md: original write-up only, every fact from the linked source, at most one short attributed quote (optional `"quote": {"text": "...", "by": "..."}`), no em dashes, no hype verbs. Then run `python build.py`. The story appears on `/news/`, in both feeds, the sitemap, llms.txt, and on the related tool pages.

**A tool:** create three files with the same slug:
- `content/tools/<slug>/meta.json` (name, category, title, description, h1, lede, card, keywords, answer_q, answer, steps, examples, faq, related; see any existing one)
- `content/tools/<slug>/ui.html` (inputs, buttons, outputs)
- `assets/tools/<slug>.js` (the logic; use the `TB` helpers in `assets/site.js` for copy, download, CSV parsing)

Categories: `hubspot`, `marketing`, `seo`, `data`, `text`, `images`, `ai`, `utilities`, `directories` (defined in `build.py`). Optional `"vendor": ["file.js"]` loads a file from `assets/vendor/`.

In copy fields, `` `code` `` and `[label](url)` are supported.

## Where config ids go

`assets/config.js`:
- `ADSENSE_CLIENT`: the `ca-pub-...` id. Empty means no ad code loads at all.
- `AD_SLOTS`: ad unit ids for `after_intro`, `mid_content`, `end_content`, `sidebar`. Positions are reserved on every page below the tool and its main answer; empty ids render nothing.
- `HUBSPOT_CONTACT_FORM`: a form GUID from portal 20693956. When set, `/contact/` shows the form; until then it shows the meetings link.

Tracking: GTM container `GTM-KMS4X55L` is the first thing in every page's `<head>` (set in `build.py`).

`ads.txt` belongs at the root domain samcbarth.com (HubSpot), not on this subdomain.

## HubSpot seat cost calculator prices

Prices in `assets/tools/hubspot-seat-cost-calculator.js` and the copy in `content/tools/hubspot-seat-cost-calculator/meta.json` came from hubspot.com/pricing (marketing, sales, service), annual billing view, USD, checked **2026-11-09**. When rechecking, update the `CHECKED` constant, the `P` table, the meta.json answer/FAQ, and `updated`.

## DNS record Sam needs (Squarespace)

| Type | Host | Data |
|---|---|---|
| CNAME | `tools` | `samcbarth.github.io` |

Then in the GitHub repo: Settings, Pages, source `main` / root, custom domain `tools.samcbarth.com`, enforce HTTPS once the certificate is issued.

## Waiting on accounts

- AdSense approval and ad unit ids (config above).
- HubSpot contact form GUID (optional; meetings link works now).
- GitHub repo and push: not created yet, waiting on Sam's yes.

## Data-driven tools (GitHub Library)

`python build_data.py` regenerates `assets/data/*.json` from Sam's local GitHub Library (`OneDrive/Desktop/GITHUBS/index.json`) and HubSpot's Apache-2.0 sample-workflow-custom-code repo. Run it, then `python build.py`, whenever the library changes. It feeds:
- `mcp-server-directory`, `claude-code-skills-directory`, `open-source-alternatives` (public repo metadata only; `samcbarth/*` repos are skipped)
- `hubspot-workflow-code-library`

Several checkers port rules from MIT-licensed repos in the library and credit them on the page: coreyhaines31/marketingskills (A/B tests, headlines, subject lines, cold email, CRO, CAC/LTV, programmatic SEO) and AgriciDaniel/claude-seo (AEO checker, AI crawler list). HubSpot's public API spec repo was left out on purpose: its README says it is not licensed for external use.

Vendored libraries in `assets/vendor/` (all MIT): `qrcode.js`, `marked.js` 18.4.0, `turndown.js` 7.2.5, `gpt-tokenizer-o200k.js` (gpt-tokenizer 4.1.2, o200k encoding bundled to an IIFE with esbuild, about 2.8 MB, loaded only on the token counter page).

## Batch 2 (2026-12-05)

Client-side, no backend needed:

- Email deliverability: `email-authentication-checker` (DNS over HTTPS to Cloudflare, falls back to Google), `spf-record-builder`, `dmarc-record-generator`, `email-header-analyzer`.
- Dev, PDF and diagrams (vendored MIT libs in `assets/vendor/`): `pdf-merge-split` (pdf-lib), `mermaid-diagram-editor` (mermaid, ~5.7 MB), `sql-formatter`, `yaml-json-converter` (js-yaml), `csv-to-sql`, `favicon-generator`, `image-resizer`.
- HubSpot: `hubspot-portal-audit-checklist`, `lead-scoring-model-builder`, `deal-pipeline-forecast-calculator`, `lifecycle-stage-mapper`, plus `email-signature-generator` (marketing).
- Bring-your-own-key AI (`assets/vendor/tb-byok.js`): `ai-subject-line-rewriter`, `ai-meta-description-writer`, `ai-cold-email-rewriter`. The visitor's key goes straight from their browser to Anthropic, OpenAI or Google and lives in sessionStorage only. Anthropic calls send `anthropic-dangerous-direct-browser-access: true`; OpenAI and Gemini model lists load from the provider with the visitor's key.


## Backend (api/)

`api/src/handler.js` is one Web-standard handler deployed twice:

- Cloudflare Worker `toolbench-api` (primary): https://toolbench-api.toolbench-api.workers.dev/check. Deploy: `cd api && npx wrangler deploy`. Free plan subrequest cap, so `MAX_LINKS = 25` in `wrangler.toml`.
- Vercel project `toolbench-api` (fallback): https://toolbench-api.vercel.app/api/check. Deploy: `cd api && npx vercel deploy --prod --yes`.

`POST /check {url, token, links?, extras?: ["robots","sitemap","llms"]}` follows redirects (max 10, 10 s timeout, 2 MB cap), optionally checks the page's links and fetches robots.txt, sitemap.xml and llms.txt.

Humans only: every call needs a fresh Cloudflare Turnstile token (widget "Toolbench API", domains tools.samcbarth.com and localhost, sitekey in `assets/vendor/tb-api.js`). The server verifies it with siteverify (single use, hostname checked), enforces Origin (tools.samcbarth.com, localhost:8822), rejects bot user agents and requests without Accept-Language, rate limits 20 per minute per IP, and blocks private, local and non-standard-port targets (SSRF guard with a DNS check).

Secrets: `TURNSTILE_SECRET` is a Worker secret and a Vercel env var, never in the repo. Local copy: `C:\Users\samcb\.secrets\toolbench-turnstile.env`.

Client: `assets/vendor/tb-api.js` (`TBAPI.check(url, opts)`, Cloudflare first, Vercel on 5xx or network failure). Any tool can add `<div class="tb-urlfetch" data-fill="html:#textarea"></div>` plus `"vendor": ["tb-api.js"]` to get a "Load a live page" row.

Backend tools: `hubspot-website-detector`, `redirect-chain-checker`, `security-headers-checker`, `broken-link-checker`; live-page rows on `og-preview`, `robots-sitemap-checker`, `aeo-content-checker`, `heading-structure-checker`.
