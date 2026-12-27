(function () {
  'use strict';
  var R = window.Runner, $ = function (id) { return document.getElementById(id); }, cv = $('c'), ctx = cv.getContext('2d'), K = cv.width / R.W;
  var s = null, running = false, paused = false, last = 0, BK = 'dhow-runner-best', best = +(localStorage.getItem(BK) || 0), wave = 0, TK = 'dhow-runner-totals', RK = 'dhow-runner-top', ac = null, daily = false, liveT = null;
  function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function beep(f, d, type) { if (!$('sound').checked) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); var o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.value = 0.05; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + (d || 0.08)); } catch (e) {} }
  function live(t) { var el = $('live'); el.textContent = t; el.hidden = false; clearTimeout(liveT); liveT = setTimeout(function () { el.hidden = true; }, 1600); }
  function records() {
    var t = load(TK, null), top = load(RK, []), tb = $('totals'); tb.textContent = '';
    [['Runs', t ? t.runs : 0], ['Pearls in all', t ? t.pearls : 0], ['Sailed in all', (t ? t.dist : 0) + ' m'], ['Best', best + ' m']].forEach(function (x) { var d = document.createElement('div'), b = document.createElement('b'); b.textContent = x[1]; d.appendChild(b); d.appendChild(document.createTextNode(x[0])); tb.appendChild(d); });
    var ol = $('top'); ol.textContent = ''; top.forEach(function (r) { var li = document.createElement('li'); li.textContent = r.score + ' m · ' + r.pearls + ' pearls · ' + (R.MODES[r.mode] ? R.MODES[r.mode].name : '') + (r.daily ? " · today's sea" : '') + ' · ' + r.date; ol.appendChild(li); }); if (!top.length) ol.appendChild(document.createElement('li')).textContent = 'No runs yet.';
    var bx = $('badges'); bx.textContent = ''; R.badges(t || {}).forEach(function (b) { var sp = document.createElement('span'); sp.className = 'badge' + (b.done ? ' done' : ''); sp.textContent = (b.done ? '🏅 ' : '🔒 ') + b.name; bx.appendChild(sp); });
  }
  var raf = window.requestAnimationFrame ? function (f) { return window.requestAnimationFrame(f); } : function (f) { return setTimeout(function () { f(Date.now()); }, 16); };
  function hud() { $('score').textContent = (s ? R.score(s) : 0) + ' m'; $('pearls').textContent = '⚪ ' + (s ? s.pearls : 0); $('best').textContent = 'Best ' + best + ' m'; var p = []; if (s) { if (s.shield) p.push('🛡️'); if (s.magnet > 0) p.push('🧲 ' + Math.ceil(s.magnet)); if (s.slow > 0) p.push('🌬️ ' + Math.ceil(s.slow)); } $('power').textContent = p.join('  '); }
  function draw() {
    ctx.setTransform(K, 0, 0, K, 0, 0);
    var sk = R.sky(s ? s.dist : 0), g = ctx.createLinearGradient(0, 0, 0, R.H); g.addColorStop(0, sk.top); g.addColorStop(0.22, sk.bottom); g.addColorStop(1, '#0B4F7A'); ctx.fillStyle = g; ctx.fillRect(0, 0, R.W, R.H);
    if (sk.night) { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (var st = 0; st < 18; st++) ctx.fillRect((st * 97) % R.W, (st * 37) % 40 + 4, 1.5, 1.5); ctx.fillStyle = '#f4f1de'; ctx.beginPath(); ctx.arc(R.W - 60, 24, 12, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(R.W - 60, 26, 16, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; var off = (wave % 40);
    R.LANES.forEach(function (y) { for (var x = -off; x < R.W; x += 40) { ctx.beginPath(); ctx.moveTo(x, y + 18); ctx.quadraticCurveTo(x + 10, y + 13, x + 20, y + 18); ctx.stroke(); } });
    if (!s) return;
    s.things.forEach(function (o) {
      if (o.kind === 'rock') { ctx.fillStyle = '#5d6d7e'; ctx.beginPath(); ctx.moveTo(o.x, o.y + o.h); ctx.lineTo(o.x + 6, o.y + 8); ctx.lineTo(o.x + 15, o.y); ctx.lineTo(o.x + 27, o.y + 6); ctx.lineTo(o.x + o.w, o.y + o.h); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#85929e'; ctx.fillRect(o.x + 12, o.y + 6, 6, 5); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(o.x - 2, o.y + o.h - 3, o.w + 4, 3); }
      else if (o.kind === 'power') { ctx.fillStyle = o.power === 'shield' ? '#2ecc71' : o.power === 'magnet' ? '#e74c3c' : '#9b59b6'; ctx.beginPath(); ctx.arc(o.x + 10, o.y + 10, 10, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText(o.power === 'shield' ? 'S' : o.power === 'magnet' ? 'M' : 'W', o.x + 10, o.y + 14); }
      else { ctx.fillStyle = '#fdfefe'; ctx.beginPath(); ctx.arc(o.x + 8, o.y + 8, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#d6eaf8'; ctx.beginPath(); ctx.arc(o.x + 6, o.y + 6, 2.5, 0, Math.PI * 2); ctx.fill(); }
    });
    var bx = R.BOAT.x, by = s.y, tilt = (R.LANES[s.lane] - s.y) * 0.01;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(-tilt);
    ctx.fillStyle = '#8e5a2b'; ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(24, -2); ctx.lineTo(16, 10); ctx.lineTo(-18, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6b4220'; ctx.fillRect(-18, 6, 34, 2);
    ctx.strokeStyle = '#4a2f17'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.stroke();
    ctx.fillStyle = '#fbf3e4'; ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(14, -34); ctx.lineTo(4, -4); ctx.closePath(); ctx.fill();
    if (s.shield) { ctx.strokeStyle = 'rgba(46,204,113,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, -8, 32, 26, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }
  function frame(now) {
    if (!running) return;
    var dt = last ? (now - last) / 1000 : 0; last = now;
    if (!paused) { wave += dt * s.speed * 0.4; var before = s.dist, ev = R.step(s, dt); if (ev.indexOf('crash') >= 0) { beep(120, 0.35, 'sawtooth'); return end(); }
      ev.forEach(function (e) { if (e === 'pearl') beep(880, 0.05); else if (e === 'shield') { beep(300, 0.15, 'square'); live('🛡️ Shield saved you!'); } else if (e.indexOf('power:') === 0) { var p = R.POWERS[e.slice(6)]; beep(600, 0.12); live(p.icon + ' ' + p.name + ': ' + p.text); } });
      var ms = R.milestone(before, s.dist); if (ms) { live('⛵ ' + ms + ' m sailed'); beep(520, 0.1); }
      hud(); }
    draw(); raf(frame);
  }
  function start(isDaily) { daily = isDaily === true; var seed = (Date.now() & 0xffff) + 1; if (daily) { var d = new Date(); seed = 13; (d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate()).split('').forEach(function (c) { seed = (seed * 31 + c.charCodeAt(0)) >>> 0; }); } s = R.create(seed, $('mode').value); running = true; paused = false; last = 0; $('ov').hidden = true; $('pause').textContent = 'Pause'; hud(); raf(frame); }
  function end() {
    running = false; draw(); var sc = R.score(s), nb = sc > best; if (nb) { best = sc; try { localStorage.setItem(BK, String(best)); } catch (e) {} }
    var before = R.badges(load(TK, {})).filter(function (b) { return b.done; }).length, tot = R.addRun(load(TK, null), s); store(TK, tot);
    store(RK, R.topRuns(load(RK, []), { score: sc, pearls: s.pearls, mode: s.mode, daily: daily, date: new Date().toLocaleDateString() }));
    var newB = R.badges(tot).filter(function (b) { return b.done; }).slice(before); records();
    $('ovTitle').textContent = nb ? 'New best: ' + sc + ' m!' : 'Crashed at ' + sc + ' m'; $('ovText').textContent = 'You collected ' + s.pearls + ' pearl' + (s.pearls === 1 ? '' : 's') + ' and sailed ' + Math.floor(s.dist / 10) + ' m.'; $('go').textContent = 'Sail again'; $('ov').hidden = false; hud();
    var t = $('toast'); t.hidden = !newB.length; t.textContent = newB.length ? '🏅 New badge: ' + newB.map(function (b) { return b.name; }).join(', ') : '';
  }
  function steer(d) { if (running && !paused) R.move(s, d); }
  function togglePause() { if (!running) return; paused = !paused; $('pause').textContent = paused ? 'Resume' : 'Pause'; }
  document.addEventListener('keydown', function (e) {
    var k = e.key; if (k === 'ArrowUp' || k === 'w' || k === 'W') { steer(-1); e.preventDefault(); } else if (k === 'ArrowDown' || k === 's' || k === 'S') { steer(1); e.preventDefault(); }
    else if (k === 'p' || k === 'P') togglePause(); else if ((k === 'Enter' || k === ' ') && !running && !/SELECT|INPUT|BUTTON/.test(e.target.tagName)) { start(); e.preventDefault(); }
  });
  var sy = null;
  cv.addEventListener('pointerdown', function (e) { sy = e.clientY; });
  cv.addEventListener('pointerup', function (e) { var r = cv.getBoundingClientRect(), d = e.clientY - (sy == null ? e.clientY : sy); if (Math.abs(d) > 20) steer(d > 0 ? 1 : -1); else steer(e.clientY - r.top < r.height / 2 ? -1 : 1); sy = null; });
  $('up').onclick = function () { steer(-1); }; $('down').onclick = function () { steer(1); }; $('pause').onclick = togglePause; $('go').onclick = function () { start(); }; $('daily').onclick = function () { start(true); };
  document.addEventListener('visibilitychange', function () { if (document.hidden && running && !paused) togglePause(); });
  window.DhowGame = { get state() { return s; } };
  draw(); hud(); records();
})();
