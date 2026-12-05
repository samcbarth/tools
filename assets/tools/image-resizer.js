(function () {
  'use strict';
  var $ = TB.$, img = null, name = 'image';
  function render() {
    if (!img) return;
    var W = Math.max(1, +$('#ir-w').value || img.width), H = +$('#ir-h').value || Math.round(img.height * W / img.width), cv = $('#ir-cv'), x = cv.getContext('2d');
    cv.width = W; cv.height = H;
    var fill = $('#ir-mode').value === 'fill', s = fill ? Math.max(W / img.width, H / img.height) : Math.min(W / img.width, H / img.height);
    var dw = img.width * s, dh = img.height * s, fx = +$('#ir-fx').value / 100, fy = +$('#ir-fy').value / 100;
    if (!fill || $('#ir-fmt').value === 'image/jpeg') { x.fillStyle = $('#ir-pad').value; x.fillRect(0, 0, W, H); } else x.clearRect(0, 0, W, H);
    x.imageSmoothingQuality = 'high';
    x.drawImage(img, fill ? (W - dw) * fx : (W - dw) / 2, fill ? (H - dh) * fy : (H - dh) / 2, dw, dh);
    TB.status($('#ir-st'), 'Original ' + img.width + ' x ' + img.height + ', output ' + W + ' x ' + H + (s > 1 ? ' (enlarged, may look soft)' : '') + '.', s > 1 ? 'err' : 'ok');
  }
  $('#ir-file').addEventListener('change', function () { var f = this.files[0]; if (!f) return; name = f.name.replace(/\.[^.]+$/, ''); var i = new Image(); i.onload = function () { img = i; render(); }; i.src = URL.createObjectURL(f); });
  $('#ir-pre').addEventListener('change', function () { if (!this.value) return; var p = this.value.split('x'); $('#ir-w').value = p[0]; $('#ir-h').value = p[1]; render(); });
  document.addEventListener('input', function (e) { if (e.target.closest('#tool') && e.target.type !== 'file' && e.target.id !== 'ir-pre') render(); });
  $('#ir-dl').addEventListener('click', function () { if (!img) { TB.status($('#ir-st'), 'Open an image first.', 'err'); return; } var f = $('#ir-fmt').value; $('#ir-cv').toBlob(function (b) { TB.download(name + '-' + $('#ir-cv').width + 'x' + $('#ir-cv').height + '.' + f.split('/')[1].replace('jpeg', 'jpg'), b); }, f, +$('#ir-q').value / 100); });
  window.__tbResizerLoad = function (src) { var i = new Image(); i.onload = function () { img = i; render(); }; i.src = src; };
})();
