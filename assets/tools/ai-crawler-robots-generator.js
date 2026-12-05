(function () {
  'use strict';
  var $ = TB.$;
  var BOTS = [["GPTBot", "OpenAI", "train", "Collects content that may be used to train OpenAI models."], ["OAI-SearchBot", "OpenAI", "search", "Indexes pages for ChatGPT search results and citations."], ["ChatGPT-User", "OpenAI", "user", "Fetches a page when a ChatGPT user asks it to. Treated as a user action."], ["ClaudeBot", "Anthropic", "train", "Anthropic's web crawler for model training and Claude web features."], ["anthropic-ai", "Anthropic", "train", "Older Anthropic token still listed in many robots.txt files."], ["PerplexityBot", "Perplexity", "search", "Indexes pages for Perplexity answers and citations."], ["Google-Extended", "Google", "train", "Controls use of your content for Gemini training and grounding. Does not affect Google Search or AI Overviews (those use Googlebot)."], ["Google-CloudVertexBot", "Google", "search", "Crawls when a site owner sets up a Vertex AI agent."], ["Applebot-Extended", "Apple", "train", "Controls use of content crawled by Applebot for Apple's AI model training."], ["Meta-ExternalAgent", "Meta", "train", "Meta's crawler for AI training and products."], ["Amazonbot", "Amazon", "search", "Amazon's crawler, used for Alexa answers and other services."], ["CCBot", "Common Crawl", "train", "Builds the open Common Crawl dataset that many AI models train on."], ["Bytespider", "ByteDance", "train", "ByteDance's crawler, associated with model training."], ["cohere-ai", "Cohere", "train", "Token Cohere has used for AI data collection."]];
  var KIND = { train: 'Training', search: 'AI search', user: 'User fetch' };
  var state = {};
  function preset(p) {
    BOTS.forEach(function (b) { state[b[0]] = p === 'all' ? 'block' : p === 'none' ? 'allow' : p === 'train' ? (b[2] === 'train' ? 'block' : 'allow') : (state[b[0]] || 'allow'); });
  }
  function table() {
    $('#ai-tbl').innerHTML = '<table><tr><th>Crawler</th><th>Company</th><th>Type</th><th>What it does</th><th>Rule</th></tr>' + BOTS.map(function (b) {
      return '<tr><td><code>' + b[0] + '</code></td><td>' + b[1] + '</td><td>' + KIND[b[2]] + '</td><td>' + TB.esc(b[3]) + '</td><td><select data-b="' + b[0] + '"><option value="allow"' + (state[b[0]] === 'allow' ? ' selected' : '') + '>Allow</option><option value="block"' + (state[b[0]] === 'block' ? ' selected' : '') + '>Block</option></select></td></tr>';
    }).join('') + '</table>';
  }
  function out() {
    var paths = $('#ai-paths').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean), L = ['# AI crawler rules generated with Toolbench (tools.samcbarth.com)'];
    var blocked = BOTS.filter(function (b) { return state[b[0]] === 'block'; }), allowed = BOTS.filter(function (b) { return state[b[0]] === 'allow'; });
    if (blocked.length) { L.push('', '# Blocked AI crawlers'); blocked.forEach(function (b) { L.push('User-agent: ' + b[0]); }); L.push('Disallow: /'); }
    if (allowed.length) { L.push('', '# Allowed AI crawlers'); allowed.forEach(function (b) { L.push('User-agent: ' + b[0]); }); paths.forEach(function (p) { L.push('Disallow: ' + p); }); L.push('Allow: /'); }
    L.push('', '# Everyone else, including Googlebot and Bingbot', 'User-agent: *'); paths.forEach(function (p) { L.push('Disallow: ' + p); }); L.push('Allow: /');
    var sm = $('#ai-sm').value.trim(); if (sm) L.push('', 'Sitemap: ' + sm);
    $('#ai-out').value = L.join('\n') + '\n';
  }
  $('#ai-pre').addEventListener('change', function () { preset(this.value); table(); out(); });
  $('#ai-tbl').addEventListener('change', function (e) { var b = e.target.getAttribute('data-b'); if (b) { state[b] = e.target.value; $('#ai-pre').value = 'custom'; out(); } });
  ['#ai-paths', '#ai-sm'].forEach(function (s) { $(s).addEventListener('input', out); });
  $('#ai-copy').addEventListener('click', function () { TB.copy($('#ai-out').value, this); });
  $('#ai-dl').addEventListener('click', function () { TB.download('robots.txt', $('#ai-out').value); });
  preset('train'); table(); out();
})();
