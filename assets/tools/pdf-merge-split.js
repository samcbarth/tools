(function () {
  'use strict';
  var $ = TB.$, files = [];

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

  function draw() {
    if (!files.length) { $('#pd-list').innerHTML = '<p class="status" style="padding:8px">No files yet.</p>'; return; }
    $('#pd-list').innerHTML = '<table><tr><th>#</th><th>File</th><th>Pages</th><th>Keep pages</th><th></th></tr>' + files.map(function (f, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + TB.esc(f.name) + '</td><td>' + f.pages + '</td><td><input type="text" data-r="' + i + '" value="' + TB.esc(f.range) + '" placeholder="all"></td><td style="white-space:nowrap"><button class="btn ghost" data-up="' + i + '" type="button" aria-label="Move up">&uarr;</button> <button class="btn ghost" data-down="' + i + '" type="button" aria-label="Move down">&darr;</button> <button class="btn ghost" data-del="' + i + '" type="button" aria-label="Remove">&times;</button></td></tr>';
    }).join('') + '</table>';
  }
  function parse(r, n) {
    if (!r.trim()) return Array.from({ length: n }, function (_, i) { return i; });
    var out = [];
    r.split(',').forEach(function (p) { p = p.trim(); if (!p) return; var m = p.match(/^(\d+)?\s*(-)?\s*(\d+)?$/); if (!m) throw new Error('Cannot read range "' + p + '".');
      var a = m[1] ? +m[1] : 1, b = m[2] ? (m[3] ? +m[3] : n) : a; if (a < 1 || b > n || a > b) throw new Error('Range "' + p + '" is outside 1-' + n + '.'); for (var i = a; i <= b; i++) out.push(i - 1); });
    return out;
  }
  $('#pd-f').addEventListener('change', function () {
    var list = Array.from(this.files || []); TB.status($('#pd-st'), 'Reading ' + list.length + ' file(s)...');
    Promise.all(list.map(function (f) { return f.arrayBuffer().then(function (buf) { return PDFLib.PDFDocument.load(buf).then(function (doc) { return { name: f.name, buf: buf, pages: doc.getPageCount(), range: '' }; }); }).catch(function () { return { name: f.name, err: true }; }); }))
      .then(function (r) { var bad = r.filter(function (x) { return x.err; }); files = files.concat(r.filter(function (x) { return !x.err; })); draw(); TB.status($('#pd-st'), bad.length ? 'Could not open: ' + bad.map(function (x) { return x.name; }).join(', ') + ' (encrypted or not a PDF).' : files.length + ' file(s) ready.', bad.length ? 'err' : 'ok'); $('#pd-f').value = ''; });
  });
  $('#pd-list').addEventListener('input', function (e) { var i = e.target.getAttribute('data-r'); if (i !== null) files[+i].range = e.target.value; });
  $('#pd-list').addEventListener('click', function (e) { var t = e.target, i;
    if ((i = t.getAttribute('data-up')) !== null && +i > 0) files.splice(+i - 1, 0, files.splice(+i, 1)[0]);
    else if ((i = t.getAttribute('data-down')) !== null && +i < files.length - 1) files.splice(+i + 1, 0, files.splice(+i, 1)[0]);
    else if ((i = t.getAttribute('data-del')) !== null) files.splice(+i, 1); else return; draw(); });
  $('#pd-clear').addEventListener('click', function () { files = []; draw(); TB.status($('#pd-st'), ''); });
  $('#pd-merge').addEventListener('click', function () {
    if (!files.length) { TB.status($('#pd-st'), 'Add at least one PDF.', 'err'); return; }
    var st = $('#pd-st'); TB.status(st, 'Merging...');
    (async function () {
      var out = await PDFLib.PDFDocument.create(), total = 0;
      for (var f of files) { var src = await PDFLib.PDFDocument.load(f.buf), idx = parse(f.range, f.pages), pages = await out.copyPages(src, idx); pages.forEach(function (p) { out.addPage(p); }); total += idx.length; }
      var bytes = await out.save(); TB.download('merged.pdf', new Blob([bytes], { type: 'application/pdf' })); TB.status(st, 'Merged ' + total + ' pages (' + TB.formatBytes(bytes.length) + ').', 'ok');
    })().catch(function (e) { TB.status(st, e.message, 'err'); });
  });
  $('#pd-split').addEventListener('click', function () {
    if (!files.length) { TB.status($('#pd-st'), 'Add a PDF first.', 'err'); return; }
    var st = $('#pd-st'), f = files[0]; TB.status(st, 'Splitting ' + f.name + '...');
    (async function () {
      var src = await PDFLib.PDFDocument.load(f.buf), idx = parse(f.range, f.pages), out = [], base = f.name.replace(/\.pdf$/i, '');
      for (var i of idx) { var d = await PDFLib.PDFDocument.create(); var pg = await d.copyPages(src, [i]); d.addPage(pg[0]); out.push({ name: base + '-page-' + (i + 1) + '.pdf', data: await d.save() }); }
      TB.download(base + '-pages.zip', zip(out)); TB.status(st, 'Split into ' + out.length + ' PDFs.', 'ok');
    })().catch(function (e) { TB.status(st, e.message, 'err'); });
  });
  window.__tbZip = zip;
})();
