(function () {
  'use strict';
  var $ = TB.$;
  var CLICHE = ['i hope this email finds you well', 'hope this finds you well', 'my name is', 'i came across your profile', 'i wanted to reach out', 'just checking in', 'just following up', 'touching base', 'circle back', 'i know you are busy', "i know you're busy", 'quick call', 'pick your brain', 'to whom it may concern', 'per my last email'];
  var JARGON = ['synergy', 'leverage', 'best-in-class', 'leading provider', 'cutting-edge', 'world-class', 'innovative', 'solution', 'solutions', 'revolutionary', 'seamless', 'robust', 'game-changing', 'disrupt', 'paradigm', 'value-add', 'empower', 'unlock', 'supercharge'];
  function syl(w) { w = w.toLowerCase().replace(/[^a-z]/g, ''); if (w.length <= 3) return 1; w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, ''); var m = w.match(/[aeiouy]{1,2}/g); return m ? m.length : 1; }
  function run() {
    var raw = $('#ce-in').value, body = raw.replace(/^subject:.*$/im, '').trim(), low = body.toLowerCase();
    var words = body.match(/[A-Za-z0-9'’-]+/g) || [], wc = words.length;
    var sents = body.split(/[.!?]+\s|\n\s*\n/).filter(function (s) { return /\w/.test(s); }).length || 1;
    var sy = words.reduce(function (a, w) { return a + syl(w); }, 0);
    var grade = wc ? Math.max(0, 0.39 * (wc / sents) + 11.8 * (sy / wc) - 15.59) : 0;
    var you = (low.match(/\b(you|your|yours|you're|youre)\b/g) || []).length, me = (low.match(/\b(i|we|our|us|my|me|i'm|we're)\b/g) || []).length;
    var links = (body.match(/https?:\/\/\S+/g) || []).length, qs = (body.match(/\?/g) || []).length;
    var asks = (low.match(/\b(call|meeting|demo|chat|schedule|book|hop on|jump on|calendar|15 minutes|30 minutes|30-minute|20 minutes)\b/g) || []).length;
    var cl = CLICHE.filter(function (c) { return low.indexOf(c) !== -1; }), jg = JARGON.filter(function (j) { return new RegExp('\\b' + j + '\\b').test(low); });
    $('#ce-stats').innerHTML = [['Words', wc], ['Reading grade', grade.toFixed(1)], ['You : I/we', you + ' : ' + me], ['Links', links], ['Questions', qs]]
      .map(function (x) { return '<div class="stat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('');
    var c = [
      [wc >= 25 && wc <= 75, 'Length: ' + wc + ' words', wc > 75 ? 'The playbook recommends 25 to 75 words. Cut anything that serves you rather than the reader.' : 'Too short to carry an observation, a reason and an ask.'],
      [grade <= 8, 'Reading grade ' + grade.toFixed(1), 'Use shorter sentences and plainer words. Aim for grade 8 or lower.'],
      [you >= me, 'Talks about the reader at least as much as the sender', 'Lead with their world. Rewrite "we help companies" lines around what you noticed about them.'],
      [!cl.length, cl.length ? 'Cliches: ' + cl.join('; ') : 'No template cliches', 'Openers like these mark the email as a template. Start with your observation instead.'],
      [!jg.length, jg.length ? 'Jargon: ' + jg.join(', ') : 'No jargon', 'Replace jargon with the plain result you deliver.'],
      [links <= 1, links + ' links', 'Keep cold emails to one link or none. Several links look like marketing and hurt deliverability.'],
      [!/30[- ]minute|30 minutes|\bdemo\b/.test(low), /30[- ]minute|30 minutes|\bdemo\b/.test(low) ? 'Asks for a 30-minute call or demo' : 'No heavy first-touch ask', 'Ask something low friction ("Worth a look?", "Should I send it over?") instead of a meeting.'],
      [qs >= 1 && qs <= 2 && asks <= 2, 'One clear ask', qs === 0 ? 'End with one simple question so replying is easy.' : 'Several asks compete. Keep one.'],
      [!/<[a-z][^>]*>/i.test(raw), 'Plain text, no HTML', 'Send cold email as plain text; HTML and images look like a campaign.'],
      [!/!{1}/.test(body) || (body.match(/!/g) || []).length <= 1, 'Calm tone', 'Drop extra exclamation points.']
    ];
    $('#ce-list').innerHTML = c.map(function (x) { return '<li><span class="pill ' + (x[0] ? 'good' : 'bad') + '">' + (x[0] ? 'Pass' : 'Fix') + '</span> ' + TB.esc(x[1]) + (x[0] ? '' : '<br><span class="hint">' + TB.esc(x[2]) + '</span>') + '</li>'; }).join('');
  }
  $('#ce-in').addEventListener('input', TB.debounce(run, 150));
  run();
})();
