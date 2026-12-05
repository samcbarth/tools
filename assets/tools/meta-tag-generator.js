(function () {
  'use strict';
  var $ = TB.$;
  function a(s) { return TB.esc(s); }
  function run() {
    var t = $('#mt-title').value.trim(), d = $('#mt-desc').value.trim().replace(/\s+/g, ' '), u = $('#mt-url').value.trim(), img = $('#mt-img').value.trim(),
      site = $('#mt-site').value.trim(), tw = $('#mt-tw').value.trim(), type = $('#mt-type').value, rob = $('#mt-rob').value;
    var L = ['<meta charset="utf-8">', '<meta name="viewport" content="width=device-width, initial-scale=1">', '<title>' + a(t) + '</title>', '<meta name="description" content="' + a(d) + '">'];
    if (u) L.push('<link rel="canonical" href="' + a(u) + '">');
    if (rob) L.push('<meta name="robots" content="' + rob + '">');
    L.push('', '<!-- Open Graph -->', '<meta property="og:type" content="' + type + '">', '<meta property="og:title" content="' + a(t) + '">', '<meta property="og:description" content="' + a(d) + '">');
    if (u) L.push('<meta property="og:url" content="' + a(u) + '">');
    if (img) L.push('<meta property="og:image" content="' + a(img) + '">', '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">');
    if (site) L.push('<meta property="og:site_name" content="' + a(site) + '">');
    L.push('', '<!-- Twitter / X -->', '<meta name="twitter:card" content="' + (img ? 'summary_large_image' : 'summary') + '">');
    if (tw) L.push('<meta name="twitter:site" content="' + a(tw.charAt(0) === '@' ? tw : '@' + tw) + '">');
    L.push('<meta name="twitter:title" content="' + a(t) + '">', '<meta name="twitter:description" content="' + a(d) + '">');
    if (img) L.push('<meta name="twitter:image" content="' + a(img) + '">');
    $('#mt-out').value = L.join('\n');
    var host = ''; try { host = new URL(u).host + new URL(u).pathname.replace(/\/$/, '').replace(/\//g, ' > '); } catch (e) {}
    $('#mt-serp').innerHTML = '<div class="u">' + a(host || 'example.com') + '</div><div class="t">' + a(t || 'Page title') + '</div><div class="d">' + a(d.length > 158 ? d.slice(0, 155) + '...' : d) + '</div>';
    var w = [];
    if (t.length > 60) w.push('Title is ' + t.length + ' characters; search results may cut it near 60.'); else if (t.length < 20) w.push('Title is short; add the main benefit or keyword.');
    if (d.length > 160) w.push('Description is ' + d.length + ' characters; about 155 to 160 show.'); else if (d.length < 70) w.push('Description is short; aim for 120 to 160 characters.');
    if (u && !/^https:\/\//.test(u)) w.push('Canonical should be an absolute https URL.');
    TB.status($('#mt-st'), w.join(' ') || 'Title ' + t.length + ' and description ' + d.length + ' characters: good lengths.', w.length ? 'err' : 'ok');
  }
  document.addEventListener('input', function (e) { if (e.target.closest('#tool')) run(); });
  document.addEventListener('change', function (e) { if (e.target.closest('#tool')) run(); });
  $('#mt-copy').addEventListener('click', function () { TB.copy($('#mt-out').value, this); });
  run();
})();
