(function () {
  'use strict';
  var $ = TB.$;

  function doh(name, type) {
    var u1 = 'https://cloudflare-dns.com/dns-query?name=' + encodeURIComponent(name) + '&type=' + type;
    var u2 = 'https://dns.google/resolve?name=' + encodeURIComponent(name) + '&type=' + type;
    function get(u) { return fetch(u, { headers: { accept: 'application/dns-json' } }).then(function (r) { if (!r.ok) throw new Error('DNS ' + r.status); return r.json(); }); }
    return get(u1).catch(function () { return get(u2); }).then(function (j) {
      return (j.Answer || []).filter(function (a) { return a.type === { TXT: 16, MX: 15, CNAME: 5, A: 1 }[type] || type === 'ANY'; })
        .map(function (a) { return type === 'TXT' ? a.data.replace(/^"|"$/g, '').replace(/"\s*"/g, '') : a.data; });
    });
  }
  function cleanDomain(s) { return s.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^.*@/, '').replace(/\/.*$/, '').replace(/\.$/, ''); }

  var SELECTORS = ['google', 'selector1', 'selector2', 'default', 'k1', 'k2', 's1', 's2', 'dkim', 'mail', 'smtp', 'mxvault', 'zoho', 'everlytickey1', 'pm', 'mandrill', 'sendgrid', 'smtpapi'];
  function spfLookups(domain, depth, seen) {
    if (depth > 10 || seen[domain]) return Promise.resolve({ n: 0, err: seen[domain] ? null : 'too deep' });
    seen[domain] = 1;
    return doh(domain, 'TXT').then(function (txt) {
      var rec = txt.filter(function (t) { return /^v=spf1(\s|$)/i.test(t); })[0];
      if (!rec) return { n: 0, err: 'no SPF at ' + domain };
      var terms = rec.split(/\s+/).slice(1), n = 0, subs = [];
      terms.forEach(function (t) {
        var m = t.replace(/^[+\-~?]/, '').toLowerCase();
        if (/^(a|mx|ptr|exists)(:|\/|$)/.test(m)) n++;
        else if (/^include:/.test(m)) { n++; subs.push(m.slice(8)); }
        else if (/^redirect=/.test(m)) { n++; subs.push(m.slice(9)); }
      });
      return Promise.all(subs.map(function (s) { return spfLookups(s, depth + 1, seen); })).then(function (r) { return { n: n + r.reduce(function (a, x) { return a + x.n; }, 0) }; });
    });
  }
  function item(ok, txt, hint) { return '<li><span class="pill ' + (ok === true ? 'good' : ok === 'warn' ? 'warn' : 'bad') + '">' + (ok === true ? 'Pass' : ok === 'warn' ? 'Check' : 'Fix') + '</span> ' + TB.esc(txt) + (hint ? '<br><span class="hint">' + TB.esc(hint) + '</span>' : '') + '</li>'; }
  function run() {
    var d = cleanDomain($('#ea-dom').value), st = $('#ea-st');
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) { TB.status(st, 'Enter a domain like example.com.', 'err'); return; }
    TB.status(st, 'Looking up ' + d + '...');
    $('#ea-list').innerHTML = ''; $('#ea-tbl').innerHTML = ''; $('#ea-stats').innerHTML = '';
    var sel = $('#ea-sel').value.trim().toLowerCase(), sels = sel ? [sel] : SELECTORS;
    Promise.all([
      doh(d, 'TXT'), doh('_dmarc.' + d, 'TXT'), doh(d, 'MX'),
      Promise.all(sels.map(function (s) { var n = s + '._domainkey.' + d; return Promise.all([doh(n, 'TXT'), doh(n, 'CNAME')]).then(function (r) { return { s: s, txt: r[0], cname: r[1] }; }).catch(function () { return { s: s, txt: [], cname: [] }; }); }))
    ]).then(function (r) {
      var txt = r[0], dm = r[1].filter(function (t) { return /^v=DMARC1/i.test(t); }), mx = r[2], dk = r[3].filter(function (x) { return x.txt.some(function (t) { return /p=/.test(t); }) || x.cname.length; });
      var spf = txt.filter(function (t) { return /^v=spf1(\s|$)/i.test(t); });
      var L = [], rows = [];
      return spfLookups(d, 0, {}).then(function (lk) {
        if (!spf.length) L.push(item(false, 'No SPF record', 'Publish a TXT record starting with v=spf1 that lists your sending services. Use the SPF record builder.'));
        else if (spf.length > 1) L.push(item(false, spf.length + ' SPF records', 'A domain must have exactly one SPF record. Merge them into one.'));
        else {
          var s = spf[0], all = (s.match(/[+\-~?]?all\b/) || [''])[0];
          L.push(item(true, 'SPF record found'));
          L.push(item(lk.n <= 10 ? (lk.n >= 8 ? 'warn' : true) : false, 'SPF DNS lookups: ' + lk.n + ' of 10', lk.n > 10 ? 'Over the limit: receivers return a permanent error. Remove unused includes or flatten some to ip4 ranges.' : lk.n >= 8 ? 'Close to the limit. Adding one more service could break SPF.' : ''));
          L.push(item(all === '-all' || all === '~all' ? true : false, 'Ends with ' + (all || 'no all mechanism'), all === '+all' || all === 'all' ? '+all lets anyone send as your domain. Change to ~all or -all.' : !all ? 'Add ~all or -all at the end.' : all === '?all' ? '?all is neutral and gives no protection. Use ~all or -all.' : ''));
          rows.push(['SPF', d, s]);
        }
        if (dk.length) { L.push(item(true, 'DKIM found on selector' + (dk.length > 1 ? 's ' : ' ') + dk.map(function (x) { return x.s; }).join(', '))); dk.forEach(function (x) { rows.push(['DKIM', x.s + '._domainkey.' + d, x.cname.length ? 'CNAME ' + x.cname.join(', ') : x.txt.join(' ').slice(0, 120) + '...']); }); }
        else L.push(item(sel ? false : 'warn', sel ? 'No DKIM key at selector ' + sel : 'No DKIM key on common selectors', 'Find your selector in the s= tag of a DKIM-Signature header and enter it above.'));
        if (!dm.length) L.push(item(false, 'No DMARC record', 'Publish a TXT record at _dmarc.' + d + '. Start with p=none and a rua address, then tighten. Use the DMARC generator.'));
        else {
          var tags = {}; dm[0].split(';').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) tags[kv.slice(0, i).trim().toLowerCase()] = kv.slice(i + 1).trim(); });
          var p = (tags.p || '').toLowerCase();
          L.push(item(p === 'reject' || p === 'quarantine' ? true : 'warn', 'DMARC policy p=' + (p || '?'), p === 'none' ? 'Monitoring only: failing mail is still delivered. Move to quarantine, then reject, once reports show your senders pass.' : ''));
          L.push(item(tags.rua ? true : 'warn', tags.rua ? 'DMARC reports go to ' + tags.rua : 'No rua report address', tags.rua ? '' : 'Add rua=mailto:... so you receive aggregate reports.'));
          if (tags.pct && +tags.pct < 100) L.push(item('warn', 'pct=' + tags.pct, 'The policy applies to only part of failing mail.'));
          rows.push(['DMARC', '_dmarc.' + d, dm[0]]);
        }
        L.push(item(mx.length ? true : 'warn', mx.length ? mx.length + ' MX record' + (mx.length > 1 ? 's' : '') : 'No MX records', mx.length ? '' : 'Without MX the domain cannot receive mail, and some receivers distrust senders that cannot receive replies.'));
        mx.forEach(function (m) { rows.push(['MX', d, m]); });
        $('#ea-list').innerHTML = L.join('');
        var fixes = (L.join('').match(/pill bad/g) || []).length;
        $('#ea-stats').innerHTML = [['SPF', spf.length === 1 ? 'Yes' : 'No'], ['DKIM', dk.length ? 'Yes' : '?'], ['DMARC', dm.length ? 'Yes' : 'No'], ['Fixes', fixes]].map(function (x) { return '<div class="stat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('');
        $('#ea-tbl').innerHTML = '<table><tr><th>Type</th><th>Name</th><th>Value</th></tr>' + rows.map(function (x) { return '<tr><td>' + x[0] + '</td><td>' + TB.esc(x[1]) + '</td><td style="word-break:break-all">' + TB.esc(x[2]) + '</td></tr>'; }).join('') + '</table>';
        TB.status(st, 'Checked ' + d + '.', 'ok');
      });
    }).catch(function (e) { TB.status(st, 'DNS lookup failed: ' + e.message + '. Check the domain or try again.', 'err'); });
  }
  $('#ea-run').addEventListener('click', run);
  $('#ea-dom').addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });
  var q = new URLSearchParams(location.search).get('domain'); if (q) { $('#ea-dom').value = q; }
})();
