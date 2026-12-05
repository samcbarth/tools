(function () {
  'use strict';
  var $ = TB.$;
  function money(x) { return '$' + (x < 0.01 ? x.toFixed(5) : x < 1 ? x.toFixed(4) : x.toLocaleString(undefined, { maximumFractionDigits: 2 })); }
  function run() {
    var t = $('#tk-in').value;
    if (!window.GPTTok) { TB.status($('#tk-st'), 'Tokenizer is still loading...'); return; }
    var n = window.GPTTok.countTokens(t), w = (t.match(/\S+/g) || []).length;
    $('#tk-stats').innerHTML = [['Tokens (o200k)', n.toLocaleString()], ['Words', w.toLocaleString()], ['Characters', t.length.toLocaleString()], ['Chars per token', n ? (t.length / n).toFixed(2) : '-']]
      .map(function (x) { return '<div class="stat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('');
    var pin = parseFloat($('#tk-pin').value), pout = parseFloat($('#tk-pout').value), o = +$('#tk-out').value || 0, r = +$('#tk-n').value || 0;
    if (isNaN(pin) && isNaN(pout)) { $('#tk-cost').textContent = 'Enter your model\'s prices per million tokens to estimate cost.'; return; }
    var per = n / 1e6 * (pin || 0) + o / 1e6 * (pout || 0);
    $('#tk-cost').textContent = 'About ' + money(per) + ' per request (' + n.toLocaleString() + ' input + ' + o.toLocaleString() + ' output tokens), ' + money(per * r) + ' for ' + r.toLocaleString() + ' requests a month.';
    TB.status($('#tk-st'), '');
  }
  $('#tk-in').addEventListener('input', TB.debounce(run, 100));
  document.addEventListener('input', function (e) { if (e.target.closest('#tool') && e.target.id !== 'tk-in') run(); });
  run();
})();
