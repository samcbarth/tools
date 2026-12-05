/* Toolbench backend client. Every call is gated by Cloudflare Turnstile
   (humans only) and goes to the Cloudflare Worker first, then the Vercel
   Function as a fallback. */
(function () {
  'use strict';
  var SITEKEY = '0x4AAAAAAGhf4eu3QNiF7S8T';
  var ENDPOINTS = ['https://toolbench-api.toolbench-api.workers.dev/check', 'https://toolbench-api.vercel.app/api/check'];
  var ready = null, widget = null, pending = null;

  function load() {
    if (ready) return ready;
    ready = new Promise(function (res, rej) {
      if (window.turnstile) return res();
      window.__tbTurnstileLoaded = res;
      var s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__tbTurnstileLoaded';
      s.async = true; s.defer = true;
      s.onerror = function () { ready = null; rej(new Error('Could not load the human check. Disable blockers for this site and reload.')); };
      document.head.appendChild(s);
    });
    return ready;
  }
  function box() {
    var b = document.getElementById('tb-ts');
    if (!b) { b = document.createElement('div'); b.id = 'tb-ts'; b.style.margin = '8px 0'; (document.getElementById('tool') || document.body).appendChild(b); }
    return b;
  }
  function token() {
    return load().then(function () {
      return new Promise(function (res, rej) {
        pending = { res: res, rej: rej };
        if (widget === null) {
          widget = turnstile.render(box(), {
            sitekey: SITEKEY, execution: 'execute', appearance: 'interaction-only', theme: 'dark',
            callback: function (t) { if (pending) { pending.res(t); pending = null; } },
            'error-callback': function () { if (pending) { pending.rej(new Error('Human check failed. Reload the page and try again.')); pending = null; } return true; },
            'expired-callback': function () { try { turnstile.reset(widget); } catch (e) {} }
          });
        } else { try { turnstile.reset(widget); } catch (e) {} }
        turnstile.execute(widget);
      });
    });
  }
  function post(url, body) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 45000);
    return fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: c.signal })
      .then(function (r) { return r.json().catch(function () { return { error: 'Bad response (' + r.status + ').' }; }).then(function (j) { j.__status = r.status; return j; }); })
      .finally(function () { clearTimeout(t); });
  }
  // opts: {links: bool, extras: [...]}. Resolves with the API JSON.
  function check(url, opts) {
    opts = opts || {};
    var i = 0;
    function attempt() {
      return token().then(function (tok) {
        return post(ENDPOINTS[i], { url: url, token: tok, links: !!opts.links, extras: opts.extras || undefined });
      }).then(function (j) {
        if (j.__status >= 500 && i < ENDPOINTS.length - 1) { i++; return attempt(); }
        if (j.__status >= 400) throw new Error(j.error || ('Request failed (' + j.__status + ').'));
        return j;
      }, function (e) {
        if (/human check|blockers/i.test(e.message) || i >= ENDPOINTS.length - 1) throw e;
        i++; return attempt();
      });
    }
    return attempt();
  }

  // Generic "load from URL" row: <div class="tb-urlfetch" data-fill="html:#a,robots:#b" data-click="#btn"></div>
  function fire(el) { ['input', 'change'].forEach(function (t) { el.dispatchEvent(new Event(t, { bubbles: true })); }); }
  function mountFetchers() {
    Array.prototype.forEach.call(document.querySelectorAll('.tb-urlfetch'), function (row, n) {
      var id = 'tbf' + n, fill = (row.getAttribute('data-fill') || '').split(',').map(function (p) { var a = p.split(':'); return { k: a[0], sel: a.slice(1).join(':') }; });
      var extras = fill.map(function (f) { return f.k; }).filter(function (k) { return k === 'robots' || k === 'sitemap' || k === 'llms'; });
      row.innerHTML = '<div class="row"><div style="flex:3"><label for="' + id + '">Load a live page <span class="hint">fetched for you, humans only</span></label><input id="' + id + '" type="url" placeholder="https://example.com/page"></div>' +
        '<div style="flex:0 0 auto;align-self:flex-end"><button class="btn secondary" type="button" id="' + id + 'b">Fetch</button></div></div><div class="status" id="' + id + 's"></div>';
      var inp = document.getElementById(id), btn = document.getElementById(id + 'b'), st = document.getElementById(id + 's');
      var q = new URLSearchParams(location.search).get('url'); if (q) inp.value = q;
      function go() {
        var u = inp.value.trim(); if (!u) { TB.status(st, 'Enter a URL.', 'err'); return; }
        btn.disabled = true; TB.status(st, 'Checking you are human, then fetching...');
        check(u, { extras: extras.length ? extras : undefined }).then(function (j) {
          if (j.error && !j.final && !j.extras) throw new Error(j.error);
          fill.forEach(function (f) {
            var el = document.querySelector(f.sel); if (!el) return;
            var v = f.k === 'html' ? (j.final ? j.final.html : '') : f.k === 'url' ? (j.final ? j.final.url : u) : f.k === 'origin' ? new URL(j.final ? j.final.url : (/^https?:/.test(u) ? u : 'https://' + u)).origin : (j.extras && j.extras[f.k] && j.extras[f.k].text) || '';
            el.value = v; fire(el);
          });
          var c = row.getAttribute('data-click'); if (c) c.split(',').forEach(function (s) { var b = document.querySelector(s); if (b) b.click(); });
          var fin = j.final; TB.status(st, fin ? 'Loaded ' + fin.url + ' (HTTP ' + fin.status + (fin.truncated ? ', first 2 MB' : '') + ').' : 'Loaded.', 'ok');
        }).catch(function (e) { TB.status(st, e.message, 'err'); }).then(function () { btn.disabled = false; });
      }
      btn.addEventListener('click', go);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    });
  }
  window.TBAPI = { check: check, token: token };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountFetchers); else mountFetchers();
})();
