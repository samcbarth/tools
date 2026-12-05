(function () {
  'use strict';
  var $ = TB.$;
  var BUZZ = ['leverage', 'synergy', 'synergistic', 'revolutionary', 'revolutionize', 'game-changing', 'game changer', 'best-in-class', 'world-class', 'cutting-edge', 'next-generation', 'next-gen', 'innovative', 'seamless', 'seamlessly', 'robust', 'supercharge', 'unlock', 'empower', 'transform', 'disrupt', 'paradigm', 'holistic', 'turnkey', 'scalable solution', 'solution', 'solutions', 'unleash', 'harness', 'elevate', 'delve', 'ultimate', 'cutting edge', 'leading provider', 'state-of-the-art'];
  var VAGUE = ['things', 'stuff', 'better', 'great', 'amazing', 'awesome', 'improve', 'optimize', 'various', 'many', 'some'];
  var OUTCOME = /\b(get|save|cut|grow|stop|avoid|book|win|earn|reduce|increase|double|triple|launch|build|fix|learn|find|without|in \d+|faster|fewer|less)\b/i;
  function checks(h, ctx) {
    var words = h.trim().split(/\s+/).filter(Boolean), lw = h.toLowerCase(), r = [];
    var buzz = BUZZ.filter(function (b) { return new RegExp('\\b' + b.replace(/[-\s]/g, '[-\\s]') + '\\b', 'i').test(h); });
    var vague = VAGUE.filter(function (b) { return new RegExp('\\b' + b + '\\b', 'i').test(h); });
    var limit = ctx === 'seo' ? 60 : 70;
    r.push([words.length >= 5 && words.length <= 14, 'Length: ' + words.length + ' words', 'Aim for roughly 6 to 12 words so the promise is complete but scannable.']);
    r.push([h.length <= limit, h.length + ' characters', ctx === 'seo' ? 'Search results usually cut titles near 60 characters. Move the key phrase to the front.' : 'Long headlines are hard to scan. Trim to the core promise.']);
    r.push([/\d/.test(h), 'Contains a number or concrete figure', 'Numbers, timeframes and amounts make a claim specific and believable.']);
    r.push([OUTCOME.test(h), 'States an outcome or action', 'Say what the reader gets or can do (save, cut, get, book, without...).']);
    r.push([!buzz.length, buzz.length ? 'Buzzwords: ' + buzz.join(', ') : 'No buzzwords', 'Replace buzzwords with the plain result. "Leverage our platform" says less than "Book 2x more demos".']);
    r.push([vague.length < 2, vague.length ? 'Vague words: ' + vague.join(', ') : 'No vague filler', 'Swap vague words for specifics: which thing, how much better.']);
    r.push([!/!/.test(h), /!/.test(h) ? 'Uses an exclamation point' : 'No exclamation points', 'The copywriting playbook says remove exclamation points; they read as hype.']);
    r.push([!/\b(is|are|was|were|be|been|being|get|gets|got)\s+\w+(ed|en)\b/i.test(h), 'Active voice', 'Passive phrasing hides who does what. "Reports are generated" becomes "Generate reports".']);
    r.push([!(h === h.toUpperCase() && /[A-Z]{4}/.test(h)), 'Not in all caps', 'All caps reads as shouting and is harder to scan.']);
    if (ctx !== 'seo') r.push([/\b(you|your)\b/i.test(h) || /^(how|why|what|stop|get|cut|save|book|find|learn)\b/i.test(h), 'Speaks to the reader', 'Address the reader ("you", or start with a verb) rather than describing yourself.']);
    if (ctx === 'blog') r.push([/^(how|why|what|when|\d+)\b/i.test(h) || /\?$/.test(h), 'Uses a proven blog pattern', 'How-to, why, numbered lists and questions match how people search.']);
    return r;
  }
  function run() {
    var ctx = $('#hl-ctx').value, lines = $('#hl-in').value.split(/\n/).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 10);
    var res = lines.map(function (h) { var c = checks(h, ctx); return { h: h, c: c, score: c.filter(function (x) { return x[0]; }).length }; });
    var ranked = res.slice().sort(function (a, b) { return b.score - a.score; });
    $('#hl-rank').innerHTML = res.length > 1 ? '<label>Ranking</label><div class="table-wrap"><table><tr><th>#</th><th>Headline</th><th>Checks passed</th></tr>' +
      ranked.map(function (r, i) { return '<tr><td>' + (i + 1) + '</td><td>' + TB.esc(r.h) + '</td><td>' + r.score + ' / ' + r.c.length + '</td></tr>'; }).join('') + '</table></div>' : '';
    $('#hl-out').innerHTML = res.map(function (r) {
      var pc = Math.round(r.score / r.c.length * 100), cls = pc >= 80 ? '' : pc >= 55 ? 'warn' : 'bad';
      return '<h3 style="margin:18px 0 4px">' + TB.esc(r.h) + '</h3><div class="meter"><i class="' + cls + '" style="width:' + pc + '%"></i></div><div class="status">' + r.score + ' of ' + r.c.length + ' checks passed</div><ul class="checklist">' +
        r.c.map(function (x) { return '<li><span class="pill ' + (x[0] ? 'good' : 'bad') + '">' + (x[0] ? 'Pass' : 'Fix') + '</span> ' + TB.esc(x[1]) + (x[0] ? '' : '<br><span class="hint">' + TB.esc(x[2]) + '</span>') + '</li>'; }).join('') + '</ul>';
    }).join('');
  }
  $('#hl-in').addEventListener('input', TB.debounce(run, 150));
  $('#hl-ctx').addEventListener('change', run);
  run();
})();
