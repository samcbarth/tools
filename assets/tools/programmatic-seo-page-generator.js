(function () {
  'use strict';
  var $ = TB.$, pages = [];
  function slugify(s) { return s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function fill(t, row) { return t.replace(/\{\{\s*([\w .-]+?)\s*\}\}/g, function (m, k) { return row.hasOwnProperty(k) ? row[k] : m; }); }
  function words(s) { var o = {}; (s.toLowerCase().match(/[a-z0-9]+/g) || []).forEach(function (w) { o[w] = 1; }); return o; }
  function sim(a, b) { var i = 0, n = 0, k; for (k in a) { n++; if (b[k]) i++; } for (k in b) if (!a[k]) n++; return n ? i / n : 0; }
  function run() {
    var txt = $('#ps-csv').value, rows = TB.parseCSV(txt, TB.detectDelimiter(txt)).filter(function (r) { return r.some(function (c) { return c.trim(); }); });
    var head = (rows.shift() || []).map(function (h) { return h.trim(); }), iss = [];
    pages = rows.map(function (r) { var row = {}; head.forEach(function (h, i) { row[h] = (r[i] || '').trim(); });
      return { title: fill($('#ps-title').value, row), slug: slugify(fill($('#ps-slug').value, row)), meta: fill($('#ps-meta').value, row), body: fill($('#ps-body').value, row) }; });
    var miss = ($('#ps-title').value + $('#ps-slug').value + $('#ps-meta').value + $('#ps-body').value).match(/\{\{\s*([\w .-]+?)\s*\}\}/g) || [];
    miss = miss.map(function (m) { return m.replace(/[{}\s]/g, ''); }).filter(function (k, i, a) { return head.indexOf(k) === -1 && a.indexOf(k) === i; });
    if (miss.length) iss.push(['bad', 'Placeholders with no matching column: ' + miss.join(', ') + '. Columns are: ' + head.join(', ') + '.']);
    var slugs = {}; pages.forEach(function (p) { if (slugs[p.slug]) iss.push(['bad', 'Duplicate slug: ' + p.slug]); slugs[p.slug] = 1; });
    pages.forEach(function (p) { if (p.title.length > 60) iss.push(['warn', 'Title over 60 characters: "' + p.title + '"']); if (p.meta.length > 160) iss.push(['warn', 'Meta description over 160 characters for ' + p.slug]); });
    var ws = pages.map(function (p) { return words(p.body); }), dup = 0;
    for (var i = 0; i < ws.length; i++) for (var j = i + 1; j < ws.length && j < i + 200; j++) if (sim(ws[i], ws[j]) > 0.85) { dup++; if (dup <= 5) iss.push(['warn', 'Near-duplicate bodies: ' + pages[i].slug + ' and ' + pages[j].slug + '. Add unique data per row.']); }
    var avg = pages.length ? Math.round(pages.reduce(function (a, p) { return a + (p.body.match(/\S+/g) || []).length; }, 0) / pages.length) : 0;
    if (avg && avg < 150) iss.push(['warn', 'Average body is ' + avg + ' words. Thin pages rarely rank; add more unique, useful content per row.']);
    $('#ps-stats').innerHTML = [['Pages', pages.length], ['Columns', head.length], ['Avg body words', avg], ['Near duplicates', dup]].map(function (x) { return '<div class="stat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('');
    $('#ps-iss').innerHTML = iss.length ? iss.slice(0, 30).map(function (x) { return '<li><span class="pill ' + x[0] + '">' + (x[0] === 'bad' ? 'Fix' : 'Check') + '</span> ' + TB.esc(x[1]) + '</li>'; }).join('') : '<li><span class="pill good">Pass</span> No problems found.</li>';
    $('#ps-prev').innerHTML = '<table><tr><th>Slug</th><th>Title</th><th>Meta description</th></tr>' + pages.slice(0, 50).map(function (p) { return '<tr><td>/' + TB.esc(p.slug) + '</td><td>' + TB.esc(p.title) + '</td><td>' + TB.esc(p.meta) + '</td></tr>'; }).join('') + '</table>';
  }
  function md(b) { return /<[a-z][\s\S]*>/i.test(b) ? b : b.split(/\n\s*\n/).map(function (blk) { var m = blk.match(/^(#{1,6})\s+(.*)/); return m ? '<h' + m[1].length + '>' + TB.esc(m[2]) + '</h' + m[1].length + '>' + (blk.split('\n').slice(1).join(' ').trim() ? '\n<p>' + TB.esc(blk.split('\n').slice(1).join(' ')) + '</p>' : '') : '<p>' + TB.esc(blk.replace(/\n/g, ' ')) + '</p>'; }).join('\n'); }
  $('#ps-run').addEventListener('click', run);
  TB.fileToTextarea($('#ps-file'), $('#ps-csv'), run);
  $('#ps-csvout').addEventListener('click', function () { run(); TB.download('pages.csv', TB.toCSV([['slug', 'title', 'meta_description', 'body']].concat(pages.map(function (p) { return [p.slug, p.title, p.meta, p.body]; }))), 'text/csv;charset=utf-8'); });
  $('#ps-json').addEventListener('click', function () { run(); TB.download('pages.json', JSON.stringify(pages, null, 1), 'application/json'); });
  $('#ps-html').addEventListener('click', function () { run(); TB.download('pages.html', pages.map(function (p) { return '<!-- /' + p.slug + ' -->\n<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>' + TB.esc(p.title) + '</title><meta name="description" content="' + TB.esc(p.meta) + '"></head>\n<body>\n<h1>' + TB.esc(p.title) + '</h1>\n' + md(p.body) + '\n</body></html>'; }).join('\n\n'), 'text/html;charset=utf-8'); });
  run();
})();
