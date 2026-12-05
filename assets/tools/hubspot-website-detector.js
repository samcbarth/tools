(function () {
  'use strict';
  var $ = TB.$;
  var HS = [
    ['Tracking code', /js(?:-[a-z0-9]+)?\.hs-scripts\.com\/(\d+)\.js/i, 'Loads analytics, forms and chat for the portal.'],
    ['Analytics script', /js\.hs-analytics\.net(?:\/analytics\/\d+\/(\d+)\.js)?/i, 'HubSpot analytics loader.'],
    ['HubSpot forms', /js(?:-[a-z0-9]+)?\.hsforms\.net|hbspt\.forms\.create|hs-form-frame/i, 'Forms embedded from HubSpot.'],
    ['Chat (Conversations)', /js(?:-[a-z0-9]+)?\.usemessages\.com|conversations-embed/i, ''],
    ['Cookie banner', /js(?:-[a-z0-9]+)?\.hs-banner\.com(?:\/v2\/(\d+))?|hs-banner/i, ''],
    ['Meetings embed', /meetings(?:-[a-z0-9]+)?\.hubspot\.com\/|MeetingsEmbedCode/i, ''],
    ['CTA', /no-cache\.hubspot\.com\/cta|hs-cta|js\.hscta\.(?:net|com)/i, ''],
    ['HubSpot file hosting', /\/hubfs\/|hubspotusercontent|cdn2\.hubspot\.net/i, 'Images or files served from HubSpot.'],
    ['Lead flows / popups', /js\.hsleadflows\.net|hs-popups/i, '']
  ];
  var OTHER = [
    ['Google Analytics 4', /gtag\/js\?id=G-|['"]G-[A-Z0-9]{6,}['"]/], ['Google Tag Manager', /googletagmanager\.com\/gtm\.js|GTM-[A-Z0-9]{4,}/], ['Google Ads', /AW-\d{6,}|googleadservices/],
    ['Meta pixel', /connect\.facebook\.net\/[^"']*fbevents\.js|fbq\(/], ['LinkedIn Insight', /snap\.licdn\.com|_linkedin_partner_id/], ['Microsoft Clarity', /clarity\.ms/], ['Hotjar', /static\.hotjar\.com|hotjar/i],
    ['Salesforce Pardot / Account Engagement', /pi\.pardot\.com|pardot\.com\/pd\.js|piAId/], ['Marketo', /munchkin\.marketo\.net|mktoForms/], ['ActiveCampaign', /activehosted\.com|trackcmp\.net/], ['Mailchimp', /chimpstatic\.com|list-manage\.com/], ['Klaviyo', /klaviyo\.com/], ['Salesforce web-to-lead', /webto\.salesforce\.com/],
    ['Intercom', /widget\.intercom\.io|intercomSettings/], ['Drift', /js\.driftt\.com|drift\.com\/include/], ['Zendesk', /static\.zdassets\.com/], ['Calendly', /assets\.calendly\.com/], ['Segment', /cdn\.segment\.com/], ['Zoominfo', /ws\.zoominfo\.com|zi-scripts/],
    ['WordPress', /\/wp-content\/|\/wp-includes\//], ['Webflow', /webflow\.(?:js|com)|data-wf-page/], ['Wix', /static\.wixstatic\.com|wix\.com/], ['Squarespace', /squarespace\.com|static1\.squarespace/], ['Shopify', /cdn\.shopify\.com|Shopify\.theme/], ['Framer', /framerusercontent|framer\.com\/m\//], ['Drupal', /Drupal\.settings|\/sites\/default\/files\//],
    ['Cloudflare', /cdn-cgi\/|__cf_bm/]
  ];
  function tbl(rows, head) { return rows.length ? '<table><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr>' + rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>' : '<p class="status">None found in the page HTML.</p>'; }
  function render(j) {
    if (!j.final) { TB.status($('#hd-st'), j.error || 'Could not fetch the page.', 'err'); return; }
    var h = j.final.html, hd = j.final.headers || {}, hs = [], ids = {}, other = [];
    HS.forEach(function (d) { var m = h.match(d[1]); if (m) { if (m[1]) ids[m[1]] = 1; hs.push(['<span class="pill good">found</span>', TB.esc(d[0]), m[1] ? 'Portal ' + TB.esc(m[1]) : TB.esc(d[2])]); } });
    var cms = Object.keys(hd).filter(function (k) { return /^x-hs-/.test(k); });
    if (cms.length || /<meta[^>]+generator[^>]+HubSpot/i.test(h)) { if (hd['x-hs-hub-id']) ids[hd['x-hs-hub-id']] = 1; if (hd['x-hs-portal-id']) ids[hd['x-hs-portal-id']] = 1; hs.unshift(['<span class="pill good">found</span>', 'Hosted on HubSpot CMS', TB.esc(cms.length ? 'Headers: ' + cms.slice(0, 4).join(', ') : 'HubSpot generator tag')]); }
    var hubIds = Object.keys(ids);
    OTHER.forEach(function (d) { if (d[1].test(h)) other.push([TB.esc(d[0])]); });
    var tracking = hs.some(function (r) { return /Tracking code|Analytics script/.test(r[1]); });
    $('#hd-stats').innerHTML = [[hs.length ? 'Yes' : 'No', 'HubSpot found'], [hubIds.join(', ') || '-', 'Portal ID'], [tracking ? 'Yes' : 'No', 'Tracking code'], [other.length, 'Other tools']].map(function (x) { return '<div class="stat"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('');
    var gtm = other.some(function (r) { return /Tag Manager/.test(r[0]); });
    var meet = (window.SITE_CONFIG && SITE_CONFIG.MEETINGS_URL) || 'https://meetings.hubspot.com/sam-barth/meeting-with-sam';
    var verdict = hs.length ? (tracking ? 'This site runs HubSpot' + (hubIds.length ? ' (portal ' + TB.esc(hubIds.join(', ')) + ')' : '') + '.' : 'HubSpot pieces were found, but not the tracking code itself, so page views may not be tracked.') : 'No HubSpot code was found in the page HTML' + (gtm ? ', but Google Tag Manager is present and may load it after the page opens.' : '.');
    $('#hd-verdict').innerHTML = '<p><b>' + verdict + '</b> <a href="' + TB.esc(meet) + '" target="_blank" rel="noopener">Talk to a HubSpot consultant</a></p>';
    $('#hd-hs').innerHTML = tbl(hs, ['', 'Item', 'Detail']);
    $('#hd-other').innerHTML = tbl(other, ['Tool']);
    $('#hd-note').textContent = 'Checked ' + j.final.url + ' (HTTP ' + j.final.status + '). Only the HTML sent by the server is scanned; scripts added later by tag managers are not visible.';
    TB.status($('#hd-st'), 'Done.', 'ok');
  }

  var q = new URLSearchParams(location.search).get('url'); if (q) $('#hd-url').value = q;
  function go() {
    var u = $('#hd-url').value.trim(); if (!u) { TB.status($('#hd-st'), 'Enter a URL.', 'err'); return; }
    $('#hd-go').disabled = true; TB.status($('#hd-st'), 'Checking you are human, then fetching...');
    TBAPI.check(u, {}).then(function (j) { render(j); }).catch(function (e) { TB.status($('#hd-st'), e.message, 'err'); }).then(function () { $('#hd-go').disabled = false; });
  }
  $('#hd-go').addEventListener('click', go);
  $('#hd-url').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  window.__tbRender = render;
})();
