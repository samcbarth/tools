(function () {
  'use strict';
  var $ = TB.$, rows = [];
  function money(n) { return $('#pf-cur').value + Math.round(n).toLocaleString('en-US'); }
  function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function run() {
    var st = {}; $('#pf-stages').value.split('\n').forEach(function (l) { var p = l.split(','); if (p.length >= 2 && p[0].trim()) st[norm(p[0])] = { name: p[0].trim(), p: (+p[1] || 0) / 100, c: /^\s*y/i.test(p[2] || '') }; });
    var t = $('#pf-deals').value, data = TB.parseCSV(t, TB.detectDelimiter(t)).filter(function (r) { return r.join('').trim(); }), head = (data.shift() || []).map(norm);
    function col(re, d) { var i = head.findIndex(function (h) { return re.test(h); }); return i < 0 ? d : i; }
    var ci = { n: col(/name/, 0), a: col(/amount|value/, 1), s: col(/stage/, 2), d: col(/close/, 3) };
    var miss = {}, months = {}, open = 0, wt = 0, commit = 0;
    rows = [];
    data.forEach(function (r) {
      var amt = parseFloat(String(r[ci.a] || '').replace(/[^0-9.\-]/g, '')) || 0, s = st[norm(r[ci.s])], d = new Date(r[ci.d]), m = isNaN(d) ? 'No close date' : d.toISOString().slice(0, 7);
      if (!s) { miss[r[ci.s] || '(blank)'] = 1; return; }
      if (s.p >= 1 || s.p <= 0 && /lost/i.test(s.name)) return;
      var w = amt * s.p; open += amt; wt += w; if (s.c) commit += amt;
      months[m] = months[m] || { n: 0, open: 0, w: 0, c: 0 }; months[m].n++; months[m].open += amt; months[m].w += w; if (s.c) months[m].c += amt;
    });
    var q = +$('#pf-quota').value || 0;
    $('#pf-stats').innerHTML = [[money(wt), 'Weighted forecast'], [money(commit), 'Commit'], [money(open), 'Best case (open pipeline)'], [q ? (open / q).toFixed(1) + 'x' : '-', 'Pipeline coverage'], [q ? Math.round(wt / q * 100) + '%' : '-', 'Weighted vs quota']].map(function (x) { return '<div class="stat"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('');
    var keys = Object.keys(months).sort();
    rows = keys.map(function (k) { return [k, months[k].n, Math.round(months[k].open), Math.round(months[k].w), Math.round(months[k].c)]; });
    $('#pf-month').innerHTML = '<table><tr><th>Close month</th><th>Deals</th><th>Pipeline</th><th>Weighted</th><th>Commit</th></tr>' + rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + money(r[2]) + '</td><td>' + money(r[3]) + '</td><td>' + money(r[4]) + '</td></tr>'; }).join('') + '</table>';
    var mk = Object.keys(miss); TB.status($('#pf-st'), mk.length ? 'Skipped deals in stages with no probability: ' + mk.join(', ') + '. Add them to the stage list.' : data.length + ' deals read.', mk.length ? 'err' : 'ok');
  }
  ['#pf-deals', '#pf-stages', '#pf-quota', '#pf-cur'].forEach(function (s) { $(s).addEventListener('input', TB.debounce(run, 200)); });
  TB.fileToTextarea($('#pf-file'), $('#pf-deals'), run);
  $('#pf-csv').addEventListener('click', function () { TB.download('pipeline-forecast.csv', TB.toCSV([['Close month', 'Deals', 'Pipeline', 'Weighted', 'Commit']].concat(rows))); });
  run();
})();
