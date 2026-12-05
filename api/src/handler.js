// Toolbench API: one Web-standard handler shared by the Cloudflare Worker
// (worker.js) and the Vercel Function (api/check.js).
//
// POST /check  JSON {url, token, links?: bool, extras?: ["robots","sitemap","llms"]}
// Every call needs a fresh Cloudflare Turnstile token (single use), an allowed
// Origin and a browser-like request. Fetched content is never logged or stored.

const ALLOWED_ORIGINS = ['https://tools.samcbarth.com', 'http://localhost:8822', 'http://127.0.0.1:8822'];
const ALLOWED_HOSTNAMES = ['tools.samcbarth.com', 'localhost', '127.0.0.1'];
const BOT_UA = /bot|crawl|spider|slurp|curl|wget|python|httpie|go-http|java\/|okhttp|axios|node-fetch|undici|scrapy|headless|phantom|puppeteer|playwright-bot|libwww|perl|ruby/i;
const UA = 'Mozilla/5.0 (compatible; ToolbenchChecker/1.0; +https://tools.samcbarth.com/)';
const MAX_BYTES = 2 * 1024 * 1024;
const TIMEOUT_MS = 10000;
const MAX_REDIRECTS = 10;
const MAX_LINKS = 40;
const RATE = { windowMs: 60000, max: 20 };
const hits = new Map();

function json(data, status, origin) {
  const h = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
  if (origin) { h['access-control-allow-origin'] = origin; h['vary'] = 'Origin'; }
  return new Response(JSON.stringify(data), { status, headers: h });
}

function clientIp(req) {
  return req.headers.get('cf-connecting-ip') || req.headers.get('x-real-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
}

function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < RATE.windowMs);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > RATE.windowMs) hits.delete(k);
  return list.length > RATE.max;
}

