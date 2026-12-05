(function () {
  'use strict';
  var $ = TB.$, mode = 'letter', img = null;

  var CRC = (function () { var t = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) { // [{name, data:Uint8Array}] stored, no compression
    var parts = [], central = [], off = 0, enc = new TextEncoder();
    files.forEach(function (f) {
      var nm = enc.encode(f.name), crc = crc32(f.data), h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint32(14, crc, true); h.setUint32(18, f.data.length, true); h.setUint32(22, f.data.length, true); h.setUint16(26, nm.length, true);
      parts.push(new Uint8Array(h.buffer), nm, f.data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint32(16, crc, true); c.setUint32(20, f.data.length, true); c.setUint32(24, f.data.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), nm);
      off += 30 + nm.length + f.data.length;
    });
    var csize = central.reduce(function (a, x) { return a + x.length; }, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
    return new Blob(parts.concat(central, [new Uint8Array(e.buffer)]), { type: 'application/zip' });
  }

  var SIZES = [16, 32, 48, 180, 192, 512];
  function draw(s) {
    var c = document.createElement('canvas'); c.width = c.height = s; var x = c.getContext('2d'), r = s * (+$('#fv-rad').value / 100);
    x.beginPath(); if (x.roundRect) x.roundRect(0, 0, s, s, r); else x.rect(0, 0, s, s); x.closePath();
    if (mode === 'image' && img) { x.save(); x.clip(); var m = Math.min(img.width, img.height); x.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, s, s); x.restore(); }
    else { x.fillStyle = $('#fv-bg').value; x.fill(); var t = $('#fv-txt').value.trim() || '?'; x.fillStyle = $('#fv-fg').value; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + Math.round(s * (t.length > 1 ? 0.48 : 0.62)) + 'px Inter, Arial, sans-serif'; x.fillText(t, s / 2, s / 2 + s * 0.04); }
    return c;
  }
  function png(c) { return new Promise(function (res) { c.toBlob(function (b) { b.arrayBuffer().then(function (a) { res(new Uint8Array(a)); }); }, 'image/png'); }); }
  function ico(pngs, sizes) {
    var head = 6 + 16 * pngs.length, total = head + pngs.reduce(function (a, p) { return a + p.length; }, 0), b = new Uint8Array(total), v = new DataView(b.buffer), off = head;
    v.setUint16(2, 1, true); v.setUint16(4, pngs.length, true);
    pngs.forEach(function (p, i) { var e = 6 + i * 16; b[e] = sizes[i] % 256; b[e + 1] = sizes[i] % 256; v.setUint16(e + 4, 1, true); v.setUint16(e + 6, 32, true); v.setUint32(e + 8, p.length, true); v.setUint32(e + 12, off, true); b.set(p, off); off += p.length; });
    return b;
  }
  function preview() {
    $('#fv-prev').innerHTML = ''; [16, 32, 48, 180].forEach(function (s) { var c = draw(s); c.style.width = c.style.height = Math.max(s, 16) + 'px'; c.title = s + 'px'; var w = document.createElement('div'); w.style.textAlign = 'center'; w.appendChild(c); w.insertAdjacentHTML('beforeend', '<div class="hint">' + s + 'px</div>'); $('#fv-prev').appendChild(w); });
    var bg = mode === 'letter' ? $('#fv-bg').value : '#ffffff';
    $('#fv-html').value = ['<link rel="icon" href="/favicon.ico" sizes="any">', '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">', '<link rel="apple-touch-icon" href="/apple-touch-icon.png">', '<link rel="manifest" href="/site.webmanifest">', '<meta name="theme-color" content="' + bg + '">'].join('\n');
  }
  function manifest() { var n = $('#fv-name').value || 'My site', bg = mode === 'letter' ? $('#fv-bg').value : '#ffffff'; return JSON.stringify({ name: n, short_name: n.slice(0, 12), icons: [{ src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' }, { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' }], theme_color: bg, background_color: bg, display: 'standalone' }, null, 2); }
  async function build() {
    var p = {}; for (var s of SIZES) p[s] = await png(draw(s));
    var enc = new TextEncoder();
    return [{ name: 'favicon.ico', data: ico([p[16], p[32], p[48]], [16, 32, 48]) }, { name: 'favicon-16x16.png', data: p[16] }, { name: 'favicon-32x32.png', data: p[32] }, { name: 'apple-touch-icon.png', data: p[180] }, { name: 'android-chrome-192x192.png', data: p[192] }, { name: 'android-chrome-512x512.png', data: p[512] }, { name: 'site.webmanifest', data: enc.encode(manifest()) }, { name: 'favicon-tags.html', data: enc.encode($('#fv-html').value) }];
  }
  function setMode(m) { mode = m; $('#fv-tl').setAttribute('aria-selected', m === 'letter'); $('#fv-ti').setAttribute('aria-selected', m === 'image'); $('#fv-letter').hidden = m !== 'letter'; $('#fv-image').hidden = m !== 'image'; preview(); }
  $('#fv-tl').addEventListener('click', function () { setMode('letter'); });
  $('#fv-ti').addEventListener('click', function () { setMode('image'); });
  $('#fv-file').addEventListener('change', function () { var f = this.files[0]; if (!f) return; var i = new Image(); i.onload = function () { img = i; if (i.width !== i.height) TB.status($('#fv-st'), 'Image is not square; the center was cropped.'); preview(); }; i.src = URL.createObjectURL(f); });
  document.addEventListener('input', function (e) { if (e.target.closest('#tool') && e.target.type !== 'file') preview(); });
  $('#fv-copy').addEventListener('click', function () { TB.copy($('#fv-html').value, this); });
  $('#fv-zip').addEventListener('click', function () { build().then(function (f) { TB.download('favicons.zip', zip(f)); TB.status($('#fv-st'), 'Zip with ' + f.length + ' files downloaded.', 'ok'); }); });
  window.__tbFavicon = build;
  preview();
})();
