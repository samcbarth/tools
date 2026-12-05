(function () {
  'use strict';
  var $ = TB.$;
  var LANG = 'aa ab af ak am an ar as av ay az ba be bg bh bi bm bn bo br bs ca ce ch co cr cs cu cv cy da de dv dz ee el en eo es et eu fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi ho hr ht hu hy hz ia id ie ig ii ik io is it iu ja jv ka kg ki kj kk kl km kn ko kr ks ku kv kw ky la lb lg li ln lo lt lu lv mg mh mi mk ml mn mr ms mt my na nb nd ne ng nl nn no nr nv ny oc oj om or os pa pi pl ps pt qu rm rn ro ru rw sa sc sd se sg si sk sl sm sn so sq sr ss st su sv sw ta te tg th ti tk tl tn to tr ts tt tw ty ug uk ur uz ve vi vo wa wo xh yi yo za zh zu'.split(' ');
  var REG = 'ad ae af ag ai al am ao aq ar as at au aw ax az ba bb bd be bf bg bh bi bj bl bm bn bo bq br bs bt bv bw by bz ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg eh er es et fi fj fk fm fo fr ga gb gd ge gf gg gh gi gl gm gn gp gq gr gs gt gu gw gy hk hm hn hr ht hu id ie il im in io iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mf mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sj sk sl sm sn so sr ss st sv sx sy sz tc td tf tg th tj tk tl tm tn to tr tt tv tw tz ua ug um us uy uz va vc ve vg vi vn vu wf ws ye yt za zm zw 419'.split(' ');
  var FIX = { uk: 'gb', en_uk: 'en-gb' };
  function run() {
    var iss = [], rows = [];
    $('#hr-in').value.split('\n').forEach(function (l, i) {
      l = l.trim(); if (!l) return;
      var m = l.split(/[\s,;]+/), code = (m[0] || '').toLowerCase().replace('_', '-'), url = m[1] || '';
      var p = code.split('-'), ok = true;
      if (LANG.indexOf(p[0]) === -1 && !(p[0] === 'zh' || p[0] === 'x')) { iss.push(['bad', 'Line ' + (i + 1) + ': "' + p[0] + '" is not an ISO 639-1 language code.']); ok = false; }
      if (p[1] && p[1] !== 'hans' && p[1] !== 'hant' && REG.indexOf(p[1]) === -1) { iss.push(['bad', 'Line ' + (i + 1) + ': "' + p[1] + '" is not an ISO 3166-1 region code' + (FIX[p[1]] ? ' (use "' + FIX[p[1]] + '")' : '') + '.']); ok = false; }
      if (!/^https?:\/\//.test(url)) { iss.push(['bad', 'Line ' + (i + 1) + ': URL must be absolute (start with https://).']); ok = false; }
      if (ok) rows.push([code, url]);
    });
    var codes = {}; rows.forEach(function (r) { if (codes[r[0]]) iss.push(['bad', 'Code "' + r[0] + '" is used twice.']); codes[r[0]] = 1; });
    var def = $('#hr-def').value.trim(); if (def) rows.push(['x-default', def]); else iss.push(['warn', 'No x-default. Add one for visitors whose language you do not cover.']);
    var out;
    if ($('#hr-fmt').value === 'html') out = rows.map(function (r) { return '<link rel="alternate" hreflang="' + r[0] + '" href="' + TB.esc(r[1]) + '">'; }).join('\n');
    else {
      var links = rows.map(function (r) { return '    <xhtml:link rel="alternate" hreflang="' + r[0] + '" href="' + TB.esc(r[1]) + '"/>'; }).join('\n');
      out = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
        rows.filter(function (r) { return r[0] !== 'x-default'; }).map(function (r) { return '  <url>\n    <loc>' + TB.esc(r[1]) + '</loc>\n' + links + '\n  </url>'; }).join('\n') + '\n</urlset>';
    }
    $('#hr-out').value = out;
    $('#hr-iss').innerHTML = iss.length ? iss.map(function (x) { return '<li><span class="pill ' + x[0] + '">' + (x[0] === 'bad' ? 'Fix' : 'Check') + '</span> ' + TB.esc(x[1]) + '</li>'; }).join('') : '<li><span class="pill good">Pass</span> All codes and URLs look valid. Put this block on every version listed.</li>';
  }
  ['#hr-in', '#hr-def', '#hr-fmt'].forEach(function (s) { $(s).addEventListener('input', TB.debounce(run, 120)); $(s).addEventListener('change', run); });
  $('#hr-copy').addEventListener('click', function () { TB.copy($('#hr-out').value, this); });
  run();
})();
