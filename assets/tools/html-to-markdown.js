(function () {
  'use strict';
  var $ = TB.$;
  function run() {
    var td = new TurndownService({ headingStyle: $('#h-head').value, codeBlockStyle: $('#h-code').value, bulletListMarker: $('#h-bullet').value });
    td.remove(['script', 'style', 'noscript', 'iframe', 'svg', 'form']);
    td.keep(['table']);
    var src = $('#h-in').value, md = '';
    try { md = td.turndown(src); } catch (e) { TB.status($('#h-stat'), 'Could not parse that HTML.', 'err'); return; }
    $('#h-out').value = md;
    TB.status($('#h-stat'), src.length ? ('HTML ' + src.length.toLocaleString() + ' characters, Markdown ' + md.length.toLocaleString() + ' (' + Math.round(100 - md.length / src.length * 100) + '% shorter).') : '');
  }
  ['#h-in', '#h-head', '#h-code', '#h-bullet'].forEach(function (s) { $(s).addEventListener('input', TB.debounce(run, 150)); $(s).addEventListener('change', run); });
  $('#h-copy').addEventListener('click', function () { TB.copy($('#h-out').value, this); });
  $('#h-dl').addEventListener('click', function () { TB.download('converted.md', $('#h-out').value, 'text/markdown;charset=utf-8'); });
  run();
})();
