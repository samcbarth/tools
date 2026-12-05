(function () {
  'use strict';
  var $ = TB.$;
  function money(x) { return isFinite(x) ? '$' + Math.round(x).toLocaleString() : 'n/a'; }
  function run() {
    var spend = +$('#cl-spend').value, nw = +$('#cl-new').value, arpa = +$('#cl-arpa').value, gm = +$('#cl-gm').value / 100, ch = +$('#cl-churn').value / 100, cap = +$('#cl-cap').value;
    var cac = nw > 0 ? spend / nw : NaN, gp = arpa * gm;
    var life = ch > 0 ? 1 / ch : Infinity; if (cap > 0) life = Math.min(life, cap);
    var ltv = gp * life, ratio = cac > 0 ? ltv / cac : NaN, pay = gp > 0 ? cac / gp : NaN;
    $('#cl-stats').innerHTML = [['CAC', money(cac)], ['LTV (gross profit)', money(ltv)], ['LTV : CAC', isFinite(ratio) ? ratio.toFixed(1) : 'n/a'], ['Payback', isFinite(pay) ? pay.toFixed(1) + ' mo' : 'n/a'], ['Avg lifetime', isFinite(life) ? life.toFixed(1) + ' mo' : 'no cap']]
      .map(function (x) { return '<div class="stat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('');
    var t;
    if (!isFinite(ratio)) t = 'Enter spend, new customers and revenue to see the ratio.';
    else if (ratio < 1) t = 'Each customer costs more to win than they return. Fix pricing, churn or acquisition cost before scaling spend.';
    else if (ratio < 3) t = 'Positive but thin. The common benchmark for subscription businesses is about 3:1. Look at churn and CAC.';
    else if (ratio > 5) t = 'Strong ratio. Above about 5:1 you may be under-investing in growth and could afford more acquisition spend.';
    else t = 'Healthy range (about 3:1 to 5:1).';
    if (isFinite(pay) && pay > 18) t += ' Payback over 18 months ties up a lot of cash.';
    $('#cl-txt').textContent = t;
  }
  document.addEventListener('input', function (e) { if (e.target.closest('#tool')) run(); });
  run();
})();
