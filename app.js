(function () {
  'use strict';
  var R = window.Runner, $ = function (id) { return document.getElementById(id); }, cv = $('c'), ctx = cv.getContext('2d'), K = cv.width / R.W;
  var s = null, running = false, paused = false, last = 0, BK = 'dhow-runner-best', best = +(localStorage.getItem(BK) || 0), wave = 0;
  var raf = window.requestAnimationFrame ? function (f) { return window.requestAnimationFrame(f); } : function (f) { return setTimeout(function () { f(Date.now()); }, 16); };
  function hud() { $('score').textContent = (s ? R.score(s) : 0) + ' m'; $('pearls').textContent = '⚪ ' + (s ? s.pearls : 0); $('best').textContent = 'Best ' + best + ' m'; }
  function draw() {
    ctx.setTransform(K, 0, 0, K, 0, 0);
    var g = ctx.createLinearGradient(0, 0, 0, R.H); g.addColorStop(0, '#7fd3f7'); g.addColorStop(0.22, '#1E9FE6'); g.addColorStop(1, '#0B4F7A'); ctx.fillStyle = g; ctx.fillRect(0, 0, R.W, R.H);
    ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(R.W - 60, 26, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; var off = (wave % 40);
    R.LANES.forEach(function (y) { for (var x = -off; x < R.W; x += 40) { ctx.beginPath(); ctx.moveTo(x, y + 18); ctx.quadraticCurveTo(x + 10, y + 13, x + 20, y + 18); ctx.stroke(); } });
    if (!s) return;
    s.things.forEach(function (o) {
      if (o.kind === 'rock') { ctx.fillStyle = '#5d6d7e'; ctx.beginPath(); ctx.moveTo(o.x, o.y + o.h); ctx.lineTo(o.x + 6, o.y + 8); ctx.lineTo(o.x + 15, o.y); ctx.lineTo(o.x + 27, o.y + 6); ctx.lineTo(o.x + o.w, o.y + o.h); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#85929e'; ctx.fillRect(o.x + 12, o.y + 6, 6, 5); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(o.x - 2, o.y + o.h - 3, o.w + 4, 3); }
      else { ctx.fillStyle = '#fdfefe'; ctx.beginPath(); ctx.arc(o.x + 8, o.y + 8, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#d6eaf8'; ctx.beginPath(); ctx.arc(o.x + 6, o.y + 6, 2.5, 0, Math.PI * 2); ctx.fill(); }
    });
    var bx = R.BOAT.x, by = s.y, tilt = (R.LANES[s.lane] - s.y) * 0.01;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(-tilt);
    ctx.fillStyle = '#8e5a2b'; ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(24, -2); ctx.lineTo(16, 10); ctx.lineTo(-18, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6b4220'; ctx.fillRect(-18, 6, 34, 2);
    ctx.strokeStyle = '#4a2f17'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.stroke();
    ctx.fillStyle = '#fbf3e4'; ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(14, -34); ctx.lineTo(4, -4); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function frame(now) {
    if (!running) return;
    var dt = last ? (now - last) / 1000 : 0; last = now;
    if (!paused) { wave += dt * s.speed * 0.4; var ev = R.step(s, dt); if (ev.indexOf('crash') >= 0) return end(); hud(); }
    draw(); raf(frame);
  }
  function start() { s = R.create((Date.now() & 0xffff) + 1); running = true; paused = false; last = 0; $('ov').hidden = true; $('pause').textContent = 'Pause'; hud(); raf(frame); }
  function end() {
    running = false; draw(); var sc = R.score(s), nb = sc > best; if (nb) { best = sc; try { localStorage.setItem(BK, String(best)); } catch (e) {} }
    $('ovTitle').textContent = nb ? 'New best: ' + sc + ' m!' : 'Crashed at ' + sc + ' m'; $('ovText').textContent = 'You collected ' + s.pearls + ' pearl' + (s.pearls === 1 ? '' : 's') + ' and sailed ' + Math.floor(s.dist / 10) + ' m.'; $('go').textContent = 'Sail again'; $('ov').hidden = false; hud();
  }
  function steer(d) { if (running && !paused) R.move(s, d); }
  function togglePause() { if (!running) return; paused = !paused; $('pause').textContent = paused ? 'Resume' : 'Pause'; }
  document.addEventListener('keydown', function (e) {
    var k = e.key; if (k === 'ArrowUp' || k === 'w' || k === 'W') { steer(-1); e.preventDefault(); } else if (k === 'ArrowDown' || k === 's' || k === 'S') { steer(1); e.preventDefault(); }
    else if (k === 'p' || k === 'P') togglePause(); else if ((k === 'Enter' || k === ' ') && !running) { start(); e.preventDefault(); }
  });
  var sy = null;
  cv.addEventListener('pointerdown', function (e) { sy = e.clientY; });
  cv.addEventListener('pointerup', function (e) { var r = cv.getBoundingClientRect(), d = e.clientY - (sy == null ? e.clientY : sy); if (Math.abs(d) > 20) steer(d > 0 ? 1 : -1); else steer(e.clientY - r.top < r.height / 2 ? -1 : 1); sy = null; });
  $('up').onclick = function () { steer(-1); }; $('down').onclick = function () { steer(1); }; $('pause').onclick = togglePause; $('go').onclick = start;
  document.addEventListener('visibilitychange', function () { if (document.hidden && running && !paused) togglePause(); });
  window.DhowGame = { get state() { return s; } };
  draw(); hud();
})();
