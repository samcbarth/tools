(function () {
  'use strict';
  var $ = TB.$;

  function erf(x) { var s = x < 0 ? -1 : 1; x = Math.abs(x); var t = 1 / (1 + 0.3275911 * x);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return s * y; }
  function cdf(z) { return 0.5 * (1 + erf(z / Math.SQRT2)); }
  function inv(p) { var a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239],
    b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572],
    c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783],
    d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416], q, r;
    if (p < 0.02425) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > 1 - 0.02425) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    q = p - 0.5; r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }

  function n(p1, lift, conf, pow) {
    var p2 = p1 * (1 + lift), za = inv(1 - (1 - conf) / 2), zb = inv(pow), pb = (p1 + p2) / 2;
    if (p2 >= 1) return Infinity;
    var num = za * Math.sqrt(2 * pb * (1 - pb)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2));
    return Math.ceil(num * num / Math.pow(p2 - p1, 2));
  }
  function fmt(x) { return isFinite(x) ? Math.round(x).toLocaleString() : 'n/a'; }
  function run() {
    var p1 = +$('#ss-base').value / 100, lift = +$('#ss-mde').value / 100, conf = +$('#ss-conf').value, pow = +$('#ss-pow').value;
    var tr = +$('#ss-traffic').value, v = Math.max(2, +$('#ss-var').value || 2);
    if (!(p1 > 0 && p1 < 1 && lift > 0)) { $('#ss-txt').textContent = 'Enter a baseline between 0 and 100% and a lift above 0.'; return; }
    var per = n(p1, lift, conf, pow), total = per * v, days = tr > 0 ? Math.ceil(total / tr) : 0;
    $('#ss-stats').innerHTML = [['Per variant', fmt(per)], ['Total visitors', fmt(total)], ['Days at your traffic', days ? fmt(days) : '-'], ['Target rate for B', (p1 * (1 + lift) * 100).toFixed(2) + '%']]
      .map(function (x) { return '<div class="stat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('');
    $('#ss-txt').textContent = 'Run each of the ' + v + ' versions to ' + fmt(per) + ' visitors before reading the result' + (days ? ', which takes about ' + days + ' days (' + Math.ceil(days / 7) + ' full weeks).' : '.') + (days > 56 ? ' That is long. Consider testing a bolder change so the lift you need to detect is larger.' : '');
    var bases = [0.01, 0.03, 0.05, 0.10], lifts = [0.10, 0.20, 0.50];
    $('#ss-ref').innerHTML = '<table><tr><th>Baseline</th>' + lifts.map(function (l) { return '<th>' + l * 100 + '% lift</th>'; }).join('') + '</tr>' +
      bases.map(function (b) { return '<tr><td>' + b * 100 + '%</td>' + lifts.map(function (l) { return '<td>' + fmt(n(b, l, conf, pow)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
  }
  document.addEventListener('input', function (e) { if (e.target.closest('#tool')) run(); });
  document.addEventListener('change', function (e) { if (e.target.closest('#tool')) run(); });
  run();
})();
