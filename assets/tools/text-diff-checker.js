(function () {
  'use strict';
  var $ = TB.$, unified = '';
  function lcs(a, b, eq) {
    var n = a.length, m = b.length, i, j, dp = [];
    for (i = 0; i <= n; i++) { dp.push(new Uint32Array(m + 1)); }
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--)
      dp[i][j] = eq(a[i], b[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    var out = []; i = 0; j = 0;
    while (i < n && j < m) {
      if (eq(a[i], b[j])) { out.push(['=', a[i], b[j]]); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { out.push(['-', a[i]]); i++; }
      else { out.push(['+', b[j]]); j++; }
    }
    while (i < n) out.push(['-', a[i++]]);
    while (j < m) out.push(['+', b[j++]]);
    return out;
  }
  function norm(s) {
    if ($('#d-ws').checked) s = s.replace(/\s+/g, ' ').trim();
    if ($('#d-case').checked) s = s.toLowerCase();
    return s;
  }
  function words(a, b) {
    var wa = a.split(/(\s+)/), wb = b.split(/(\s+)/);
    var ops = lcs(wa, wb, function (x, y) { return x === y; });
    var left = '', right = '';
    ops.forEach(function (o) {
      if (o[0] === '=') { left += TB.esc(o[1]); right += TB.esc(o[2]); }
      else if (o[0] === '-') left += '<del>' + TB.esc(o[1]) + '</del>';
      else right += '<ins>' + TB.esc(o[1]) + '</ins>';
    });
    return [left, right];
  }
  function run() {
    var a = $('#d-a').value.replace(/\r\n/g, '\n').split('\n');
    var b = $('#d-b').value.replace(/\r\n/g, '\n').split('\n');
    if (a.length * b.length > 25e6) { TB.status($('#d-stats'), 'Texts are too large to compare here.', 'err'); return; }
    var ops = lcs(a, b, function (x, y) { return norm(x) === norm(y); });
    var html = '', u = [], add = 0, del = 0, same = 0;
    for (var k = 0; k < ops.length; k++) {
      var o = ops[k];
      if (o[0] === '-' && ops[k + 1] && ops[k + 1][0] === '+') {
        var w = words(o[1], ops[k + 1][1]);
        html += '<div class="del">- ' + w[0] + '</div><div class="add">+ ' + w[1] + '</div>';
        u.push('- ' + o[1], '+ ' + ops[k + 1][1]); add++; del++; k++; continue;
      }
      if (o[0] === '=') { html += '<div>  ' + TB.esc(o[2]) + '</div>'; u.push('  ' + o[2]); same++; }
      else if (o[0] === '-') { html += '<div class="del">- ' + TB.esc(o[1]) + '</div>'; u.push('- ' + o[1]); del++; }
      else { html += '<div class="add">+ ' + TB.esc(o[1]) + '</div>'; u.push('+ ' + o[1]); add++; }
    }
    unified = u.join('\n');
    $('#d-out').innerHTML = html;
    $('#d-stats').innerHTML = '<div class="stat"><b>' + add + '</b><span>lines added</span></div><div class="stat"><b>' + del +
      '</b><span>lines removed</span></div><div class="stat"><b>' + same + '</b><span>unchanged</span></div>';
  }
  $('#d-run').addEventListener('click', run);
  $('#d-copy').addEventListener('click', function () { TB.copy(unified, this); });
  ['#d-ws', '#d-case'].forEach(function (s) { $(s).addEventListener('change', run); });
  run();
})();
