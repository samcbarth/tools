# Toolbench batch 2 plan (2026-12-05)

Status 2026-12-05: built and live. AEO audit by URL ships as the live-page row on aeo-content-checker rather than a separate page. See README, Backend.

Decisions from Sam: all four tool groups, backend on both Cloudflare and Vercel, LLM tools as bring-your-own-key.

## Backend: one codebase, two hosts

- `api/` folder in this repo: one fetch-proxy handler written against the Web `Request`/`Response` API, so the same file runs as a Cloudflare Worker and a Vercel Edge Function.
- Cloudflare is primary, Vercel is fallback. `assets/site.js` gets `TB.api(path)`: tries the Cloudflare URL, retries on Vercel if it fails or times out.
- Endpoints (GET, JSON out):
  - `/fetch?url=` returns status, final URL, redirect chain, response headers, first 2 MB of HTML. Used by every URL tool.
  - `/links?url=` checks up to 100 links from one page with HEAD/GET, returns status per link.
- Guardrails: only http/https, block private and localhost IPs (SSRF), 10 s timeout, 2 MB cap, per-IP rate limit (Cloudflare rate-limit binding; Vercel uses a simple in-memory window), CORS only for tools.samcbarth.com and localhost:8822, no logging of fetched content.
- Humans only (Sam, 2026-12-05): every backend call needs a Cloudflare Turnstile token. The widget runs on the tool page (usually invisible, a checkbox only when the visitor looks suspicious). `TB.api()` attaches the token; the Worker and the Vercel function both verify it with Turnstile's siteverify endpoint before doing any work, and reject missing, reused or expired tokens. Plus: rate limit per IP, block known bot user agents and requests without browser headers, origin check. Tokens are single-use, so a scraper can't replay one.
- What Turnstile can't do: client-only tools run entirely in the visitor's browser, so there is nothing to gate (the page and its JS are public). That's fine because they cost us nothing per use. Tool pages themselves stay open to Googlebot and other crawlers, or the site loses search traffic. Only the actions that cost money or hit other sites are gated.
- Sam does: create a Turnstile widget in the Cloudflare dashboard (free) for tools.samcbarth.com and localhost, which gives a public site key (goes in assets/config.js) and a secret key (stored as a Worker secret and a Vercel env var, never in the repo).
- Sam does: create Cloudflare and Vercel accounts, run `npx wrangler login` and `npx vercel login` (or create API tokens) on this machine. Optional: api.samcbarth.com CNAME at Squarespace; otherwise use the workers.dev and vercel.app URLs.

## Tools (about 28)

HubSpot lead-gen
1. Website HubSpot detector (backend): portal ID, tracking code, forms, chat, CMS vs other platform, GA4/GTM/Meta pixel; ends with the meetings link
2. HubSpot portal audit checklist (client)
3. Lead scoring model builder (client)
4. Deal pipeline forecast calculator (client)
5. Lifecycle stage and lead status mapper (client)
6. Email signature generator (client)

Email deliverability (client, DNS over HTTPS)
7. SPF / DKIM / DMARC / MX checker
8. SPF record builder
9. DMARC record generator
10. Email header analyzer

URL audits (backend)
11. AEO audit by URL
12. Heading structure by URL (reuses existing checker)
13. Redirect chain checker
14. HTTP and security header checker
15. Broken link checker (one page)
16. OG preview by URL (upgrade of og-preview)
17. Live robots.txt, sitemap and llms.txt fetch (upgrade of robots-sitemap-checker)

Dev, PDF and diagrams (client, MIT libs)
18. PDF merge, split and reorder (pdf-lib)
19. Mermaid diagram editor with SVG/PNG export (mermaid)
20. SQL formatter (sql-formatter)
21. YAML to JSON and back (js-yaml)
22. CSV to SQL INSERT
23. Favicon generator
24. Image resizer and cropper

Bring-your-own-key LLM (client, key stays in the visitor's browser)
25. Subject line rewriter
26. Meta description writer
27. Cold email rewriter (feeds result into cold-email-checker rules)
   Shared: provider picker (OpenAI, Anthropic, Google), key kept in sessionStorage only, clear warning, no key ever sent to our backend.

## Build order

1. Client-only groups first (email deliverability, dev/PDF/diagrams, HubSpot client tools, BYOK): no account needed, ship as soon as tested.
2. Backend: write `api/`, unit-test locally with `wrangler dev` and `vercel dev`, deploy once Sam has accounts.
3. URL tools and HubSpot detector on top of the backend.
4. Same gate as batch 1: headless Edge test of every page, live re-test after push.
