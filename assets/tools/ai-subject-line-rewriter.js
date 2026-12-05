(function () {
  'use strict';
  var $ = TB.$;
  TBLLM.mount($('#llm-box'));
  TBLLM.bind($('#sr-go'), $('#sr-out'), $('#sr-st'), function () {
    var s = $('#sr-in').value.trim(); if (!s) throw new Error('Enter a subject line.');
    return { system: 'You are an email marketing copywriter. Write subject lines that are honest, specific and under 60 characters. Never use all caps words, more than one exclamation mark, emojis, fake "Re:" or "Fwd:", or spam-style phrases (free money, act now, guaranteed). Output only a numbered list of 10 subject lines, each followed by a dash and its style (benefit, curiosity, question, number, personal, urgency without hype, and so on). No intro or closing text.',
      user: 'Email type: ' + $('#sr-type').value + '\nTone: ' + $('#sr-tone').value + '\nCurrent subject line: ' + s + '\nAbout the email: ' + $('#sr-ctx').value.trim() };
  });
  $('#sr-copy').addEventListener('click', function () { TB.copy($('#sr-out').value, this); });
})();
