(function () {
  'use strict';
  var $ = TB.$, KEY = 'tb-cro-v1';
  var ITEMS = [["Value proposition", "A first-time visitor can tell what this is and who it is for within five seconds", "Ask someone outside the team to describe the page after five seconds."], ["Value proposition", "The main benefit is specific (a number, timeframe or concrete outcome)", "\"Cut reporting from 4 hours to 15 minutes\" beats \"Save time\"."], ["Value proposition", "Copy uses the customer's words, not internal jargon", "Pull phrases from sales calls, reviews and support tickets."], ["Headline", "The headline states the core value, not a slogan", "Clarity over cleverness."], ["Headline", "The headline matches the ad, email or search result that sent the visitor", "Message match keeps people from bouncing."], ["Call to action", "There is one primary action and it is visible without scrolling", "Secondary actions should look secondary."], ["Call to action", "Button text says what the visitor gets (\"Get my report\", \"Start free trial\")", "Avoid \"Submit\", \"Sign up\", \"Learn more\"."], ["Call to action", "The CTA repeats at natural decision points further down", "After proof and after the FAQ are good spots."], ["Trust and proof", "Customer logos, reviews or ratings appear near the first CTA", "Recognizable logos and review counts reduce doubt."], ["Trust and proof", "Testimonials are specific and attributed (name, role, company or photo)", "Generic praise without a name carries little weight."], ["Trust and proof", "At least one result with real numbers (case study snippet)", "One concrete result beats ten features."], ["Objections", "Price or value concerns are answered on the page", "Show pricing or explain how it is set."], ["Objections", "\"Will this work for me?\" is answered (use cases, segments, examples)", ""], ["Objections", "Risk is reduced (free trial, guarantee, cancel anytime) where true", "Only state guarantees you actually offer."], ["Friction", "Forms ask only for what you need now", "Every extra field costs completions. Enrich later."], ["Friction", "The page loads fast on a phone and works one-handed", "Check it on a real phone on mobile data."], ["Friction", "Navigation does not pull visitors away from the main action", "Landing pages often remove the main menu."]];
  var TESTS = { 'Value proposition': 'Test a specific outcome headline against your current one.', 'Headline': 'Test a headline that repeats the ad or email promise word for word.', 'Call to action': 'Test outcome button text ("Get my audit") against action text ("Submit").', 'Trust and proof': 'Test adding a named testimonial with a number beside the first CTA.', 'Objections': 'Test an FAQ block that answers price and fit questions.', 'Friction': 'Test removing optional form fields.' };
  var saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
  var html = '', last = '';
  ITEMS.forEach(function (it, i) {
    if (it[0] !== last) { html += '<h3 style="margin:16px 0 6px">' + TB.esc(it[0]) + '</h3>'; last = it[0]; }
    html += '<label class="check"><input type="checkbox" data-i="' + i + '"' + (saved[i] ? ' checked' : '') + '> ' + TB.esc(it[1]) + '</label>';
  });
  $('#cro-list').innerHTML = html;
  function run() {
    var by = {}, fixes = [], st = {};
    TB.$$('#cro-list input').forEach(function (c) { var i = +c.getAttribute('data-i'), it = ITEMS[i]; st[i] = c.checked; by[it[0]] = by[it[0]] || [0, 0]; by[it[0]][1]++; if (c.checked) by[it[0]][0]++; else fixes.push(it); });
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
    var tot = 0, ok = 0;
    $('#cro-stats').innerHTML = Object.keys(by).map(function (k) { tot += by[k][1]; ok += by[k][0]; return '<div class="stat"><b>' + by[k][0] + '/' + by[k][1] + '</b><span>' + TB.esc(k) + '</span></div>'; }).join('') +
      '<div class="stat"><b>' + Math.round(ok / tot * 100) + '%</b><span>Overall</span></div>';
    var secs = [];
    var txt = fixes.map(function (f, n) { if (secs.indexOf(f[0]) === -1) secs.push(f[0]); return (n + 1) + '. [' + f[0] + '] ' + f[1] + (f[2] ? ' (' + f[2] + ')' : ''); }).join('\n');
    if (secs.length) txt += '\n\nTest ideas:\n' + secs.slice(0, 3).map(function (s) { return '- ' + TESTS[s]; }).join('\n');
    $('#cro-out').value = txt || 'Every item is ticked. Pick your biggest open question and A/B test it.';
  }
  $('#cro-list').addEventListener('change', run);
  $('#cro-copy').addEventListener('click', function () { TB.copy($('#cro-out').value, this); });
  $('#cro-reset').addEventListener('click', function () { TB.$$('#cro-list input').forEach(function (c) { c.checked = false; }); run(); });
  run();
})();
