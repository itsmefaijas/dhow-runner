/* Dhow Runner game engine: pure, seeded, frame-rate independent. Browser: window.Runner. Node: require('./runner.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Runner = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var W = 480, H = 270, BOAT = { x: 70, w: 44, h: 22 }, LANES = [60, 135, 210];
  function rng(seed) { var s = (seed >>> 0) || 7; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function create(seed) { return { t: 0, dist: 0, speed: 120, lane: 1, y: LANES[1], things: [], pearls: 0, alive: true, next: 1.2, r: rng(seed), lives: 1 }; }
  /** speed grows from 120 to 360 px/s over the run */
  function speedAt(dist) { return Math.min(360, 120 + dist / 25); }
  function move(s, dir) { if (!s.alive) return s; s.lane = Math.max(0, Math.min(2, s.lane + dir)); return s; }
  function boatBox(s) { return { x: BOAT.x - BOAT.w / 2, y: s.y - BOAT.h / 2, w: BOAT.w, h: BOAT.h }; }
  function hit(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function spawn(s) {
    var free = [0, 1, 2], rocks = s.dist > 1500 && s.r() < 0.35 ? 2 : 1;
    for (var k = 0; k < rocks; k++) { var li = free.splice(Math.floor(s.r() * free.length), 1)[0]; s.things.push({ kind: 'rock', lane: li, x: W + 30, y: LANES[li] - 16, w: 34, h: 32 }); }
    if (s.r() < 0.6) { var pl = free[Math.floor(s.r() * free.length)]; s.things.push({ kind: 'pearl', lane: pl, x: W + 30 + s.r() * 60, y: LANES[pl] - 8, w: 16, h: 16 }); }
    s.next = Math.max(0.45, 1.3 - s.dist / 6000) + s.r() * 0.5;
  }
  /** advance by dt seconds; returns list of events ('pearl'|'crash') */
  function step(s, dt) {
    var ev = []; if (!s.alive) return ev; dt = Math.min(dt, 0.05);
    s.t += dt; s.speed = speedAt(s.dist); s.dist += s.speed * dt;
    var target = LANES[s.lane]; s.y += (target - s.y) * Math.min(1, dt * 14);
    s.next -= dt; if (s.next <= 0) spawn(s);
    var box = boatBox(s);
    s.things = s.things.filter(function (o) {
      o.x -= s.speed * dt; if (o.x + o.w < -10) return false;
      if (hit(box, o)) { if (o.kind === 'pearl') { s.pearls++; ev.push('pearl'); return false; } s.alive = false; ev.push('crash'); }
      return true;
    });
    return ev;
  }
  /** distance in metres (1 m = 10 px) plus 25 m bonus per pearl */
  function score(s) { return Math.floor(s.dist / 10) + s.pearls * 25; }
  return { W: W, H: H, BOAT: BOAT, LANES: LANES, rng: rng, create: create, speedAt: speedAt, move: move, step: step, score: score, hit: hit, boatBox: boatBox };
});
