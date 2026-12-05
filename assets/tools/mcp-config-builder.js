(function () {
  'use strict';
  var $ = TB.$, client = 'desktop';
  var PRE = {"firecrawl": {"name": "firecrawl", "type": "stdio", "command": "npx", "args": "-y firecrawl-mcp", "env": "FIRECRAWL_API_KEY=fc-YOUR_API_KEY"}, "playwright": {"name": "playwright", "type": "stdio", "command": "npx", "args": "-y @executeautomation/playwright-mcp-server", "env": ""}, "reddit": {"name": "reddit-mcp-buddy", "type": "stdio", "command": "npx", "args": "-y reddit-mcp-buddy", "env": ""}, "context7": {"name": "context7", "type": "http", "url": "https://mcp.context7.com/mcp", "headers": "Authorization=Bearer YOUR_API_KEY"}};
  function kv(s) { var o = {}; s.split('\n').forEach(function (l) { var i = l.indexOf('='); if (i > 0) o[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }); return o; }
  function args(s) { return (s.match(/"[^"]*"|\S+/g) || []).map(function (a) { return a.replace(/^"|"$/g, ''); }); }
  function q(s) { return /[\s"']/.test(s) ? '"' + s.replace(/"/g, '\\"') + '"' : s; }
  function apply(p) { var x = PRE[p]; if (!x) return; $('#mc-name').value = x.name; $('#mc-type').value = x.type; $('#mc-cmd').value = x.command || ''; $('#mc-args').value = x.args || ''; $('#mc-env').value = (x.env || '').replace(/;/g, '\n'); $('#mc-url').value = x.url || ''; $('#mc-head').value = x.headers || ''; }
  function run() {
    var name = $('#mc-name').value.trim() || 'my-server', http = $('#mc-type').value === 'http';
    $('#mc-local').hidden = http; $('#mc-remote').hidden = !http;
    var env = kv($('#mc-env').value), head = kv($('#mc-head').value), cmd = $('#mc-cmd').value.trim(), a = args($('#mc-args').value), url = $('#mc-url').value.trim();
    var srv, root = {}, where, note = '';
    if (!http) { srv = { command: cmd, args: a }; if (Object.keys(env).length) srv.env = env; }
    if (client === 'desktop') {
      where = 'File: claude_desktop_config.json (Settings > Developer > Edit Config). Merge into the existing mcpServers object.';
      if (http) { srv = { command: 'npx', args: ['-y', 'mcp-remote', url].concat([].concat.apply([], Object.keys(head).map(function (k) { return ['--header', k + ':' + head[k]]; }))) }; note = ' Remote servers can also be added in Settings > Connectors without editing JSON; this config bridges through the mcp-remote package.'; }
      root.mcpServers = {}; root.mcpServers[name] = srv;
    } else if (client === 'code') {
      where = 'File: .mcp.json in the project root (shared with the team), or use the command below.';
      if (http) { srv = { type: 'http', url: url }; if (Object.keys(head).length) srv.headers = head; }
      root.mcpServers = {}; root.mcpServers[name] = srv;
    } else if (client === 'cursor') {
      where = 'File: ~/.cursor/mcp.json (all projects) or .cursor/mcp.json (this project).';
      if (http) { srv = { url: url }; if (Object.keys(head).length) srv.headers = head; }
      root.mcpServers = {}; root.mcpServers[name] = srv;
    } else {
      where = 'File: .vscode/mcp.json in the workspace. VS Code uses "servers" and a "type" field.';
      srv = http ? { type: 'http', url: url } : { type: 'stdio', command: cmd, args: a };
      if (http && Object.keys(head).length) srv.headers = head;
      if (!http && Object.keys(env).length) srv.env = env;
      root.servers = {}; root.servers[name] = srv;
    }
    TB.status($('#mc-where'), where + note);
    $('#mc-out').value = JSON.stringify(root, null, 2);
    var cli = http
      ? 'claude mcp add --transport http ' + name + ' ' + url + Object.keys(head).map(function (k) { return ' --header ' + q(k + ': ' + head[k]); }).join('')
      : 'claude mcp add ' + name + Object.keys(env).map(function (k) { return ' -e ' + q(k + '=' + env[k]); }).join('') + ' -- ' + [cmd].concat(a).map(q).join(' ');
    $('#mc-cli').textContent = cli;
    $('#mc-cli-wrap').hidden = client !== 'code';
  }
  $('#mc-pre').addEventListener('change', function () { apply(this.value); run(); });
  $('#mc-tabs').addEventListener('click', function (e) { var c = e.target.getAttribute('data-c'); if (!c) return; client = c; TB.$$('#mc-tabs button').forEach(function (b) { b.setAttribute('aria-selected', b === e.target); }); run(); });
  document.addEventListener('input', function (e) { if (e.target.closest('#tool') && e.target.id !== 'mc-pre') run(); });
  $('#mc-type').addEventListener('change', run);
  $('#mc-copy').addEventListener('click', function () { TB.copy($('#mc-out').value, this); });
  apply('firecrawl'); run();
})();
