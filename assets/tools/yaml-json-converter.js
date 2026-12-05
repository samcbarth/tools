(function () {
  'use strict';
  var $ = TB.$, dir = 'y2j';
  function run() {
    var s = $('#yj-in').value, st = $('#yj-st');
    try {
      if (dir === 'y2j') { var docs = jsyaml.loadAll(s); $('#yj-out').value = JSON.stringify(docs.length === 1 ? docs[0] : docs, null, 2); }
      else $('#yj-out').value = jsyaml.dump(JSON.parse(s), { lineWidth: 120, noRefs: true });
      TB.status(st, 'Valid ' + (dir === 'y2j' ? 'YAML' : 'JSON') + '.', 'ok');
    } catch (e) { $('#yj-out').value = ''; TB.status(st, (e.mark ? 'Line ' + (e.mark.line + 1) + ', column ' + (e.mark.column + 1) + ': ' + e.reason : e.message), 'err'); }
  }
  function set(d) { dir = d; $('#yj-y2j').setAttribute('aria-selected', d === 'y2j'); $('#yj-j2y').setAttribute('aria-selected', d === 'j2y'); var o = $('#yj-out').value; if (o) $('#yj-in').value = o; run(); }
  $('#yj-y2j').addEventListener('click', function () { if (dir !== 'y2j') set('y2j'); });
  $('#yj-j2y').addEventListener('click', function () { if (dir !== 'j2y') set('j2y'); });
  $('#yj-in').addEventListener('input', TB.debounce(run, 150));
  $('#yj-copy').addEventListener('click', function () { TB.copy($('#yj-out').value, this); });
  $('#yj-dl').addEventListener('click', function () { TB.download(dir === 'y2j' ? 'converted.json' : 'converted.yaml', $('#yj-out').value); });
  run();
})();
