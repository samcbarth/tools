(function () {
  'use strict';
  var $ = TB.$, LC = [["subscriber", "Subscriber"], ["lead", "Lead"], ["marketingqualifiedlead", "Marketing Qualified Lead"], ["salesqualifiedlead", "Sales Qualified Lead"], ["opportunity", "Opportunity"], ["customer", "Customer"], ["evangelist", "Evangelist"], ["other", "Other"]], LS = [["", "(none)"], ["NEW", "New"], ["OPEN", "Open"], ["IN_PROGRESS", "In Progress"], ["OPEN_DEAL", "Open Deal"], ["UNQUALIFIED", "Unqualified"], ["ATTEMPTED_TO_CONTACT", "Attempted to Contact"], ["CONNECTED", "Connected"], ["BAD_TIMING", "Bad Timing"]], map = {};
  var RULES = [
    [/not converted|unqualified|disqualified|junk|spam|lost|dead|invalid/i, 'other', 'UNQUALIFIED'],
    [/closed.?won|won|converted|customer|client|active account|paying/i, 'customer', ''],
    [/partner|vendor|competitor|employee|reseller/i, 'other', ''],
    [/evangelist|advocate|referr|promoter/i, 'evangelist', ''],
    [/proposal|negotiat|contract|demo|opportunity|deal|quote/i, 'opportunity', 'OPEN_DEAL'],
    [/sql|sales.?qualified|qualified|accepted/i, 'salesqualifiedlead', 'CONNECTED'],
    [/mql|marketing.?qualified|hot|engaged/i, 'marketingqualifiedlead', 'OPEN'],
    [/bad.?timing|later|future|on hold/i, 'lead', 'BAD_TIMING'],
    [/not contacted|uncontacted|^new/i, 'lead', 'NEW'],
    [/working|contacted|attempt|call|left/i, 'lead', 'ATTEMPTED_TO_CONTACT'],
    [/connected|talking|conversation|meeting/i, 'lead', 'CONNECTED'],
    [/in.?progress|nurtur/i, 'lead', 'IN_PROGRESS'],
    [/newsletter|subscriber|blog|subscribed/i, 'subscriber', ''],
    [/new|not contacted|open|raw|inbound|lead/i, 'lead', 'NEW']
  ];
  function guess(v) { for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(v)) return [RULES[i][1], RULES[i][2]]; return ['lead', '']; }
  function lbl(list, v) { var f = list.filter(function (x) { return x[0] === v; })[0]; return f ? f[1] : v; }
  function sel(list, v, k, i) { return '<select data-' + k + '="' + i + '">' + list.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === v ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>'; }
  function vals() { var seen = {}; return $('#lm-in').value.split('\n').map(function (s) { return s.trim(); }).filter(function (s) { if (!s || seen[s.toLowerCase()]) return false; seen[s.toLowerCase()] = 1; return true; }); }
  function run() {
    var v = vals();
    v.forEach(function (x) { if (!map[x]) map[x] = guess(x); });
    $('#lm-tbl').innerHTML = '<table><tr><th>Old value</th><th>Lifecycle stage</th><th>Lead status</th></tr>' + v.map(function (x, i) { return '<tr><td>' + TB.esc(x) + '</td><td>' + sel(LC, map[x][0], 'lc', i) + '</td><td>' + sel(LS, map[x][1], 'ls', i) + '</td></tr>'; }).join('') + '</table>';
  }
  function rows() { return vals().map(function (x) { return [x, lbl(LC, map[x][0]), map[x][0], lbl(LS, map[x][1]).replace('(none)', ''), map[x][1]]; }); }
  $('#lm-in').addEventListener('input', TB.debounce(run, 250));
  $('#lm-tbl').addEventListener('change', function (e) { var v = vals(), i = e.target.getAttribute('data-lc'), j = e.target.getAttribute('data-ls'); if (i !== null) map[v[+i]][0] = e.target.value; if (j !== null) map[v[+j]][1] = e.target.value; });
  $('#lm-copy').addEventListener('click', function () { TB.copy(rows().map(function (r) { return r[0] + ' -> ' + r[1] + (r[3] ? ' / ' + r[3] : ''); }).join('\n'), this); });
  $('#lm-csv').addEventListener('click', function () { TB.download('lifecycle-mapping.csv', TB.toCSV([['Old value', 'Lifecycle stage', 'Lifecycle internal value', 'Lead status', 'Lead status internal value']].concat(rows()))); });
  window.__tbLmRows = rows;
  run();
})();
