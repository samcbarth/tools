(function () {
  'use strict';
  var $ = TB.$;
  function run() {
    var doc = new DOMParser().parseFromString($('#hs-in').value, 'text/html');
    var hs = TB.$$('h1,h2,h3,h4,h5,h6', doc.body).map(function (h) { return { l: +h.tagName[1], t: (h.textContent || '').replace(/\s+/g, ' ').trim() }; });
    var iss = [], prev = 0, seen = {}, counts = [0, 0, 0, 0, 0, 0, 0];
    hs.forEach(function (h, i) {
      counts[h.l]++;
      if (prev && h.l > prev + 1) iss.push(['bad', 'Skipped level: H' + h.l + ' "' + (h.t || '(empty)') + '" comes after H' + prev + ' (expected H' + (prev + 1) + ' or higher).']);
      if (!h.t) iss.push(['bad', 'Empty H' + h.l + ' heading (position ' + (i + 1) + ').']);
      if (h.t.length > 70) iss.push(['warn', 'Long H' + h.l + ' (' + h.t.length + ' characters): "' + h.t.slice(0, 60) + '..."']);
      var k = h.t.toLowerCase(); if (k && seen[k]) iss.push(['warn', 'Duplicate heading text: "' + h.t + '".']); seen[k] = 1;
      prev = h.l;
    });
    if (!counts[1]) iss.unshift(['bad', 'No H1. Add one H1 that names the page.']);
    if (counts[1] > 1) iss.unshift(['warn', counts[1] + ' H1 headings. One is cleaner; check whether a logo or site name is marked up as H1.']);
    if (hs.length && hs[0].l !== 1) iss.push(['warn', 'The first heading is H' + hs[0].l + ', not H1.']);
    $('#hs-stats').innerHTML = [1, 2, 3, 4, 5, 6].map(function (l) { return '<div class="stat"><b>' + counts[l] + '</b><span>H' + l + '</span></div>'; }).join('');
    $('#hs-tree').innerHTML = hs.map(function (h) { return '<div style="padding-left:' + (h.l - 1) * 18 + 'px"><span class="pill">H' + h.l + '</span> ' + TB.esc(h.t || '(empty)') + '</div>'; }).join('') || 'No headings found.';
    $('#hs-iss').innerHTML = iss.length ? iss.map(function (x) { return '<li><span class="pill ' + x[0] + '">' + (x[0] === 'bad' ? 'Fix' : 'Check') + '</span> ' + TB.esc(x[1]) + '</li>'; }).join('') : '<li><span class="pill good">Pass</span> No heading problems found.</li>';
  }
  $('#hs-in').addEventListener('input', TB.debounce(run, 150));
  run();
})();
