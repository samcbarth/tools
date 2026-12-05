(function () {
  'use strict';
  var $ = TB.$;
  var TYPES = { pg: { int: 'INTEGER', big: 'BIGINT', dec: 'NUMERIC', date: 'DATE', ts: 'TIMESTAMP', bool: 'BOOLEAN', text: 'TEXT' }, mysql: { int: 'INT', big: 'BIGINT', dec: 'DECIMAL(18,4)', date: 'DATE', ts: 'DATETIME', bool: 'BOOLEAN', text: 'TEXT' }, sqlite: { int: 'INTEGER', big: 'INTEGER', dec: 'REAL', date: 'TEXT', ts: 'TEXT', bool: 'INTEGER', text: 'TEXT' }, mssql: { int: 'INT', big: 'BIGINT', dec: 'DECIMAL(18,4)', date: 'DATE', ts: 'DATETIME2', bool: 'BIT', text: 'NVARCHAR(MAX)' } };
  function qi(s, d) { s = s.trim().replace(/\s+/g, '_'); return d === 'mysql' ? '`' + s.replace(/`/g, '') + '`' : d === 'mssql' ? '[' + s.replace(/[\[\]]/g, '') + ']' : '"' + s.replace(/"/g, '') + '"'; }
  function kind(vals) {
    var v = vals.filter(function (x) { return x !== ''; }); if (!v.length) return 'text';
    if (v.every(function (x) { return /^-?\d+$/.test(x); })) return v.some(function (x) { return Math.abs(+x) > 2147483647; }) ? 'big' : 'int';
    if (v.every(function (x) { return /^-?\d*\.?\d+$/.test(x); })) return 'dec';
    if (v.every(function (x) { return /^(true|false)$/i.test(x); })) return 'bool';
    if (v.every(function (x) { return /^\d{4}-\d{2}-\d{2}$/.test(x); })) return 'date';
    if (v.every(function (x) { return /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?/.test(x); })) return 'ts';
    return 'text';
  }
  function lit(x, k, d) { if (x === '' && $('#cs-null').checked) return 'NULL'; if ((k === 'int' || k === 'big' || k === 'dec') && x !== '') return x; if (k === 'bool' && x !== '') return d === 'pg' || d === 'mysql' ? x.toUpperCase() : (/^true$/i.test(x) ? '1' : '0'); return (d === 'mssql' && k === 'text' ? 'N' : '') + "'" + x.replace(/'/g, "''") + "'"; }
  function run() {
    var t = $('#cs-in').value, rows = TB.parseCSV(t, TB.detectDelimiter(t)).filter(function (r) { return r.some(function (c) { return c.trim(); }); });
    var head = rows.shift() || [], d = $('#cs-dia').value, tbl = qi($('#cs-tbl').value || 'my_table', d), bs = Math.max(1, +$('#cs-batch').value || 500);
    var kinds = head.map(function (_, i) { return kind(rows.map(function (r) { return (r[i] || '').trim(); })); });
    $('#cs-types').innerHTML = '<table><tr>' + head.map(function (h) { return '<th>' + TB.esc(h) + '</th>'; }).join('') + '</tr><tr>' + kinds.map(function (k) { return '<td>' + TYPES[d][k] + '</td>'; }).join('') + '</tr></table>';
    var cols = head.map(function (h) { return qi(h, d); }), out = [];
    if ($('#cs-create').checked) out.push('CREATE TABLE ' + tbl + ' (\n  ' + cols.map(function (c, i) { return c + ' ' + TYPES[d][kinds[i]]; }).join(',\n  ') + '\n);');
    for (var i = 0; i < rows.length; i += bs) out.push('INSERT INTO ' + tbl + ' (' + cols.join(', ') + ') VALUES\n' + rows.slice(i, i + bs).map(function (r) { return '  (' + head.map(function (_, j) { return lit((r[j] || '').trim(), kinds[j], d); }).join(', ') + ')'; }).join(',\n') + ';');
    $('#cs-out').value = out.join('\n\n');
  }
  document.addEventListener('input', TB.debounce(function (e) { if (e.target.closest && e.target.closest('#tool')) run(); }, 150));
  document.addEventListener('change', function (e) { if (e.target.closest('#tool')) run(); });
  TB.fileToTextarea($('#cs-file'), $('#cs-in'), run);
  $('#cs-copy').addEventListener('click', function () { TB.copy($('#cs-out').value, this); });
  $('#cs-dl').addEventListener('click', function () { TB.download(($('#cs-tbl').value || 'table') + '.sql', $('#cs-out').value); });
  run();
})();
