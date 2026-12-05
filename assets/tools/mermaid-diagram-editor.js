(function () {
  'use strict';
  var $ = TB.$, KEY = 'tb-mermaid-v1', svg = '', n = 0;
  var T = {
    lead: 'flowchart TD\n  A[Form submitted] --> B{Lifecycle stage?}\n  B -- Subscriber --> C[Nurture email series]\n  B -- Lead --> D[Score with lead scoring]\n  D --> E{Score >= 50?}\n  E -- Yes --> F[Set MQL and rotate to sales]\n  E -- No --> C\n  F --> G[Create task for owner]',
    seq: 'sequenceDiagram\n  participant App\n  participant HubSpot\n  App->>HubSpot: POST /crm/v3/objects/contacts\n  HubSpot-->>App: 201 Created (id)\n  App->>HubSpot: PUT association to company\n  HubSpot-->>App: 200 OK',
    gantt: 'gantt\n  title HubSpot onboarding\n  dateFormat YYYY-MM-DD\n  section Setup\n  Portal settings :a1, 2026-12-07, 5d\n  Data import     :a2, after a1, 7d\n  section Launch\n  Workflows       :a3, after a2, 7d\n  Training        :a4, after a3, 3d',
    er: 'erDiagram\n  COMPANY ||--o{ CONTACT : employs\n  COMPANY ||--o{ DEAL : has\n  CONTACT }o--o{ DEAL : "associated with"\n  DEAL ||--o{ LINE_ITEM : contains',
    pie: 'pie title Leads by source\n  "Organic search" : 42\n  "Paid social" : 23\n  "Referral" : 18\n  "Email" : 17'
  };
  var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
  $('#mm-in').value = saved || T.lead;
  function render() {
    if (!window.mermaid) return;
    var code = $('#mm-in').value; try { localStorage.setItem(KEY, code); } catch (e) {}
    mermaid.render('mmd' + (++n), code).then(function (r) { svg = r.svg; $('#mm-out').innerHTML = svg; TB.status($('#mm-st'), 'Rendered.', 'ok'); })
      .catch(function (e) { TB.status($('#mm-st'), String(e.message || e).split('\n').slice(0, 3).join(' '), 'err'); TB.$$('[id^="dmmd"]').forEach(function (x) { x.remove(); }); });
  }
  function init() {
    if (!window.mermaid) { setTimeout(init, 100); return; }
    mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'default', flowchart: { htmlLabels: false } });
    render();
  }
  $('#mm-in').addEventListener('input', TB.debounce(render, 300));
  $('#mm-tpl').addEventListener('change', function () { if (T[this.value]) { $('#mm-in').value = T[this.value]; render(); } });
  $('#mm-svg').addEventListener('click', function () { if (svg) TB.download('diagram.svg', svg, 'image/svg+xml'); });
  $('#mm-copy').addEventListener('click', function () { TB.copy($('#mm-in').value, this); });
  $('#mm-png').addEventListener('click', function () {
    var el = $('#mm-out svg'); if (!el) return;
    var r = el.getBoundingClientRect(), w = Math.ceil(r.width) * 2, h = Math.ceil(r.height) * 2;
    var img = new Image(), c = document.createElement('canvas'); c.width = w; c.height = h;
    var src = new XMLSerializer().serializeToString(el); if (!/xmlns=/.test(src)) src = src.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    img.onload = function () { var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h); c.toBlob(function (b) { TB.download('diagram.png', b); }); };
    img.onerror = function () { TB.status($('#mm-st'), 'PNG export failed for this diagram; use SVG.', 'err'); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
  });
  init();
})();
