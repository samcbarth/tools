(function () {
  'use strict';
  var $ = TB.$;
  var RULES = [
    ['strict-transport-security', 25, function (v) { var m = /max-age=(\d+)/i.exec(v || ''); return !v ? 'Missing.' : (m && +m[1] >= 15552000 ? '' : 'max-age is under 180 days.'); }, 'max-age=31536000; includeSubDomains'],
    ['content-security-policy', 25, function (v) { return !v ? 'Missing.' : (/unsafe-inline/.test(v) && /script-src/.test(v) ? 'Allows unsafe-inline scripts.' : ''); }, "default-src 'self'; frame-ancestors 'self'"],
    ['x-content-type-options', 15, function (v) { return /nosniff/i.test(v || '') ? '' : 'Missing or not nosniff.'; }, 'nosniff'],
    ['x-frame-options', 15, function (v, all) { return v || /frame-ancestors/i.test(all['content-security-policy'] || '') ? '' : 'Missing (and no CSP frame-ancestors).'; }, 'SAMEORIGIN'],
    ['referrer-policy', 10, function (v) { return !v ? 'Missing.' : (/unsafe-url/.test(v) ? 'unsafe-url leaks full URLs.' : ''); }, 'strict-origin-when-cross-origin'],
    ['permissions-policy', 10, function (v) { return v ? '' : 'Missing.'; }, 'camera=(), microphone=(), geolocation=()']
  ];
  function render(j) {
    if (!j.final) { TB.status($('#sh-st'), j.error || 'Could not fetch the page.', 'err'); return; }
    var h = j.final.headers || {}, score = 0, rows = [];
    RULES.forEach(function (r) { var v = h[r[0]], why = r[2](v, h); if (!why) score += r[1]; rows.push([why ? (v ? 'warn' : 'bad') : 'good', r[0], v || '', why || 'Good.', why ? r[3] : '']); });
    ['server', 'x-powered-by', 'x-aspnet-version'].forEach(function (k) { if (h[k] && /\d/.test(h[k])) { score -= 5; rows.push(['warn', k, h[k], 'Reveals software version.', 'Remove or hide the version']); } });
    score = Math.max(0, Math.min(100, score));
    var grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 55 ? 'C' : score >= 35 ? 'D' : 'F';
    $('#sh-stats').innerHTML = [[grade, 'Grade'], [score + '/100', 'Score'], [j.final.status, 'HTTP status'], [/^https:/.test(j.final.url) ? 'Yes' : 'No', 'HTTPS']].map(function (x) { return '<div class="stat"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('');
    $('#sh-tbl').innerHTML = '<table><tr><th></th><th>Header</th><th>Value</th><th>Finding</th><th>Suggested</th></tr>' + rows.map(function (r) { return '<tr><td><span class="pill ' + r[0] + '">' + { good: 'ok', warn: 'warn', bad: 'missing' }[r[0]] + '</span></td><td class="mono">' + r[1] + '</td><td class="mono" style="word-break:break-all">' + TB.esc(r[2]).slice(0, 300) + '</td><td>' + TB.esc(r[3]) + '</td><td class="mono">' + TB.esc(r[4]) + '</td></tr>'; }).join('') + '</table>';
    $('#sh-all').textContent = Object.keys(h).sort().map(function (k) { return k + ': ' + h[k]; }).join('\n');
    TB.status($('#sh-st'), 'Checked ' + j.final.url, 'ok');
  }

  var q = new URLSearchParams(location.search).get('url'); if (q) $('#sh-url').value = q;
  function go() {
    var u = $('#sh-url').value.trim(); if (!u) { TB.status($('#sh-st'), 'Enter a URL.', 'err'); return; }
    $('#sh-go').disabled = true; TB.status($('#sh-st'), 'Checking you are human, then fetching...');
    TBAPI.check(u, {}).then(function (j) { render(j); }).catch(function (e) { TB.status($('#sh-st'), e.message, 'err'); }).then(function () { $('#sh-go').disabled = false; });
  }
  $('#sh-go').addEventListener('click', go);
  $('#sh-url').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  window.__tbRender = render;
})();
