(function () {
  'use strict';
  var $ = TB.$, KEY = 'tb-sig-v1', F = ['name', 'title', 'co', 'phone', 'email', 'web', 'li', 'meet', 'img', 'lay', 'col', 'dis'];
  try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) F.forEach(function (k) { if (s[k] != null) $('#sg-' + k).value = s[k]; }); } catch (e) {}
  function v(k) { return $('#sg-' + k).value.trim(); }
  function url(u) { return /^https?:\/\//i.test(u) ? u : ''; }
  function a(href, text, c) { return '<a href="' + TB.esc(href) + '" style="color:' + c + ';text-decoration:none">' + TB.esc(text) + '</a>'; }
  function build() {
    var c = v('col'), ff = 'font-family:Arial,Helvetica,sans-serif;', lines = [], links = [];
    if (v('phone')) lines.push(a('tel:' + v('phone').replace(/[^+\d]/g, ''), v('phone'), '#444'));
    if (v('email')) lines.push(a('mailto:' + v('email'), v('email'), '#444'));
    if (url(v('web'))) lines.push(a(v('web'), v('web').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), c));
    if (url(v('li'))) links.push(a(v('li'), 'LinkedIn', c));
    var head = '<div style="' + ff + 'font-size:16px;font-weight:bold;color:#111">' + TB.esc(v('name')) + '</div>' + '<div style="' + ff + 'font-size:13px;color:#555">' + TB.esc([v('title'), v('co')].filter(Boolean).join(', ')) + '</div>';
    var body = '<div style="' + ff + 'font-size:13px;color:#444;line-height:1.6;margin-top:6px">' + lines.join(' &nbsp;|&nbsp; ') + (links.length ? '<br>' + links.join(' &nbsp;|&nbsp; ') : '') + '</div>';
    var btn = url(v('meet')) ? '<table cellpadding="0" cellspacing="0" border="0" style="margin-top:10px"><tr><td style="background:' + c + ';border-radius:4px;padding:7px 14px"><a href="' + TB.esc(v('meet')) + '" style="' + ff + 'font-size:13px;color:#ffffff;text-decoration:none;font-weight:bold">Book a meeting</a></td></tr></table>' : '';
    var img = url(v('img')) ? '<img src="' + TB.esc(v('img')) + '" width="80" height="80" alt="' + TB.esc(v('name')) + '" style="display:block;border-radius:40px;width:80px;height:80px">' : '';
    var dis = v('dis') ? '<div style="' + ff + 'font-size:11px;color:#888;margin-top:10px;max-width:480px">' + TB.esc(v('dis')) + '</div>' : '';
    var lay = v('lay'), html;
    if (lay === 'side') html = '<table cellpadding="0" cellspacing="0" border="0"><tr>' + (img ? '<td valign="top" style="padding-right:14px">' + img + '</td>' : '') + '<td valign="top" style="border-left:3px solid ' + c + ';padding-left:14px">' + head + body + btn + '</td></tr></table>';
    else if (lay === 'stack') html = '<table cellpadding="0" cellspacing="0" border="0"><tr><td>' + (img ? img.replace('display:block', 'display:block;margin-bottom:8px') : '') + head + '<div style="height:2px;background:' + c + ';width:60px;margin:8px 0"></div>' + body + btn + '</td></tr></table>';
    else html = '<div style="' + ff + 'font-size:13px;color:#444;line-height:1.5">' + '<b style="color:#111">' + TB.esc(v('name')) + '</b><br>' + TB.esc([v('title'), v('co')].filter(Boolean).join(', ')) + '<br>' + lines.concat(links).join(' | ') + (url(v('meet')) ? '<br>' + a(v('meet'), 'Book a meeting', c) : '') + '</div>';
    return html + dis;
  }
  function run() {
    var s = {}; F.forEach(function (k) { s[k] = $('#sg-' + k).value; }); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
    $('#sg-prev').innerHTML = build();
    var bad = ['web', 'li', 'meet', 'img'].filter(function (k) { return v(k) && !url(v(k)); });
    TB.status($('#sg-st'), bad.length ? 'Links must start with https:// (check ' + bad.join(', ') + ').' : '', bad.length ? 'err' : '');
  }
  document.addEventListener('input', function (e) { if (e.target.id && e.target.id.indexOf('sg-') === 0) run(); });
  $('#sg-html').addEventListener('click', function () { TB.copy(build(), this); });
  $('#sg-rich').addEventListener('click', function () {
    var h = build(), btn = this;
    if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([h], { type: 'text/html' }), 'text/plain': new Blob([$('#sg-prev').innerText], { type: 'text/plain' }) })]).then(function () { TB.status($('#sg-st'), 'Copied. Paste into your email signature settings.', 'ok'); }, function () { sel(); });
    else sel();
    function sel() { var r = document.createRange(); r.selectNodeContents($('#sg-prev')); var s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('copy'); s.removeAllRanges(); TB.status($('#sg-st'), 'Copied. Paste into your email signature settings.', 'ok'); }
  });
  window.__tbSig = build;
  run();
})();
