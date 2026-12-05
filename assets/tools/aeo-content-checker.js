(function () {
  'use strict';
  var $ = TB.$;
  var QW = /^(what|why|how|when|where|which|who|is|are|can|does|do|should|will|was)\b|\?$/i;
  function toDoc(src) {
    if (!/<[a-z][\s\S]*>/i.test(src)) {
      src = src.split('\n').map(function (l) {
        var m = l.match(/^(#{1,6})\s+(.*)/); if (m) return '<h' + m[1].length + '>' + TB.esc(m[2]) + '</h' + m[1].length + '>';
        if (/^\s*[-*]\s+/.test(l)) return '<li>' + TB.esc(l.replace(/^\s*[-*]\s+/, '')) + '</li>';
        if (/^\s*\|/.test(l)) return '<table><tr><td>' + TB.esc(l) + '</td></tr></table>';
        return l.trim() ? '<p>' + TB.esc(l) + '</p>' : '';
      }).join('\n');
    }
    return new DOMParser().parseFromString(src, 'text/html');
  }
  function wc(s) { return (s.match(/\S+/g) || []).length; }
  function run() {
    var doc = toDoc($('#ae-in').value), body = doc.body;
    TB.$$('script,style,nav,footer,noscript', body).forEach(function (n) { n.remove(); });
    var heads = TB.$$('h1,h2,h3', body), h2s = TB.$$('h2,h3', body), text = body.textContent || '';
    var secs = h2s.map(function (h) {
      var paras = [], n = h.nextElementSibling, lists = 0, tables = 0;
      while (n && !/^H[1-3]$/.test(n.tagName)) { if (n.tagName === 'P' && wc(n.textContent)) paras.push(n.textContent.trim()); if (/^(UL|OL)$/.test(n.tagName) || n.tagName === 'LI') lists++; if (n.tagName === 'TABLE') tables++; n = n.nextElementSibling; }
      var first = paras[0] || '', fw = wc(first), q = QW.test(h.textContent.trim());
      var direct = fw >= 25 && fw <= 80 && !/^(back in|when i|when we|our |i |we |in this (post|article))/i.test(first);
      return { h: h.textContent.trim(), q: q, fw: fw, direct: direct, lists: lists, tables: tables, words: paras.reduce(function (a, p) { return a + wc(p); }, 0) };
    });
    var links = TB.$$('a[href^="http"]', body).length;
    var dated = /(updated|last modified|published|reviewed)[^.\n]{0,25}(20\d\d|\d{1,2}\/\d{1,2})/i.test(text) || !!body.querySelector('time');
    var defn = /\b(is|are|means|refers to)\b/.test((secs[0] && body.querySelector('p')) ? body.querySelector('p').textContent : '');
    var qCount = secs.filter(function (s) { return s.q; }).length, dCount = secs.filter(function (s) { return s.direct; }).length;
    var total = wc(text);
    $('#ae-stats').innerHTML = [['Words', total], ['Sections', secs.length], ['Question headings', qCount], ['Answer-first sections', dCount], ['Outbound links', links]]
      .map(function (x) { return '<div class="stat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('');
    var checks = [
      [TB.$$('h1', body).length === 1, 'Exactly one H1', 'Use one H1 that names the topic.'],
      [secs.length >= 2, 'Content is split into sections (' + secs.length + ')', 'Break long text into H2 sections, one question or idea each.'],
      [secs.length && qCount / secs.length >= 0.5, 'At least half the headings are questions', 'Rephrase headings as the questions people ask ("How do I...?", "What is...?").'],
      [secs.length && dCount / secs.length >= 0.5, 'Most sections open with a direct answer', 'Start each section with a 40 to 60 word answer that makes sense on its own.'],
      [defn, 'Defines the topic early ("X is...")', 'Add a one-sentence definition near the top.'],
      [TB.$$('ul,ol', body).length > 0, 'Uses lists', 'Turn steps and options into bullet or numbered lists.'],
      [TB.$$('table', body).length > 0, 'Has a table', 'Comparisons, prices and specs are easier to extract from a table. Skip if nothing on the page is tabular.'],
      [links > 0, 'Links to sources', 'Cite primary sources for facts and numbers.'],
      [dated, 'Shows an updated or published date', 'Show a visible "Updated" date and keep it honest.'],
      [!/(in this (article|post), we will|without further ado|let's dive in|in today's fast-paced)/i.test(text), 'No filler intros', 'Cut warm-up phrases; answer first.']
    ];
    $('#ae-page').innerHTML = checks.map(function (x) { return '<li><span class="pill ' + (x[0] ? 'good' : 'bad') + '">' + (x[0] ? 'Pass' : 'Fix') + '</span> ' + TB.esc(x[1]) + (x[0] ? '' : '<br><span class="hint">' + TB.esc(x[2]) + '</span>') + '</li>'; }).join('');
    $('#ae-sec').innerHTML = secs.length ? '<table><tr><th>Heading</th><th>Question?</th><th>Opening words</th><th>Answer-first?</th><th>Lists / tables</th></tr>' + secs.map(function (s) {
      return '<tr><td>' + TB.esc(s.h) + '</td><td>' + (s.q ? '<span class="pill good">Yes</span>' : '<span class="pill warn">No</span>') + '</td><td>' + s.fw + '</td><td>' + (s.direct ? '<span class="pill good">Yes</span>' : '<span class="pill bad">Rewrite</span>') + '</td><td>' + s.lists + ' / ' + s.tables + '</td></tr>';
    }).join('') + '</table>' : '<p class="status">No H2 or H3 headings found.</p>';
  }
  $('#ae-in').addEventListener('input', TB.debounce(run, 200));
  run();
})();
