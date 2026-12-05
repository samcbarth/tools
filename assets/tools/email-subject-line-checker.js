(function () {
  'use strict';
  var $ = TB.$, mode = 'mkt';
  var SPAM = ['free', 'act now', 'limited time', 'urgent', 'guarantee', 'guaranteed', 'risk-free', 'risk free', 'winner', 'congratulations', 'cash', '100%', 'buy now', 'order now', 'click here', 'no obligation', 'cheap', 'lowest price', 'once in a lifetime', 'special promotion', 'double your', 'earn money', 'make money', 'extra income', 'miracle', 'no cost', 'apply now', 'call now', 'last chance', 'expires', 'exclusive deal', '$$$', 'credit card', 'best price', 'save big'];
  function check(s, pre) {
    var r = [], words = s.trim().split(/\s+/), low = s.toLowerCase();
    var spam = SPAM.filter(function (w) { return low.indexOf(w) !== -1; });
    var emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(s);
    var caps = (s.match(/\b[A-Z]{3,}\b/g) || []).filter(function (w) { return !/^(CRM|API|SEO|ROI|USA|FAQ|PDF|CSV|HTML|AI|B2B|SaaS|Q[1-4])$/.test(w); });
    if (mode === 'cold') {
      r.push([words.length >= 2 && words.length <= 4, words.length + ' words', 'The cold email playbook suggests 2 to 4 words that read like an internal note.']);
      r.push([s === s.toLowerCase(), s === s.toLowerCase() ? 'All lowercase' : 'Has capital letters', 'Lowercase looks like a colleague wrote it, not a campaign.']);
      r.push([!/\{\{|\[first|first ?name|%first/i.test(s), 'No first-name merge field', 'Prospect first names in cold subjects read as a template.']);
      r.push([!/[?!]/.test(s), 'No punctuation tricks', 'Drop question marks and exclamation points in cold subjects.']);
    } else {
      r.push([s.length >= 25 && s.length <= 60, s.length + ' characters', 'Aim for about 40 to 60 characters; phones cut long subjects off.']);
      r.push([(s.match(/!/g) || []).length < 2, (s.match(/!/g) || []).length + ' exclamation points', 'One at most. Several read as hype.']);
      if (pre) {
        r.push([pre.length >= 40 && pre.length <= 140, 'Preview text ' + pre.length + ' characters', 'Aim for about 90 to 140 characters so the inbox shows a full line.']);
        r.push([pre.toLowerCase().indexOf(low.slice(0, 20)) === -1, 'Preview adds new information', 'Do not repeat the subject in the preview; extend it.']);
      } else r.push([false, 'No preview text', 'Without it, inboxes show the first text in your email, often "View in browser".']);
    }
    r.push([!/^\s*(re|fwd?|fw)\s*:/i.test(s), /^\s*(re|fwd?|fw)\s*:/i.test(s) ? 'Fake Re:/Fwd: prefix' : 'No fake Re:/Fwd:', 'Fake reply prefixes break trust and can break anti-spam rules.']);
    r.push([!spam.length, spam.length ? 'Spam-style words: ' + spam.join(', ') : 'No spam-style words', 'Words like these add to spam scores and read as a sales blast.']);
    r.push([!caps.length, caps.length ? 'All-caps words: ' + caps.join(', ') : 'No shouting caps', 'All caps reads as shouting.']);
    r.push([mode === 'mkt' || !emoji, emoji ? 'Contains emoji' : 'No emoji', 'The cold email playbook says no emoji in cold subjects.']);
    return r;
  }
  function run() {
    var pre = $('#sl-pre').value.trim(), from = $('#sl-from').value.trim() || 'Sender';
    var lines = $('#sl-in').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 10);
    $('#sl-out').innerHTML = lines.map(function (s) {
      var c = check(s, pre), ok = c.filter(function (x) { return x[0]; }).length;
      return '<h3 style="margin:18px 0 4px">' + TB.esc(s) + '</h3><div class="inbox"><b>' + TB.esc(from) + '</b><div class="s">' + TB.esc(s) + '</div><div class="p">' + TB.esc(pre || 'View this email in your browser') + '</div></div>' +
        '<div class="status">' + ok + ' of ' + c.length + ' checks passed</div><ul class="checklist">' +
        c.map(function (x) { return '<li><span class="pill ' + (x[0] ? 'good' : 'bad') + '">' + (x[0] ? 'Pass' : 'Fix') + '</span> ' + TB.esc(x[1]) + (x[0] ? '' : '<br><span class="hint">' + TB.esc(x[2]) + '</span>') + '</li>'; }).join('') + '</ul>';
    }).join('');
  }
  function setMode(m) { mode = m; $('#sl-mkt').setAttribute('aria-selected', m === 'mkt'); $('#sl-cold').setAttribute('aria-selected', m === 'cold'); run(); }
  $('#sl-mkt').addEventListener('click', function () { setMode('mkt'); });
  $('#sl-cold').addEventListener('click', function () { setMode('cold'); });
  ['#sl-in', '#sl-pre', '#sl-from'].forEach(function (s) { $(s).addEventListener('input', TB.debounce(run, 120)); });
  run();
})();
