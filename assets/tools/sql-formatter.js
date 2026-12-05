(function () {
  'use strict';
  var $ = TB.$;
  function run() {
    var ind = $('#sq-ind').value;
    try { $('#sq-out').value = sqlFormatter.format($('#sq-in').value, { language: $('#sq-lang').value, keywordCase: $('#sq-case').value, tabWidth: ind === 'tab' ? 2 : +ind, useTabs: ind === 'tab' }); TB.status($('#sq-st'), ''); }
    catch (e) { TB.status($('#sq-st'), 'Could not parse: ' + String(e.message).split('\n')[0] + ' Try another dialect.', 'err'); }
  }
  ['#sq-in', '#sq-lang', '#sq-case', '#sq-ind'].forEach(function (s) { $(s).addEventListener('input', TB.debounce(run, 150)); $(s).addEventListener('change', run); });
  $('#sq-copy').addEventListener('click', function () { TB.copy($('#sq-out').value, this); });
  run();
})();
