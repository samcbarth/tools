(function () {
  'use strict';
  var $ = TB.$;
  var NAMES = { iss: 'Issuer', sub: 'Subject', aud: 'Audience', exp: 'Expires', nbf: 'Not before', iat: 'Issued at', jti: 'Token id', scope: 'Scopes', scp: 'Scopes' };
  function b64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var bin = atob(s), b = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return new TextDecoder().decode(b); }
  function run() {
    var t = $('#j-in').value.trim().replace(/^Bearer\s+/i, ''), parts = t.split('.'), st = $('#j-st');
    $('#j-h').textContent = ''; $('#j-p').textContent = ''; $('#j-claims').innerHTML = '';
    if (!t) { TB.status(st, 'Paste a token.'); return; }
    if (parts.length < 2) { TB.status(st, 'A JWT has at least two dot-separated parts.', 'err'); return; }
    var h, p;
    try { h = JSON.parse(b64u(parts[0])); p = JSON.parse(b64u(parts[1])); } catch (e) { TB.status(st, 'Could not decode: this does not look like a JWT.', 'err'); return; }
    $('#j-h').textContent = JSON.stringify(h, null, 2);
    $('#j-p').textContent = JSON.stringify(p, null, 2);
    var now = Date.now() / 1000, rows = '';
    Object.keys(p).forEach(function (k) {
      var v = p[k], show = typeof v === 'object' ? JSON.stringify(v) : String(v);
      if (['exp', 'nbf', 'iat', 'auth_time'].indexOf(k) !== -1 && typeof v === 'number') show = new Date(v * 1000).toLocaleString() + ' (' + v + ')';
      rows += '<tr><td><code>' + TB.esc(k) + '</code></td><td>' + TB.esc(NAMES[k] || '') + '</td><td>' + TB.esc(show) + '</td></tr>';
    });
    $('#j-claims').innerHTML = '<label>Claims</label><div class="table-wrap"><table><tr><th>Claim</th><th>Meaning</th><th>Value</th></tr>' + rows + '</table></div>';
    if (typeof p.exp === 'number') {
      var mins = Math.round((p.exp - now) / 60);
      if (mins < 0) TB.status(st, 'Expired ' + Math.abs(mins).toLocaleString() + ' minutes ago. Algorithm: ' + (h.alg || '?') + '. Signature not verified.', 'err');
      else TB.status(st, 'Valid for about ' + mins.toLocaleString() + ' more minutes. Algorithm: ' + (h.alg || '?') + '. Signature not verified.', 'ok');
    } else TB.status(st, 'No exp claim, so this token does not expire by itself. Algorithm: ' + (h.alg || '?') + '.');
    if (h.alg === 'none') TB.status(st, 'Warning: alg is "none", meaning the token is unsigned. Servers should reject it.', 'err');
  }
  $('#j-in').addEventListener('input', run);
  run();
})();
