(function () {
  'use strict';
  var $ = TB.$;
  TBLLM.mount($('#llm-box'));
  function pill(n, lo, hi) { return '<span class="pill ' + (n >= lo && n <= hi ? 'good' : 'warn') + '">' + n + '</span>'; }
  function table(t) {
    var rows = [], cur = {};
    t.split('\n').forEach(function (l) { var m = l.match(/^\s*(?:\d+[.)]\s*)?(?:\*\*)?(title|description)(?:\*\*)?\s*:\s*(.+)$/i); if (!m) return; var k = m[1].toLowerCase(), v = m[2].replace(/\*\*/g, '').replace(/^["']|["']$/g, '').trim(); if (k === 'title' && cur.title) { rows.push(cur); cur = {}; } cur[k] = v; });
    if (cur.title) rows.push(cur);
    $('#md-tbl').innerHTML = rows.length ? '<table><tr><th>Title</th><th>Chars</th><th>Description</th><th>Chars</th></tr>' + rows.map(function (r) { var d = r.description || ''; return '<tr><td>' + TB.esc(r.title) + '</td><td>' + pill(r.title.length, 30, 60) + '</td><td>' + TB.esc(d) + '</td><td>' + pill(d.length, 120, 155) + '</td></tr>'; }).join('') + '</table>' : '';
  }
  TBLLM.bind($('#md-go'), $('#md-out'), $('#md-st'), function () {
    var pg = $('#md-page').value.trim(); if (!pg) throw new Error('Paste the page content.');
    return { system: 'You are an SEO copywriter. Write title tags of 50 to 60 characters and meta descriptions of 140 to 155 characters. Include the target keyword naturally near the start, describe only what the page actually offers, use active voice and end the description with a reason to click. No quotation marks, no emojis, no claims that are not in the page content. Output exactly 5 options in this format and nothing else:\n1. Title: ...\nDescription: ...',
      user: 'Target keyword: ' + $('#md-kw').value.trim() + '\nBrand: ' + ($('#md-brand').value.trim() || '(none)') + '\n\nPage content:\n' + pg, after: table };
  });
  $('#md-out').addEventListener('input', TB.debounce(function () { table($('#md-out').value); }, 300));
  $('#md-copy').addEventListener('click', function () { TB.copy($('#md-out').value, this); });
})();
