(function () {
  'use strict';
  var $ = TB.$, links = [], filter = 'broken';
  function kind(l) { return l.error || l.status >= 400 ? 'broken' : (l.final || (l.status >= 300 && l.status < 400)) ? 'redirect' : 'ok'; }
  function draw() {
    var rows = links.filter(function (l) { return filter === 'all' || kind(l) === filter; });
    $('#bl-tbl').innerHTML = rows.length ? '<table><tr><th>Status</th><th>Link</th><th>Goes to</th></tr>' + rows.map(function (l) { var k = kind(l); return '<tr><td><span class="pill ' + { broken: 'bad', redirect: 'warn', ok: 'good' }[k] + '">' + TB.esc(l.error ? 'error' : String(l.status)) + '</span></td><td style="word-break:break-all"><a href="' + TB.esc(l.url) + '" target="_blank" rel="noopener nofollow">' + TB.esc(l.url) + '</a></td><td style="word-break:break-all">' + TB.esc(l.error || l.final || '') + '</td></tr>'; }).join('') + '</table>' : '<p class="status">Nothing in this view.</p>';
  }
  function render(j) {
    if (!j.final) { TB.status($('#bl-st'), j.error || 'Could not fetch the page.', 'err'); return; }
    links = j.links || [];
    var c = { broken: 0, redirect: 0, ok: 0 }; links.forEach(function (l) { c[kind(l)]++; });
    $('#bl-stats').innerHTML = [[links.length + (j.linksCapped ? '+' : ''), 'Links checked'], [c.broken, 'Broken'], [c.redirect, 'Redirect'], [c.ok, 'OK']].map(function (x) { return '<div class="stat"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('');
    draw();
    TB.status($('#bl-st'), 'Checked ' + j.final.url + (j.linksCapped ? '. Only the first ' + links.length + ' links were checked.' : '.'), 'ok');
  }
  $('#bl-tabs').addEventListener('click', function (e) { var f = e.target.getAttribute('data-f'); if (!f) return; filter = f; TB.$$('#bl-tabs button').forEach(function (b) { b.setAttribute('aria-selected', b === e.target); }); draw(); });
  $('#bl-csv').addEventListener('click', function () { TB.download('link-check.csv', TB.toCSV([['Link', 'Status', 'Result', 'Goes to']].concat(links.map(function (l) { return [l.url, l.error ? '' : l.status, kind(l), l.error || l.final || '']; })))); });

  var q = new URLSearchParams(location.search).get('url'); if (q) $('#bl-url').value = q;
  function go() {
    var u = $('#bl-url').value.trim(); if (!u) { TB.status($('#bl-st'), 'Enter a URL.', 'err'); return; }
    $('#bl-go').disabled = true; TB.status($('#bl-st'), 'Checking you are human, then fetching...');
    TBAPI.check(u, { links: true }).then(function (j) { render(j); }).catch(function (e) { TB.status($('#bl-st'), e.message, 'err'); }).then(function () { $('#bl-go').disabled = false; });
  }
  $('#bl-go').addEventListener('click', go);
  $('#bl-url').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  window.__tbRender = render;
})();
