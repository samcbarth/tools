(function () {
  'use strict';
  var $ = TB.$, data = [], shown = [];
  var ALT = true;
  function stars(n) { return n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k' : String(n); }
  function draw() {
    var q = $('#dr-q').value.trim().toLowerCase().split(/\s+/).filter(Boolean), lang = $('#dr-lang').value, srt = $('#dr-sort').value;
    shown = data.filter(function (d) { var hay = (d.name + ' ' + d.desc + ' ' + (d.alt || '') + ' ' + d.lang).toLowerCase(); return (!lang || d.lang === lang) && q.every(function (t) { return hay.indexOf(t) !== -1; }); });
    shown.sort(srt === 'name' ? function (a, b) { return a.name.localeCompare(b.name); } : function (a, b) { return b.stars - a.stars; });
    TB.status($('#dr-st'), shown.length + ' of ' + data.length + ' repos');
    $('#dr-tbl').innerHTML = '<table><tr><th>Repository</th>' + (ALT ? '<th>Replaces</th>' : '') + '<th>What it is</th><th>Language</th><th>Stars</th></tr>' + shown.map(function (d) {
      return '<tr><td><a href="' + d.url + '" rel="noopener" target="_blank">' + TB.esc(d.name) + '</a></td>' + (ALT ? '<td>' + TB.esc(d.alt || 'Self-hosted') + '</td>' : '') + '<td>' + TB.esc(d.desc) + '</td><td>' + TB.esc(d.lang) + '</td><td>' + stars(d.stars) + '</td></tr>';
    }).join('') + '</table>';
  }
  fetch('/assets/data/oss-alternatives.json').then(function (r) { return r.json(); }).then(function (j) {
    data = j.items;
    var langs = {}; data.forEach(function (d) { if (d.lang) langs[d.lang] = (langs[d.lang] || 0) + 1; });
    $('#dr-lang').innerHTML += Object.keys(langs).sort(function (a, b) { return langs[b] - langs[a]; }).map(function (l) { return '<option>' + TB.esc(l) + '</option>'; }).join('');
    draw();
    var u = document.getElementById('dr-updated'); if (u) u.textContent = j.updated;
  }).catch(function () { TB.status($('#dr-st'), 'Could not load the list. Reload the page.', 'err'); });
  $('#dr-q').addEventListener('input', TB.debounce(draw, 100));
  ['#dr-lang', '#dr-sort'].forEach(function (s) { $(s).addEventListener('change', draw); });
  $('#dr-csv').addEventListener('click', function () { TB.download('oss-alternatives.csv', TB.toCSV([['repo', 'url', 'description', 'language', 'stars'].concat(ALT ? ['replaces'] : [])].concat(shown.map(function (d) { return [d.name, d.url, d.desc, d.lang, d.stars].concat(ALT ? [d.alt || ''] : []); }))), 'text/csv;charset=utf-8'); });
})();
