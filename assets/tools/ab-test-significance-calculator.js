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

  function pct(x, d) { return (x * 100).toFixed(d == null ? 2 : d) + '%'; }
  function run() {
    var av = +$('#ab-av').value, ac = +$('#ab-ac').value, bv = +$('#ab-bv').value, bc = +$('#ab-bc').value, conf = +$('#ab-conf').value;
    var st = $('#ab-st');
    if (!(av > 0 && bv > 0) || ac < 0 || bc < 0 || ac > av || bc > bv) { $('#ab-stats').innerHTML = ''; $('#ab-verdict').textContent = ''; TB.status(st, 'Conversions must be between 0 and visitors, and visitors above 0.', 'err'); return; }
    var pa = ac / av, pb = bc / bv, p = (ac + bc) / (av + bv);
    var se = Math.sqrt(p * (1 - p) * (1 / av + 1 / bv));
    var z = se ? (pb - pa) / se : 0, pval = 2 * (1 - cdf(Math.abs(z)));
    var seU = Math.sqrt(pa * (1 - pa) / av + pb * (1 - pb) / bv), zc = inv(1 - (1 - conf) / 2);
    var lo = (pb - pa) - zc * seU, hi = (pb - pa) + zc * seU;
    var lift = pa ? (pb - pa) / pa : 0;
    $('#ab-stats').innerHTML = [['A conversion rate', pct(pa)], ['B conversion rate', pct(pb)], ['Relative lift', (lift >= 0 ? '+' : '') + pct(lift, 1)], ['p-value', pval < 0.0001 ? '< 0.0001' : pval.toFixed(4)], ['Confidence', pct(1 - pval, 1)]]
      .map(function (x) { return '<div class="stat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('');
    var sig = pval < 1 - conf, who = pb > pa ? 'B' : 'A';
    $('#ab-verdict').textContent = sig
      ? 'Significant at ' + pct(conf, 0) + '. Version ' + who + ' converts better. The true difference is likely between ' + pct(lo) + ' and ' + pct(hi) + ' (absolute).'
      : 'Not significant at ' + pct(conf, 0) + '. The difference could be noise: the interval for B minus A runs from ' + pct(lo) + ' to ' + pct(hi) + ', which includes zero.';
    var small = Math.min(ac, bc, av - ac, bv - bc) < 10;
    TB.status(st, small ? 'Fewer than 10 conversions (or non-conversions) in a group, so the normal approximation is rough. Collect more data.' : '', small ? 'err' : '');
  }
  document.addEventListener('input', function (e) { if (e.target.closest('#tool')) run(); });
  $('#ab-conf').addEventListener('change', run);
  run();
})();
