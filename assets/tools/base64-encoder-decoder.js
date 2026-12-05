(function () {
  'use strict';
  var $ = TB.$, mode = 'enc', fileB64 = null, fileType = '', lastBytes = null;
  function bytesToB64(bytes) { var s = '', i, CH = 0x8000; for (i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH)); return btoa(s); }
  function urlify(b) { return $('#b-url').checked ? b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : b; }
  function run() {
    var src = $('#b-in').value, st = $('#b-st');
    lastBytes = null;
    if (mode === 'enc') {
      if (fileB64 !== null) {
        $('#b-out').value = $('#b-uri').checked ? 'data:' + (fileType || 'application/octet-stream') + ';base64,' + fileB64 : urlify(fileB64);
        TB.status(st, 'Encoded file, ' + $('#b-out').value.length.toLocaleString() + ' characters.', 'ok'); return;
      }
      $('#b-out').value = urlify(bytesToB64(new TextEncoder().encode(src)));
      TB.status(st, '');
    } else {
      var s = src.trim().replace(/^data:[^,]*,/, '').replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
      while (s.length % 4) s += '=';
      try {
        var bin = atob(s), bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        lastBytes = bytes;
        var txt = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        $('#b-out').value = txt; TB.status(st, 'Decoded ' + bytes.length.toLocaleString() + ' bytes of UTF-8 text.', 'ok');
      } catch (e) {
        if (lastBytes) { $('#b-out').value = ''; TB.status(st, 'Decoded ' + lastBytes.length.toLocaleString() + ' bytes of binary data. Use Download decoded bytes.', 'ok'); }
        else { $('#b-out').value = ''; TB.status(st, 'That is not valid Base64.', 'err'); }
      }
    }
  }
  function setMode(m) { mode = m; $('#b-enc').setAttribute('aria-selected', m === 'enc'); $('#b-dec').setAttribute('aria-selected', m === 'dec'); if (m === 'dec') fileB64 = null; run(); }
  $('#b-enc').addEventListener('click', function () { setMode('enc'); });
  $('#b-dec').addEventListener('click', function () { setMode('dec'); });
  $('#b-in').addEventListener('input', function () { fileB64 = null; run(); });
  ['#b-url', '#b-uri'].forEach(function (s) { $(s).addEventListener('change', run); });
  $('#b-file').addEventListener('change', function () {
    var f = this.files && this.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () { fileB64 = bytesToB64(new Uint8Array(r.result)); fileType = f.type; setMode('enc'); };
    r.readAsArrayBuffer(f);
  });
  $('#b-copy').addEventListener('click', function () { TB.copy($('#b-out').value, this); });
  $('#b-dl').addEventListener('click', function () { if (lastBytes) TB.download('decoded.bin', new Blob([lastBytes])); else TB.status($('#b-st'), 'Switch to Decode and paste Base64 first.', 'err'); });
  run();
})();
