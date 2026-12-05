(function () {
  'use strict';
  var $ = TB.$, rows = [];
  var DEF = {
    contacts: 'email firstname lastname phone mobilephone company jobtitle website address city state zip country lifecyclestage hs_lead_status hubspot_owner_id industry annualrevenue numemployees salutation fax message twitterhandle date_of_birth notes_last_contacted createdate lastmodifieddate hs_object_id associatedcompanyid',
    companies: 'name domain website phone address address2 city state zip country industry numberofemployees annualrevenue description type lifecyclestage hubspot_owner_id linkedin_company_page founded_year timezone createdate hs_lastmodifieddate hs_object_id',
    deals: 'dealname amount closedate dealstage pipeline dealtype hubspot_owner_id description createdate hs_lastmodifieddate hs_object_id hs_priority amount_in_home_currency closed_lost_reason closed_won_reason',
    tickets: 'subject content hs_pipeline hs_pipeline_stage hs_ticket_priority hs_ticket_category hubspot_owner_id source_type createdate hs_lastmodifieddate hs_object_id'
  };
  var WORDS = { '#': ' number ', '%': ' percent ', '&': ' and ', '+': ' plus ', '@': ' at ', '$': ' usd ' };
  function name(label, pre) {
    var s = label.replace(/[#%&+@$]/g, function (c) { return WORDS[c]; }).normalize('NFKD').replace(/[̀-ͯ]/g, '');
    s = s.toLowerCase().replace(/^\s*number of\b/, 'number_of').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/_+/g, '_');
    s = (pre ? pre.toLowerCase().replace(/[^a-z0-9_]/g, '').replace(/_?$/, '_') : '') + s;
    if (/^[0-9_]/.test(s)) s = 'p_' + s.replace(/^_+/, '');
    return s;
  }
  function run() {
    var obj = $('#hp-obj').value, pre = $('#hp-pre').value.trim(), def = DEF[obj].split(' '), seen = {};
    rows = $('#hp-in').value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
      var n = name(l, pre), w = [];
      if (def.indexOf(n) !== -1 || def.indexOf(n.replace(/_/g, '')) !== -1) w.push(['bad', (def.indexOf(n) !== -1 ? n : n.replace(/_/g, '')) + ' already exists on ' + obj + '. Use the default property.']);
      if (/^hs_/.test(n)) w.push(['warn', 'Starts with hs_, which HubSpot reserves for its own properties.']);
      if (seen[n]) w.push(['bad', 'Same internal name as "' + seen[n] + '".']);
      if (n.length > 60) w.push(['warn', 'Long name (' + n.length + ' characters). Shorter names are easier in workflows and code.']);
      if (!w.length) w.push(['good', 'OK']);
      seen[n] = seen[n] || l;
      return { label: l, name: n, w: w };
    });
    $('#hp-tbl').innerHTML = '<table><tr><th>Label</th><th>Internal name</th><th>Check</th></tr>' + rows.map(function (r) {
      return '<tr><td>' + TB.esc(r.label) + '</td><td><code>' + TB.esc(r.name) + '</code></td><td>' + r.w.map(function (x) { return '<span class="pill ' + x[0] + '">' + TB.esc(x[1]) + '</span>'; }).join('<br>') + '</td></tr>';
    }).join('') + '</table>';
  }
  ['#hp-in', '#hp-pre', '#hp-obj'].forEach(function (s) { $(s).addEventListener('input', TB.debounce(run, 120)); $(s).addEventListener('change', run); });
  $('#hp-copy').addEventListener('click', function () { TB.copy(rows.map(function (r) { return r.name; }).join('\n'), this); });
  $('#hp-dl').addEventListener('click', function () {
    var t = $('#hp-type').value, ft = { string: 'text', number: 'number', date: 'date', enumeration: 'select', bool: 'booleancheckbox' }[t];
    TB.download('hubspot-properties-' + $('#hp-obj').value + '.csv', TB.toCSV([['label', 'name', 'type', 'fieldType', 'groupName']].concat(rows.map(function (r) { return [r.label, r.name, t, ft, $('#hp-obj').value.replace(/s$/, '') + 'information']; }))), 'text/csv;charset=utf-8');
  });
  run();
})();
