(function () {
  'use strict';
  var $ = TB.$;
  function run() {
    var html = marked.parse($('#m-in').value, { gfm: $('#m-gfm').checked, breaks: $('#m-br').checked });
    $('#m-out').value = html.trim();
    var safe = html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    $('#m-prev').innerHTML = safe;
  }
  ['#m-in', '#m-gfm', '#m-br'].forEach(function (s) { $(s).addEventListener('input', TB.debounce(run, 120)); $(s).addEventListener('change', run); });
  $('#m-copy').addEventListener('click', function () { TB.copy($('#m-out').value, this); });
  $('#m-dl').addEventListener('click', function () { TB.download('converted.html', $('#m-out').value, 'text/html;charset=utf-8'); });
  run();
})();
