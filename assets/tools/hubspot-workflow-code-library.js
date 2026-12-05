(function () {
  'use strict';
  var $ = TB.$, data = [];
  function draw() {
    var q = $('#wc-q').value.trim().toLowerCase().split(/\s+/).filter(Boolean), lang = $('#wc-lang').value;
    var hits = data.filter(function (d) { var hay = (d.title + ' ' + d.desc + ' ' + d.file + ' ' + d.code).toLowerCase(); return (!lang || d.lang === lang) && q.every(function (t) { return hay.indexOf(t) !== -1; }); });
    TB.status($('#wc-st'), hits.length + ' of ' + data.length + ' samples');
    $('#wc-list').innerHTML = hits.map(function (d, i) {
      return '<details class="wc-item"><summary>' + TB.esc(d.title) + ' <span class="pill">' + d.lang + '</span></summary><p>' + TB.esc(d.desc || 'No description in the file; read the code comments.') + '</p>' +
        '<div class="btns"><button class="btn" type="button" data-copy="' + data.indexOf(d) + '">Copy code</button><a class="btn secondary" href="' + d.url + '" rel="noopener" target="_blank">View on GitHub</a></div><pre><code>' + TB.esc(d.code) + '</code></pre></details>';
    }).join('');
  }
  $('#wc-list').addEventListener('click', function (e) { var i = e.target.getAttribute('data-copy'); if (i !== null) TB.copy(data[+i].code, e.target); });
  $('#wc-q').addEventListener('input', TB.debounce(draw, 120));
  $('#wc-lang').addEventListener('change', draw);
  fetch('/assets/data/hubspot-workflow-code.json').then(function (r) { return r.json(); }).then(function (j) { data = j.items; draw(); })
    .catch(function () { TB.status($('#wc-st'), 'Could not load the samples. Reload the page.', 'err'); });
})();
