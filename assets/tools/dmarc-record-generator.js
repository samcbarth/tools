(function () {
  'use strict';
  var $ = TB.$;
  function mails(s) { return s.split(',').map(function (x) { return x.trim().replace(/^mailto:/, ''); }).filter(Boolean).map(function (x) { return 'mailto:' + x; }).join(','); }
  function run() {
    var p = $('#dm-p').value, sp = $('#dm-sp').value, pct = +$('#dm-pct').value || 100, rua = mails($('#dm-rua').value), ruf = mails($('#dm-ruf').value), w = [];
    var t = ['v=DMARC1', 'p=' + p];
    if (sp) t.push('sp=' + sp);
    if (pct < 100) t.push('pct=' + pct);
    if (rua) t.push('rua=' + rua); else w.push('No rua address: you will not see who is sending as your domain.');
    if (ruf) t.push('ruf=' + ruf, 'fo=1');
    if ($('#dm-adkim').value === 's') t.push('adkim=s');
    if ($('#dm-aspf').value === 's') t.push('aspf=s');
    $('#dm-out').textContent = t.join('; ');
    [rua, ruf].join(',').split(',').filter(Boolean).forEach(function (m) { if (!/^mailto:[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) w.push(m.replace('mailto:', '') + ' is not a valid email.'); });
    if (p === 'reject' && !rua) w.push('Enforcing without reports is risky: legitimate senders that fail will be blocked silently.');
    TB.status($('#dm-st'), w.join(' ') || 'Valid record.', w.length ? 'err' : 'ok');
    var steps = ['Publish p=none with a rua address and collect reports for two to four weeks.', 'Fix every legitimate sender that fails: add it to SPF and set up DKIM signing with your domain.', 'Move to p=quarantine, optionally with pct=25 then 50 then 100.', 'When reports stay clean, move to p=reject.'];
    var at = p === 'none' ? 0 : p === 'quarantine' ? 2 : 3;
    $('#dm-plan').innerHTML = steps.map(function (s, i) { return '<li' + (i === at ? ' style="font-weight:700"' : '') + '>' + TB.esc(s) + (i === at ? ' (you are here)' : '') + '</li>'; }).join('');
  }
  document.addEventListener('input', function (e) { if (e.target.closest('#tool')) run(); });
  document.addEventListener('change', function (e) { if (e.target.closest('#tool')) run(); });
  $('#dm-copy').addEventListener('click', function () { TB.copy($('#dm-out').textContent, this); });
  run();
})();
