(function () {
  'use strict';
  var $ = TB.$;
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MA = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  var DA = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
  var MACRO = { '@yearly': '0 0 1 1 *', '@annually': '0 0 1 1 *', '@monthly': '0 0 1 * *', '@weekly': '0 0 * * 0', '@daily': '0 0 * * *', '@midnight': '0 0 * * *', '@hourly': '0 * * * *' };
  function field(s, lo, hi, alias) {
    var set = {}, any = s === '*';
    s.split(',').forEach(function (part) {
      var m = part.match(/^(\*|[\w]+(?:-[\w]+)?)(?:\/(\d+))?$/i);
      if (!m) throw new Error('Cannot read "' + part + '".');
      var step = m[2] ? +m[2] : 1, a, b;
      function val(x) { x = x.toLowerCase(); if (alias && alias[x] !== undefined) return alias[x]; if (!/^\d+$/.test(x)) throw new Error('Unknown value "' + x + '".'); return +x; }
      if (m[1] === '*') { a = lo; b = hi; }
      else if (m[1].indexOf('-') > 0) { var r = m[1].split('-'); a = val(r[0]); b = val(r[1]); }
      else { a = val(m[1]); b = m[2] ? hi : a; }
      if (hi === 6 && b === 7) b = 6, set[0] = true;
      if (a < lo || b > hi || a > b) throw new Error('Value out of range in "' + part + '" (allowed ' + lo + '-' + hi + ').');
      if (step < 1) throw new Error('Step must be at least 1.');
      for (var i = a; i <= b; i += step) set[i === 7 && hi === 6 ? 0 : i] = true;
    });
    return { set: set, any: any, src: s };
  }
  function parse(expr) {
    expr = expr.trim().toLowerCase();
    if (MACRO[expr]) expr = MACRO[expr];
    var f = expr.split(/\s+/);
    if (f.length !== 5) throw new Error('Expected 5 fields (minute hour day month weekday), found ' + f.length + '.');
    return { min: field(f[0], 0, 59), hour: field(f[1], 0, 23), dom: field(f[2], 1, 31), mon: field(f[3], 1, 12, MA), dow: field(f[4], 0, 6, DA) };
  }
  function list(set, names, off) { var k = Object.keys(set).map(Number).sort(function (a, b) { return a - b; }); return k.map(function (v) { return names ? names[v - (off || 0)] : v; }); }
  function join(a) { return a.length < 3 ? a.join(' and ') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function describe(c) {
    var t, mins = list(c.min.set), hrs = list(c.hour.set);
    var stepM = c.min.src.match(/^\*\/(\d+)$/), stepH = c.hour.src.match(/^\*\/(\d+)$/);
    if (c.min.any && c.hour.any) t = 'Every minute';
    else if (stepM && c.hour.any) t = 'Every ' + stepM[1] + ' minutes';
    else if (mins.length === 1 && c.hour.any) t = 'At minute ' + mins[0] + ' of every hour';
    else if (mins.length === 1 && stepH) t = 'At minute ' + mins[0] + ', every ' + stepH[1] + ' hours';
    else if (mins.length * hrs.length <= 6) t = 'At ' + join([].concat.apply([], hrs.map(function (h) { return mins.map(function (m) { return pad(h) + ':' + pad(m); }); })));
    else t = 'At minute ' + join(mins) + ' past hour ' + join(hrs);
    var parts = [];
    if (!c.dom.any) parts.push('on day ' + join(list(c.dom.set)) + ' of the month');
    if (!c.dow.any) {
      var d = list(c.dow.set), names = d.map(function (x) { return DOW[x]; });
      var s = d.join(',') === '1,2,3,4,5' ? 'Monday through Friday' : d.join(',') === '0,6' ? 'on weekends' : 'on ' + join(names);
      parts.push((c.dom.any ? '' : 'or ') + s);
    }
    if (!c.mon.any) parts.push('in ' + join(list(c.mon.set, MON, 1)));
    return t + (parts.length ? ', ' + parts.join(', ') : '') + '.';
  }
  function next(c, n, utc) {
    var out = [], d = new Date(); d.setSeconds(0, 0); d.setMinutes(d.getMinutes() + 1);
    var G = utc ? { mo: 'getUTCMonth', da: 'getUTCDate', wd: 'getUTCDay', h: 'getUTCHours', mi: 'getUTCMinutes' } : { mo: 'getMonth', da: 'getDate', wd: 'getDay', h: 'getHours', mi: 'getMinutes' };
    for (var guard = 0; out.length < n && guard < 600000; guard++) {
      var dm = c.dom.set[d[G.da]()], dw = c.dow.set[d[G.wd]()];
      var dayOk = (c.dom.any && c.dow.any) ? true : c.dom.any ? dw : c.dow.any ? dm : (dm || dw);
      if (!c.mon.set[d[G.mo]() + 1] || !dayOk) { d.setTime(d.getTime() + 864e5 - (d[G.h]() * 60 + d[G.mi]()) * 6e4); continue; }
      if (!c.hour.set[d[G.h]()]) { d.setTime(d.getTime() + (60 - d[G.mi]()) * 6e4); continue; }
      if (c.min.set[d[G.mi]()]) out.push(new Date(d.getTime()));
      d.setTime(d.getTime() + 6e4);
    }
    return out;
  }
  function run() {
    var st = $('#cr-st'), utc = $('#cr-utc').checked;
    try {
      var c = parse($('#cr-in').value);
      $('#cr-txt').textContent = describe(c);
      var opts = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
      if (utc) opts.timeZone = 'UTC';
      $('#cr-next').textContent = next(c, 10, utc).map(function (d) { return d.toLocaleString(undefined, opts); }).join('\n') || 'No run found in the next year.';
      TB.status(st, utc ? 'Times in UTC.' : 'Times in ' + Intl.DateTimeFormat().resolvedOptions().timeZone + '.', 'ok');
    } catch (e) { $('#cr-txt').textContent = ''; $('#cr-next').textContent = ''; TB.status(st, e.message, 'err'); }
  }
  $('#cr-in').addEventListener('input', run);
  $('#cr-utc').addEventListener('change', run);
  $('#cr-pre').addEventListener('change', function () { if (this.value) { $('#cr-in').value = this.value; run(); } });
  run();
})();
