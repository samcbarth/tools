(function () {
  'use strict';
  var $ = TB.$;
  function dec(s) { if ($('#ue-plus').checked) s = s.replace(/\+/g, ' '); try { return decodeURIComponent(s); } catch (e) { return null; } }
  function run() {
    var s = $('#ue-in').value, m = $('#ue-mode').value, r;
    if (m === 'comp') r = encodeURIComponent(s);
    else if (m === 'full') r = encodeURI(s);
    else { r = dec(s); if (r === null) r = 'Could not decode: the text has a broken % sequence.'; }
    $('#ue-out').textContent = r;
    var html = '', u = null;
    try { u = new URL(s.trim()); } catch (e) {}
    if (u) {
      var rows = [['Protocol', u.protocol], ['Host', u.host], ['Path', dec(u.pathname) || u.pathname], ['Fragment', u.hash]];
      html = '<label>URL parts</label><div class="table-wrap"><table><tr><th>Part</th><th>Value</th></tr>' +
        rows.filter(function (x) { return x[1]; }).map(function (x) { return '<tr><td>' + x[0] + '</td><td>' + TB.esc(x[1]) + '</td></tr>'; }).join('') + '</table></div>';
      var ps = Array.from(u.searchParams.entries());
      if (ps.length) html += '<label>Query parameters (' + ps.length + ')</label><div class="table-wrap"><table><tr><th>Name</th><th>Decoded value</th></tr>' +
        ps.map(function (p) { return '<tr><td>' + TB.esc(p[0]) + '</td><td>' + TB.esc(p[1]) + '</td></tr>'; }).join('') + '</table></div>';
    }
    $('#ue-parts').innerHTML = html;
  }
  ['#ue-in', '#ue-mode', '#ue-plus'].forEach(function (s) { $(s).addEventListener('input', run); $(s).addEventListener('change', run); });
  $('#ue-copy').addEventListener('click', function () { TB.copy($('#ue-out').textContent, this); });
  run();
})();