// ---------------------------------------------------------------- SSRF guard
function privateV4(ip) {
  const p = ip.split('.').map(Number);
  if (p.length !== 4 || p.some(n => isNaN(n) || n < 0 || n > 255)) return false;
  const [a, b] = p;
  return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
}
function privateV6(ip) {
  const s = ip.toLowerCase().replace(/^\[|\]$/g, '');
  if (s === '::' || s === '::1') return true;
  if (/^(fc|fd|fe8|fe9|fea|feb|ff)/.test(s)) return true;
  const m = s.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  return m ? privateV4(m[1]) : false;
}
const dnsCache = new Map();
async function resolves(host) {
  const c = dnsCache.get(host);
  if (c && Date.now() - c.t < 60000) return c.ips;
  const out = [];
  for (const type of ['A', 'AAAA']) {
    try {
      const r = await fetch('https://cloudflare-dns.com/dns-query?name=' + encodeURIComponent(host) + '&type=' + type, { headers: { accept: 'application/dns-json' } });
      const j = await r.json();
      for (const a of j.Answer || []) if (a.type === 1 || a.type === 28) out.push(a.data);
    } catch (e) { /* treat as unresolved below */ }
  }
  if (dnsCache.size > 2000) dnsCache.clear();
  dnsCache.set(host, { t: Date.now(), ips: out });
  return out;
}
async function checkTarget(raw) {
  let u;
  try { u = new URL(raw); } catch (e) { return 'That is not a valid URL.'; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return 'Only http and https URLs can be checked.';
  if (u.username || u.password) return 'URLs with credentials are not allowed.';
  if (u.port && u.port !== '80' && u.port !== '443') return 'Only the standard web ports (80 and 443) are allowed.';
  const h = u.hostname.toLowerCase().replace(/\.$/, '');
  if (h === 'localhost' || /\.(localhost|local|internal|lan|home|corp|intranet)$/.test(h) || !h.includes('.')) return 'Private or local hostnames are not allowed.';
  if (/^[\d.]+$/.test(h)) return privateV4(h) ? 'Private IP addresses are not allowed.' : null;
  if (h.includes(':')) return privateV6(h) ? 'Private IP addresses are not allowed.' : null;
  const ips = await resolves(h);
  if (!ips.length) return 'The domain does not resolve in DNS.';
  if (ips.some(ip => (ip.includes(':') ? privateV6(ip) : privateV4(ip)))) return 'That domain points to a private network address.';
  return null;
}

// ---------------------------------------------------------------- fetching
async function timed(url, init, ms = TIMEOUT_MS) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try { return await fetch(url, { ...init, signal: c.signal, redirect: 'manual', headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml,*/*;q=0.8', ...(init.headers || {}) } }); }
  finally { clearTimeout(t); }
}
async function readCapped(res, cap) {
  if (!res.body) return { text: '', truncated: false };
  const reader = res.body.getReader();
  const chunks = []; let n = 0, truncated = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.length; chunks.push(value);
    if (n >= cap) { truncated = true; try { await reader.cancel(); } catch (e) {} break; }
  }
  const all = new Uint8Array(Math.min(n, cap)); let off = 0;
  for (const c of chunks) { const take = Math.min(c.length, all.length - off); all.set(c.subarray(0, take), off); off += take; if (off >= all.length) break; }
  return { text: new TextDecoder('utf-8', { fatal: false }).decode(all), truncated };
}
function headersObj(h) { const o = {}; h.forEach((v, k) => { o[k] = o[k] ? o[k] + ', ' + v : v; }); return o; }

async function follow(start, method = 'GET', cap = MAX_BYTES) {
  const chain = []; let url = start; const t0 = Date.now();
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const bad = await checkTarget(url);
    if (bad) return { chain, error: bad };
    const hopStart = Date.now();
    let res;
    try { res = await timed(url, { method }); }
    catch (e) { return { chain, error: e.name === 'AbortError' ? 'Timed out after 10 seconds.' : 'Could not connect: ' + (e.message || 'network error') }; }
    const loc = res.headers.get('location');
    chain.push({ url, status: res.status, location: loc || null, ms: Date.now() - hopStart });
    if (res.status >= 300 && res.status < 400 && loc) {
      try { await res.body?.cancel(); } catch (e) {}
      url = new URL(loc, url).toString();
      continue;
    }
    const body = method === 'HEAD' ? { text: '', truncated: false } : await readCapped(res, cap);
    return { chain, final: { url, status: res.status, headers: headersObj(res.headers), html: body.text, truncated: body.truncated, ms: Date.now() - t0 } };
  }
  return { chain, error: 'More than ' + MAX_REDIRECTS + ' redirects.' };
}

function extractLinks(html, base, max = MAX_LINKS) {
  const seen = new Set(), out = [];
  const re = /<a\b[^>]*?\shref\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  let m;
  while ((m = re.exec(html)) && out.length < max) {
    const raw = (m[2] ?? m[3] ?? m[4] ?? '').trim();
    if (!raw || /^(#|mailto:|tel:|javascript:|data:|sms:)/i.test(raw)) continue;
    let abs; try { abs = new URL(raw.replace(/&amp;/g, '&'), base); } catch (e) { continue; }
    if (abs.protocol !== 'http:' && abs.protocol !== 'https:') continue;
    abs.hash = '';
    const k = abs.toString();
    if (!seen.has(k)) { seen.add(k); out.push(k); }
  }
  return out;
}
async function checkLink(url) {
  let r = await follow(url, 'HEAD', 0);
  if (!r.error && [403, 405, 501].includes(r.final.status)) r = await follow(url, 'GET', 4096);
  if (r.error) return { url, error: r.error, hops: r.chain.length };
  return { url, status: r.final.status, final: r.final.url !== url ? r.final.url : null, hops: r.chain.length - 1 };
}
async function pool(items, n, fn) {
  const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }));
  return out;
}

async function verifyTurnstile(token, ip, secret, extraHosts) {
  if (!secret) return { ok: false, why: 'Server is missing its Turnstile secret.' };
  if (!token || typeof token !== 'string' || token.length > 2048) return { ok: false, why: 'Missing human check. Reload the page and try again.' };
  const form = new FormData();
  form.append('secret', secret); form.append('response', token);
  if (ip && ip !== 'unknown') form.append('remoteip', ip);
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
    const j = await r.json();
    if (!j.success) return { ok: false, why: 'Human check failed or expired. Try again.' };
    if (j.hostname && !ALLOWED_HOSTNAMES.concat(extraHosts || []).includes(j.hostname)) return { ok: false, why: 'Human check came from another site.' };
    return { ok: true };
  } catch (e) { return { ok: false, why: 'Could not verify the human check.' }; }
}

export async function handle(req, env = {}) {
  const origin = req.headers.get('origin') || '';
  const allowed = ALLOWED_ORIGINS.includes(origin) ? origin : null;
  const path = new URL(req.url).pathname.replace(/\/+$/, '');
  if (req.method === 'OPTIONS') {
    if (!allowed) return new Response(null, { status: 403 });
    return new Response(null, { status: 204, headers: { 'access-control-allow-origin': allowed, 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', vary: 'Origin' } });
  }
  if (path === '' || path === '/' || path.endsWith('/health')) return json({ ok: true, service: 'toolbench-api' }, 200, allowed);
  if (!path.endsWith('/check')) return json({ error: 'Not found.' }, 404, allowed);
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405, allowed);
  if (!allowed) return json({ error: 'This API only serves tools.samcbarth.com.' }, 403, null);
  const ua = req.headers.get('user-agent') || '';
  if (!ua || BOT_UA.test(ua) || !req.headers.get('accept-language')) return json({ error: 'Automated requests are not allowed.' }, 403, allowed);
  const ip = clientIp(req);
  if (rateLimited(ip)) return json({ error: 'Too many checks. Wait a minute and try again.' }, 429, allowed);

  let body;
  try { body = await req.json(); } catch (e) { return json({ error: 'Send JSON.' }, 400, allowed); }
  const v = await verifyTurnstile(body.token, ip, env.TURNSTILE_SECRET, String(env.EXTRA_TURNSTILE_HOSTNAMES || '').split(',').filter(Boolean));
  if (!v.ok) return json({ error: v.why, turnstile: false }, 403, allowed);

  let target = String(body.url || '').trim();
  if (target && !/^https?:\/\//i.test(target)) target = 'https://' + target;
  if (target.length > 2048) return json({ error: 'URL is too long.' }, 400, allowed);

  const page = await follow(target);
  const out = { url: target, chain: page.chain, error: page.error || null, final: page.final || null };
  if (page.final && body.links) {
    const max = Math.min(MAX_LINKS, Number(env.MAX_LINKS) || MAX_LINKS);
    const links = extractLinks(page.final.html, page.final.url, max);
    out.links = await pool(links, 6, checkLink);
    out.linksCapped = links.length >= max;
  }
  if (Array.isArray(body.extras)) {
    const base = new URL((page.final && page.final.url) || target);
    const paths = { robots: '/robots.txt', sitemap: '/sitemap.xml', llms: '/llms.txt' };
    out.extras = {};
    await Promise.all(body.extras.filter(k => paths[k]).map(async k => {
      const r = await follow(base.origin + paths[k], 'GET', 512 * 1024);
      out.extras[k] = r.error ? { error: r.error } : { url: r.final.url, status: r.final.status, type: r.final.headers['content-type'] || '', text: r.final.html, truncated: r.final.truncated };
    }));
  }
  return json(out, 200, allowed);
}
