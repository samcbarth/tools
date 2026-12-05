(function () {
  'use strict';
  var $ = TB.$;
  function unfold(t) { return t.replace(/\r\n/g, '\n').replace(/\n[ \t]+/g, ' '); }
  function headers(t) { var o = []; unfold(t).split('\n').forEach(function (l) { var m = l.match(/^([\w-]+):\s*(.*)$/); if (m) o.push([m[1].toLowerCase(), m[2]]); }); return o; }
  function get(h, k) { var r = h.filter(function (x) { return x[0] === k; }); return r.length ? r[0][1] : ''; }
  function dom(s) { var m = (s || '').match(/@([\w.-]+)/); return m ? m[1].toLowerCase() : ''; }
  function org(d) { var p = d.split('.'); return p.slice(-2).join('.'); }
  function fmt(s) { return s < 0 ? s + ' s' : s < 120 ? s + ' s' : Math.round(s / 60) + ' min'; }
  function run() {
    var h = headers($('#eh-in').value);
    var rec = h.filter(function (x) { return x[0] === 'received'; }).map(function (x) { return x[1]; }).reverse();
    var hops = rec.map(function (r) {
      var from = (r.match(/from\s+([^\s;()]+)/i) || [])[1] || '', by = (r.match(/by\s+([^\s;()]+)/i) || [])[1] || '', ip = (r.match(/\[([0-9a-f.:]+)\]/i) || [])[1] || '';
      var ds = r.split(';').pop().trim(), d = new Date(ds.replace(/\s*\(.*\)\s*$/, ''));
      return { from: from, by: by, ip: ip, with: (r.match(/with\s+(\w+)/i) || [])[1] || '', t: isNaN(d) ? null : d };
    });
    var total = 0;
    $('#eh-hops').innerHTML = hops.length ? '<table><tr><th>#</th><th>From</th><th>By</th><th>Protocol</th><th>Time</th><th>Delay</th></tr>' + hops.map(function (x, i) {
      var dl = i && x.t && hops[i - 1].t ? Math.round((x.t - hops[i - 1].t) / 1000) : null; if (dl > 0) total += dl;
      return '<tr><td>' + (i + 1) + '</td><td>' + TB.esc(x.from) + (x.ip ? '<br><span class="hint">' + x.ip + '</span>' : '') + '</td><td>' + TB.esc(x.by) + '</td><td>' + TB.esc(x.with) + '</td><td>' + (x.t ? x.t.toLocaleString() : '?') + '</td><td>' + (dl === null ? '' : '<span class="pill ' + (dl > 300 ? 'bad' : dl > 60 ? 'warn' : '') + '">' + fmt(dl) + '</span>') + '</td></tr>';
    }).join('') + '</table>' : '<p class="status">No Received headers found. Paste the full raw headers.</p>';
    var ar = h.filter(function (x) { return x[0] === 'authentication-results' || x[0] === 'arc-authentication-results'; }).map(function (x) { return x[1]; }).join(' ');
    function res(k) { var m = ar.match(new RegExp('\\b' + k + '=(\\w+)', 'i')); return m ? m[1].toLowerCase() : ''; }
    var spf = res('spf'), dkim = res('dkim'), dmarc = res('dmarc');
    var from = get(h, 'from'), rp = get(h, 'return-path'), fd = dom(from), rd = dom(rp) || ((ar.match(/smtp\.mailfrom=[^@\s]*@?([\w.-]+)/i) || [])[1] || '').toLowerCase();
    var dd = ((ar.match(/header\.(?:i|d)=@?([\w.-]+)/i) || [])[1] || (get(h, 'dkim-signature').match(/\bd=([\w.-]+)/) || [])[1] || '').toLowerCase();
    function it(ok, t, hint) { return '<li><span class="pill ' + (ok === true ? 'good' : ok === null ? 'warn' : 'bad') + '">' + (ok === true ? 'Pass' : ok === null ? 'Info' : 'Fail') + '</span> ' + TB.esc(t) + (hint ? '<br><span class="hint">' + TB.esc(hint) + '</span>' : '') + '</li>'; }
    var S = [];
    S.push(it(spf ? spf === 'pass' : null, 'SPF: ' + (spf || 'not found'), spf && spf !== 'pass' ? 'The sending server is not listed in the SPF record of ' + (rd || 'the Return-Path domain') + '.' : ''));
    S.push(it(dkim ? dkim === 'pass' : null, 'DKIM: ' + (dkim || 'not found') + (dd ? ' (d=' + dd + ')' : ''), dkim && dkim !== 'pass' ? 'Signature missing or broken; set up DKIM in the sending service.' : ''));
    S.push(it(dmarc ? dmarc === 'pass' : null, 'DMARC: ' + (dmarc || 'not found'), dmarc && dmarc !== 'pass' ? 'Neither SPF nor DKIM passed for a domain aligned with the From address.' : ''));
    if (fd) {
      S.push(it(!rd || org(rd) === org(fd), 'From ' + fd + ' vs Return-Path ' + (rd || '?'), rd && org(rd) !== org(fd) ? 'SPF cannot align for DMARC: the bounce domain belongs to someone else. Set up a custom return-path or rely on DKIM.' : ''));
      S.push(it(!dd || org(dd) === org(fd), 'From ' + fd + ' vs DKIM d=' + (dd || '?'), dd && org(dd) !== org(fd) ? 'DKIM signs with the provider\'s domain. Authenticate your own domain in the sending tool.' : ''));
    }
    $('#eh-sum').innerHTML = S.join('');
    $('#eh-stats').innerHTML = [['Hops', hops.length], ['Total delay', fmt(total)], ['From', fd || '?'], ['Subject', TB.esc(get(h, 'subject')).slice(0, 40) || '?']].map(function (x) { return '<div class="stat"><b style="font-size:1.1rem">' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('');
  }
  $('#eh-in').addEventListener('input', TB.debounce(run, 200));
  run();
})();
