(function () {
  'use strict';
  var $ = TB.$, KEY = 'tb-leadscore-v1', rules = [];
  try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { $('#ls-rules').value = s.r; $('#ls-th').value = s.t; } } catch (e) {}
  function parse() {
    return $('#ls-rules').value.split('\n').map(function (l) { var m = l.match(/^\s*(fit|engagement)\s*,\s*(.+?)\s*,\s*(-?\d+)\s*$/i); return m ? { type: m[1].toLowerCase(), name: m[2], pts: +m[3] } : null; }).filter(Boolean);
  }
  function score() {
    var th = +$('#ls-th').value || 0, f = 0, e = 0;
    TB.$$('#ls-test input').forEach(function (c) { if (c.checked) { var r = rules[+c.getAttribute('data-i')]; if (r.type === 'fit') f += r.pts; else e += r.pts; } });
    var t = f + e; TB.status($('#ls-verdict'), 'Sample lead: fit ' + f + ' + engagement ' + e + ' = ' + t + (t >= th ? ' -> MQL' : ' -> not yet an MQL (' + (th - t) + ' short)'), t >= th ? 'ok' : '');
  }
  function run() {
    var keep = {}; TB.$$('#ls-test input').forEach(function (c) { if (c.checked) keep[c.parentNode.textContent.trim()] = 1; });
    rules = parse(); var th = +$('#ls-th').value || 0;
    try { localStorage.setItem(KEY, JSON.stringify({ r: $('#ls-rules').value, t: th })); } catch (e) {}
    function max(t) { return rules.filter(function (r) { return r.type === t && r.pts > 0; }).reduce(function (a, r) { return a + r.pts; }, 0); }
    var mf = max('fit'), me = max('engagement');
    $('#ls-stats').innerHTML = [[rules.length, 'Criteria'], [mf, 'Max fit'], [me, 'Max engagement'], [mf + me, 'Max total'], [th, 'MQL threshold']].map(function (x) { return '<div class="stat"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('');
    $('#ls-test').innerHTML = rules.map(function (r, i) { var lbl = r.name + ' (' + (r.pts > 0 ? '+' : '') + r.pts + ')'; return '<label class="check"><input type="checkbox" data-i="' + i + '"' + (keep[lbl] ? ' checked' : '') + '> ' + TB.esc(lbl) + '</label>'; }).join('');
    var warn = []; if (th > mf + me) warn.push('Threshold is higher than the maximum possible score, so no one can become an MQL.'); if (mf && me && th <= Math.min(mf, me) / 2) warn.push('Threshold is low: a lead could qualify on a single small signal.');
    function block(t) { return rules.filter(function (r) { return r.type === t; }).map(function (r) { return '  ' + (r.pts > 0 ? '+' : '') + r.pts + '  ' + r.name; }).join('\n'); }
    $('#ls-out').value = 'LEAD SCORING MODEL\n\nFit (who they are):\n' + block('fit') + '\n\nEngagement (what they do):\n' + block('engagement') + '\n\nMQL threshold: ' + th + ' points (max possible ' + (mf + me) + ')\nWhen the score reaches the threshold, set lifecycle stage to Marketing Qualified Lead and notify the owner.' + (warn.length ? '\n\nWarnings:\n- ' + warn.join('\n- ') : '');
    score();
  }
  $('#ls-rules').addEventListener('input', TB.debounce(run, 250));
  $('#ls-th').addEventListener('input', run);
  $('#ls-test').addEventListener('change', score);
  $('#ls-copy').addEventListener('click', function () { TB.copy($('#ls-out').value, this); });
  $('#ls-csv').addEventListener('click', function () { TB.download('lead-scoring-model.csv', TB.toCSV([['Type', 'Criterion', 'Points']].concat(rules.map(function (r) { return [r.type, r.name, r.pts]; })))); });
  run();
})();
