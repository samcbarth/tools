(function () {
  'use strict';
  var $ = TB.$;
  function render(j) {
    var ch = j.chain || [], iss = [];
    $('#rc-tbl').innerHTML = ch.length ? '<table><tr><th>#</th><th>Status</th><th>URL</th><th>Redirects to</th><th>Time</th></tr>' + ch.map(function (c, i) {
      var cls = c.status >= 400 ? 'bad' : c.status >= 300 ? 'warn' : 'good';
      return '<tr><td>' + (i + 1) + '</td><td><span class="pill ' + cls + '">' + c.status + '</span></td><td>' + TB.esc(c.url) + '</td><td>' + TB.esc(c.location || '') + '</td><td>' + c.ms + ' ms</td></tr>';
    }).join('') + '</table>' : '';
    var red = ch.filter(function (c) { return c.status >= 300 && c.status < 400; });
    if (j.error) iss.push(['bad', j.error]);
    if (red.length > 1) iss.push(['warn', red.length + ' redirects in a row. Point the first URL straight at the final one.']);
    red.forEach(function (c) { if (c.status === 302 || c.status === 307) iss.push(['warn', c.status + ' (temporary) at ' + c.url + '. Use 301 if the move is permanent.']); });
    if (ch.length && /^https:/.test(ch[0].url) && j.final && /^http:/.test(j.final.url)) iss.push(['bad', 'Redirects from HTTPS down to HTTP.']);
    if (j.final) {
      var h = j.final.html || '', can = (h.match(/<link[^>]+rel=["']?canonical["']?[^>]*>/i) || [''])[0].match(/href=["']([^"']+)/i);
      if (can && can[1].replace(/\/$/, '') !== j.final.url.replace(/\/$/, '')) iss.push(['warn', 'Canonical tag points to ' + can[1] + ', not the final URL.']);
      if (/<meta[^>]+http-equiv=["']?refresh/i.test(h)) iss.push(['warn', 'The final page has a meta refresh redirect.']);
      if (j.final.status >= 400) iss.push(['bad', 'The final URL returns ' + j.final.status + '.']);
    }
    if (!iss.length) iss.push(['good', red.length ? 'One clean redirect to a working page.' : 'No redirects. The URL loads directly.']);
    $('#rc-iss').innerHTML = iss.map(function (x) { return '<li><span class="pill ' + x[0] + '">' + { good: 'ok', warn: 'warn', bad: 'error' }[x[0]] + '</span> ' + TB.esc(x[1]) + '</li>'; }).join('');
    var total = ch.reduce(function (a, c) { return a + c.ms; }, 0);
    $('#rc-stats').innerHTML = [[red.length, 'Redirects'], [j.final ? j.final.status : '-', 'Final status'], [total + ' ms', 'Total time']].map(function (x) { return '<div class="stat"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('');
    TB.status($('#rc-st'), j.final ? 'Final URL: ' + j.final.url : 'Stopped.', j.final ? 'ok' : 'err');
  }

  var q = new URLSearchParams(location.search).get('url'); if (q) $('#rc-url').value = q;
  function go() {
    var u = $('#rc-url').value.trim(); if (!u) { TB.status($('#rc-st'), 'Enter a URL.', 'err'); return; }
    $('#rc-go').disabled = true; TB.status($('#rc-st'), 'Checking you are human, then fetching...');
    TBAPI.check(u, {}).then(function (j) { render(j); }).catch(function (e) { TB.status($('#rc-st'), e.message, 'err'); }).then(function () { $('#rc-go').disabled = false; });
  }
  $('#rc-go').addEventListener('click', go);
  $('#rc-url').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  window.__tbRender = render;
})();
