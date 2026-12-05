(function () {
  'use strict';
  var $ = TB.$, head = [], body = [], delim = ',', map = [];
  var P = {
    contacts: [['email', 'Email', 'email,e-mail,email address,e-mail address,work email,business email,mail'], ['firstname', 'First name', 'first,first name,firstname,given name,fname,forename'], ['lastname', 'Last name', 'last,last name,lastname,surname,family name,lname'],
      ['phone', 'Phone number', 'phone,phone number,telephone,tel,work phone,office phone,direct dial'], ['mobilephone', 'Mobile phone number', 'mobile,mobile phone,cell,cell phone,mobile number'], ['company', 'Company name', 'company,company name,org,organization,organisation,account,employer,business'],
      ['jobtitle', 'Job title', 'title,job title,position,role,job,designation'], ['website', 'Website URL', 'website,url,web,site,homepage'], ['address', 'Street address', 'address,street,street address,address 1,address line 1'],
      ['city', 'City', 'city,town'], ['state', 'State/Region', 'state,region,province,county,state/region'], ['zip', 'Postal code', 'zip,zip code,postcode,postal code,post code'], ['country', 'Country/Region', 'country,country/region,nation'],
      ['lifecyclestage', 'Lifecycle stage', 'lifecycle,lifecycle stage,stage'], ['hs_lead_status', 'Lead status', 'lead status,status'], ['industry', 'Industry', 'industry,sector,vertical'], ['hubspot_owner_id', 'Contact owner', 'owner,contact owner,sales rep,rep,account owner']],
    companies: [['name', 'Company name', 'name,company,company name,account,account name,organization,org'], ['domain', 'Company domain name', 'domain,company domain,website domain,domain name'], ['website', 'Website URL', 'website,url,web,homepage'],
      ['phone', 'Phone number', 'phone,phone number,telephone,main phone'], ['address', 'Street address', 'address,street,street address,address 1'], ['city', 'City', 'city,town'], ['state', 'State/Region', 'state,region,province'],
      ['zip', 'Postal code', 'zip,zip code,postcode,postal code'], ['country', 'Country/Region', 'country,country/region'], ['industry', 'Industry', 'industry,sector,vertical'], ['numberofemployees', 'Number of employees', 'employees,number of employees,headcount,employee count,size,company size'],
      ['annualrevenue', 'Annual revenue', 'revenue,annual revenue,arr,turnover'], ['description', 'Description', 'description,about,summary'], ['linkedin_company_page', 'LinkedIn company page', 'linkedin,linkedin url,linkedin company page,linkedin page'], ['hubspot_owner_id', 'Company owner', 'owner,company owner,account owner']],
    deals: [['dealname', 'Deal name', 'deal,deal name,opportunity,opportunity name,name'], ['amount', 'Amount', 'amount,value,deal value,deal amount,price,total'], ['closedate', 'Close date', 'close date,close,expected close,closing date'],
      ['dealstage', 'Deal stage', 'stage,deal stage,status'], ['pipeline', 'Pipeline', 'pipeline'], ['dealtype', 'Deal type', 'type,deal type'], ['hubspot_owner_id', 'Deal owner', 'owner,deal owner,sales rep,rep'], ['description', 'Deal description', 'description,notes']]
  };
  var KEY = { contacts: 'email', companies: 'domain', deals: null };
  function norm(s) { return s.toLowerCase().replace(/[_\-]+/g, ' ').replace(/[^a-z0-9/ ]/g, '').replace(/\s+/g, ' ').trim(); }
  function guess(h, obj) {
    var n = norm(h), best = null;
    P[obj].forEach(function (p) { if (n === p[0] || norm(p[1]) === n || p[2].split(',').indexOf(n) !== -1) best = best || p[0]; });
    if (!best) P[obj].forEach(function (p) { if (!best && p[2].split(',').some(function (a) { return a.length > 3 && n.indexOf(a) !== -1; })) best = p[0]; });
    return best || '';
  }
  function load() {
    var t = $('#im-in').value; delim = TB.detectDelimiter(t);
    var rows = TB.parseCSV(t, delim).filter(function (r) { return r.some(function (c) { return c.trim(); }); });
    head = (rows.shift() || []).map(function (h) { return h.trim(); }); body = rows;
    var obj = $('#im-obj').value; map = head.map(function (h) { return guess(h, obj); });
    draw();
  }
  function draw() {
    var obj = $('#im-obj').value, opts = '<option value="">New property / skip</option>' + P[obj].map(function (p) { return '<option value="' + p[0] + '">' + p[1] + ' (' + p[0] + ')</option>'; }).join('');
    $('#im-tbl').innerHTML = '<table><tr><th>Your column</th><th>Sample</th><th>HubSpot property</th></tr>' + head.map(function (h, i) {
      return '<tr><td>' + TB.esc(h) + '</td><td>' + TB.esc((body[0] || [])[i] || '') + '</td><td><select data-i="' + i + '">' + opts.replace('value="' + map[i] + '"', 'value="' + map[i] + '" selected') + '</select></td></tr>';
    }).join('') + '</table>';
    var iss = [], used = {};
    map.forEach(function (m, i) { if (m) { if (used[m]) iss.push(['bad', 'Two columns map to ' + m + ': "' + used[m] + '" and "' + head[i] + '".']); used[m] = head[i]; } });
    if (KEY[obj] && !used[KEY[obj]]) iss.push(['bad', 'No ' + KEY[obj] + ' column. HubSpot uses ' + KEY[obj] + ' to update existing ' + obj + ' instead of creating duplicates.']);
    var nw = head.filter(function (h, i) { return !map[i]; }); if (nw.length) iss.push(['warn', 'No default match for: ' + nw.join(', ') + '. Create custom properties for these or skip them during import.']);
    if (obj === 'contacts' && used.email) { var ei = map.indexOf('email'), bad = body.filter(function (r) { return r[ei] && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(r[ei].trim()); }).length; if (bad) iss.push(['warn', bad + ' rows have an invalid email. Clean them with the email list cleaner first.']); }
    if (obj === 'deals' && !used.dealstage) iss.push(['warn', 'No deal stage column. HubSpot needs a pipeline and stage for each deal; you can set one default stage during import.']);
    $('#im-iss').innerHTML = iss.length ? iss.map(function (x) { return '<li><span class="pill ' + x[0] + '">' + (x[0] === 'bad' ? 'Fix' : 'Check') + '</span> ' + TB.esc(x[1]) + '</li>'; }).join('') : '<li><span class="pill good">Pass</span> Every column maps to a HubSpot property.</li>';
  }
  $('#im-tbl').addEventListener('change', function (e) { var i = e.target.getAttribute('data-i'); if (i !== null) { map[+i] = e.target.value; draw(); } });
  $('#im-in').addEventListener('input', TB.debounce(load, 200));
  $('#im-obj').addEventListener('change', load);
  TB.fileToTextarea($('#im-file'), $('#im-in'));
  $('#im-dl').addEventListener('click', function () { var h = head.map(function (x, i) { return map[i] || x; }); TB.download('hubspot-import-' + $('#im-obj').value + '.csv', TB.toCSV([h].concat(body)), 'text/csv;charset=utf-8'); });
  $('#im-copy').addEventListener('click', function () { TB.copy(head.map(function (h, i) { return h + ' -> ' + (map[i] || '(new property)'); }).join('\n'), this); });
  load();
})();
