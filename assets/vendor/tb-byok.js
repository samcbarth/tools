/* Toolbench bring-your-own-key LLM helper. The key is used only for direct
   browser-to-provider requests and is never sent to Toolbench. */
(function () {
  'use strict';
  var SK = 'tb-byok-v1';
  var P = {
    anthropic: { label: 'Anthropic (Claude)', ph: 'sk-ant-...', models: ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'], keyUrl: 'https://console.anthropic.com/settings/keys' },
    openai: { label: 'OpenAI', ph: 'sk-...', models: [], keyUrl: 'https://platform.openai.com/api-keys' },
    google: { label: 'Google (Gemini)', ph: 'AIza...', models: [], keyUrl: 'https://aistudio.google.com/apikey' }
  };
  function st() { try { return JSON.parse(sessionStorage.getItem(SK) || '{}'); } catch (e) { return {}; } }
  function save(o) { try { sessionStorage.setItem(SK, JSON.stringify(o)); } catch (e) {} }
  function el(id) { return document.getElementById(id); }
  function mount(box) {
    var s = st();
    box.innerHTML = '<div class="row">' +
      '<div><label for="llm-p">AI provider</label><select id="llm-p">' + Object.keys(P).map(function (k) { return '<option value="' + k + '">' + P[k].label + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="llm-k">Your API key <a id="llm-get" target="_blank" rel="noopener" class="linkbtn">get one</a></label><input id="llm-k" type="password" autocomplete="off" spellcheck="false"></div>' +
      '<div><label for="llm-m">Model <button type="button" class="linkbtn" id="llm-load">load list</button></label><input id="llm-m" type="text" list="llm-ml" spellcheck="false"><datalist id="llm-ml"></datalist></div>' +
      '</div><p class="hint" id="llm-note">Your key goes straight from this browser to the provider you pick. It is never sent to Toolbench, is kept only for this tab (cleared when you close it), and each request is billed to your account. Use a key with a spending limit.</p>';
    el('llm-p').value = s.p || 'anthropic';
    function prov() {
      var k = el('llm-p').value, c = P[k], all = st();
      el('llm-k').placeholder = c.ph; el('llm-get').href = c.keyUrl;
      el('llm-k').value = (all.keys || {})[k] || '';
      el('llm-ml').innerHTML = c.models.map(function (m) { return '<option value="' + m + '">'; }).join('');
      el('llm-m').value = (all.models || {})[k] || c.models[0] || '';
      el('llm-m').placeholder = c.models.length ? '' : 'press load list';
    }
    function keep() { var all = st(), k = el('llm-p').value; all.p = k; all.keys = all.keys || {}; all.models = all.models || {}; all.keys[k] = el('llm-k').value.trim(); all.models[k] = el('llm-m').value.trim(); save(all); }
    el('llm-p').addEventListener('change', function () { keep(); prov(); keep(); });
    el('llm-k').addEventListener('input', keep); el('llm-m').addEventListener('input', keep);
    el('llm-load').addEventListener('click', function () {
      var btn = this; btn.textContent = 'loading...';
      listModels().then(function (ms) { el('llm-ml').innerHTML = ms.map(function (m) { return '<option value="' + m + '">'; }).join(''); if (!el('llm-m').value && ms[0]) { el('llm-m').value = ms[0]; keep(); } btn.textContent = ms.length + ' models'; })
        .catch(function (e) { btn.textContent = 'load list'; alert(e.message); });
    });
    prov();
  }
  function cfg() {
    var p = el('llm-p').value, k = el('llm-k').value.trim(), m = el('llm-m').value.trim();
    if (!k) throw new Error('Paste your ' + P[p].label + ' API key first.');
    if (!m) throw new Error('Choose a model (press "load list").');
    return { p: p, k: k, m: m };
  }
  function fail(r) { return r.text().then(function (t) { var msg = t; try { var j = JSON.parse(t); msg = (j.error && (j.error.message || j.error)) || t; } catch (e) {} throw new Error('Provider error ' + r.status + ': ' + String(msg).slice(0, 300)); }); }
  function listModels() {
    var c; try { c = cfg(); } catch (e) { if (!el('llm-k').value.trim()) return Promise.reject(e); }
    var p = el('llm-p').value, k = el('llm-k').value.trim();
    if (p === 'anthropic') return fetch('https://api.anthropic.com/v1/models?limit=100', { headers: { 'x-api-key': k, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' } }).then(function (r) { return r.ok ? r.json() : fail(r); }).then(function (j) { return j.data.map(function (m) { return m.id; }); });
    if (p === 'openai') return fetch('https://api.openai.com/v1/models', { headers: { authorization: 'Bearer ' + k } }).then(function (r) { return r.ok ? r.json() : fail(r); }).then(function (j) { return j.data.map(function (m) { return m.id; }).filter(function (id) { return /^(gpt|o\d|chatgpt)/.test(id) && !/audio|realtime|image|tts|transcribe|search|embed/.test(id); }).sort().reverse(); });
    return fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': k } }).then(function (r) { return r.ok ? r.json() : fail(r); }).then(function (j) { return (j.models || []).filter(function (m) { return (m.supportedGenerationMethods || []).indexOf('generateContent') > -1; }).map(function (m) { return m.name.replace(/^models\//, ''); }); });
  }
  function complete(system, user) {
    var c; try { c = cfg(); } catch (e) { return Promise.reject(e); }
    if (c.p === 'anthropic') {
      return fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': c.k, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: c.m, max_tokens: 16000, output_config: { effort: 'low' }, system: system, messages: [{ role: 'user', content: user }] }) })
        .then(function (r) { return r.ok ? r.json() : fail(r); })
        .then(function (j) { if (j.stop_reason === 'refusal') throw new Error('The model declined this request.'); return (j.content || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('').trim(); });
    }
    if (c.p === 'openai') {
      return fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + c.k },
        body: JSON.stringify({ model: c.m, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }) })
        .then(function (r) { return r.ok ? r.json() : fail(r); }).then(function (j) { return ((j.choices || [])[0] || {}).message.content.trim(); });
    }
    return fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(c.m) + ':generateContent', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': c.k },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }] }) })
      .then(function (r) { return r.ok ? r.json() : fail(r); })
      .then(function (j) { var cand = (j.candidates || [])[0]; if (!cand || !cand.content) throw new Error('No answer returned (it may have been blocked).'); return cand.content.parts.map(function (p) { return p.text || ''; }).join('').trim(); });
  }
  function bind(btn, out, statusEl, build) {
    btn.addEventListener('click', function () {
      var q; try { q = build(); } catch (e) { TB.status(statusEl, e.message, 'err'); return; }
      btn.disabled = true; TB.status(statusEl, 'Asking the model...');
      complete(q.system, q.user).then(function (t) { out.value = t; TB.status(statusEl, 'Done. Check the result before you use it.', 'ok'); if (q.after) q.after(t); })
        .catch(function (e) { TB.status(statusEl, /Failed to fetch/.test(e.message) ? 'Could not reach the provider. Check the key, model and your network.' : e.message, 'err'); })
        .then(function () { btn.disabled = false; });
    });
  }
  window.TBLLM = { mount: mount, complete: complete, bind: bind };
})();
