(function () {
  'use strict';
  var $ = TB.$;
  TBLLM.mount($('#llm-box'));
  TBLLM.bind($('#cr-go'), $('#cr-out'), $('#cr-st'), function () {
    var d = $('#cr-draft').value.trim(); if (!d) throw new Error('Paste your draft email.');
    return { system: 'You rewrite B2B cold emails. Rules: under 100 words in the body; open with the prospect\'s situation, not the sender; one specific problem; at most one sentence of proof taken from the draft or context; exactly one low-friction ask; plain words, no cliches (hope this finds you well, leverage, synergy, circle back, touch base, quick call), no exclamation marks, no em dashes, no emojis. Never invent names, numbers, customers, results or facts that are not in the draft or context; write [placeholder] where something is missing. Keep the sender\'s name and sign-off. Output the email (with a short subject line first as "Subject: ..."), then a blank line, then "Changes:" and 3 to 5 short bullet points.',
      user: 'Ask type: ' + $('#cr-ask').value + '\nContext: ' + $('#cr-ctx').value.trim() + '\n\nDraft:\n' + d };
  });
  $('#cr-copy').addEventListener('click', function () { TB.copy($('#cr-out').value, this); });
})();
