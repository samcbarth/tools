(function () {
  'use strict';
  var $ = TB.$;
  var S = [["Google Workspace", "include:_spf.google.com"], ["Microsoft 365", "include:spf.protection.outlook.com"], ["Zoho Mail", "include:zoho.com"], ["Amazon SES", "include:amazonses.com"], ["SendGrid", "include:sendgrid.net"], ["Mailgun", "include:mailgun.org"], ["Mailchimp / Mandrill", "include:servers.mcsv.net"], ["Salesforce", "include:_spf.salesforce.com"], ["Zendesk", "include:mail.zendesk.com"], ["Freshdesk", "include:email.freshdesk.com"], ["Postmark", "include:spf.mtasv.net"], ["Brevo (Sendinblue)", "include:spf.brevo.com"]];
  $('#sb-svc').innerHTML = S.map(function (s, i) { return '<label class="check"><input type="checkbox" data-i="' + i + '"' + (i === 0 ? ' checked' : '') + '> ' + TB.esc(s[0]) + '</label>'; }).join('');
  function run() {
    var parts = ['v=spf1'], lookups = 0, w = [];
    if ($('#sb-mx').checked) { parts.push('mx'); lookups++; }
    TB.$$('#sb-svc input:checked').forEach(function (c) { parts.push(S[+c.getAttribute('data-i')][1]); lookups++; });
    $('#sb-inc').value.split(',').map(function (s) { return s.trim().replace(/^include:/, ''); }).filter(Boolean).forEach(function (d) { parts.push('include:' + d); lookups++; });
    $('#sb-ip').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (ip) {
      if (/^\d{1,3}(\.\d{1,3}){3}(\/\d{1,2})?$/.test(ip)) parts.push('ip4:' + ip); else if (/:/.test(ip)) parts.push('ip6:' + ip); else w.push('"' + ip + '" is not an IP address.');
    });
    parts.push($('#sb-all').value);
    var rec = parts.join(' ');
    $('#sb-out').textContent = rec;
    if (parts.length === 2) w.push('No senders listed: this record says nobody may send email for the domain.');
    if (rec.length > 255) w.push('Over 255 characters: most DNS hosts split it into quoted strings automatically; check yours.');
    TB.status($('#sb-st'), 'Direct lookups: ' + lookups + ' (includes can add more inside them; the limit is 10 in total). ' + w.join(' '), w.length || lookups > 8 ? 'err' : 'ok');
  }
  document.addEventListener('input', function (e) { if (e.target.closest('#tool')) run(); });
  document.addEventListener('change', function (e) { if (e.target.closest('#tool')) run(); });
  $('#sb-copy').addEventListener('click', function () { TB.copy($('#sb-out').textContent, this); });
  run();
})();
