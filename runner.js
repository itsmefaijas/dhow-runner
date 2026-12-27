/* Dhow Runner game engine: pure, seeded, frame-rate independent. Browser: window.Runner. Node: require('./runner.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Runner = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var W = 480, H = 270, BOAT = { x: 70, w: 44, h: 22 }, LANES = [60, 135, 210];
  function rng(seed) { var s = (seed >>> 0) || 7; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  var MODES = { calm: { name: 'Calm sea', mult: 0.8 }, normal: { name: 'Normal', mult: 1 }, storm: { name: 'Storm', mult: 1.25 } };
  var POWERS = { shield: { name: 'Shield', icon: '🛡️', secs: 0, text: 'survives one rock' }, magnet: { name: 'Magnet', icon: '🧲', secs: 6, text: 'pulls pearls to you' }, slow: { name: 'Calm wind', icon: '🌬️', secs: 5, text: 'slows the sea' } };
  function create(seed, mode) { return { t: 0, dist: 0, speed: 120, lane: 1, y: LANES[1], things: [], pearls: 0, alive: true, next: 1.2, r: rng(seed), lives: 1, mode: MODES[mode] ? mode : 'normal', shield: false, magnet: 0, slow: 0, lastPower: 0 }; }
  /** speed grows from 120 to 360 px/s over the run */
  function speedAt(dist) { return Math.min(360, 120 + dist / 25); }
  function move(s, dir) { if (!s.alive) return s; s.lane = Math.max(0, Math.min(2, s.lane + dir)); return s; }
  function boatBox(s) { return { x: BOAT.x - BOAT.w / 2, y: s.y - BOAT.h / 2, w: BOAT.w, h: BOAT.h }; }
  function hit(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function spawn(s) {
    var free = [0, 1, 2], rocks = s.dist > 1500 && s.r() < 0.35 ? 2 : 1;
    for (var k = 0; k < rocks; k++) { var li = free.splice(Math.floor(s.r() * free.length), 1)[0]; s.things.push({ kind: 'rock', lane: li, x: W + 30, y: LANES[li] - 16, w: 34, h: 32 }); }
    if (s.r() < 0.6) { var pl = free[Math.floor(s.r() * free.length)]; s.things.push({ kind: 'pearl', lane: pl, x: W + 30 + s.r() * 60, y: LANES[pl] - 8, w: 16, h: 16 }); }
    else if (s.dist - s.lastPower > 1200 && s.r() < 0.5) { var kinds = Object.keys(POWERS), k2 = kinds[Math.floor(s.r() * kinds.length)], pp = free[Math.floor(s.r() * free.length)]; s.lastPower = s.dist; s.things.push({ kind: 'power', power: k2, lane: pp, x: W + 40, y: LANES[pp] - 10, w: 20, h: 20 }); }
    s.next = Math.max(0.45, 1.3 - s.dist / 6000) + s.r() * 0.5;
  }
  /** advance by dt seconds; returns list of events ('pearl'|'crash') */
  function step(s, dt) {
    var ev = []; if (!s.alive) return ev; dt = Math.min(dt, 0.05);
    s.t += dt; s.speed = speedAt(s.dist) * MODES[s.mode || 'normal'].mult * (s.slow > 0 ? 0.6 : 1); s.dist += s.speed * dt;
    if (s.magnet > 0) s.magnet = Math.max(0, s.magnet - dt); if (s.slow > 0) s.slow = Math.max(0, s.slow - dt);
    var target = LANES[s.lane]; s.y += (target - s.y) * Math.min(1, dt * 14);
    s.next -= dt; if (s.next <= 0) spawn(s);
    var box = boatBox(s);
    s.things = s.things.filter(function (o) {
      o.x -= s.speed * dt; if (o.x + o.w < -10) return false;
      if (o.kind === 'pearl' && s.magnet > 0 && o.x - BOAT.x < 140 && o.x > BOAT.x - 20) { o.y += (s.y - 8 - o.y) * Math.min(1, dt * 10); }
      if (hit(box, o)) {
        if (o.kind === 'pearl') { s.pearls++; ev.push('pearl'); return false; }
        if (o.kind === 'power') { if (o.power === 'shield') s.shield = true; else s[o.power] = POWERS[o.power].secs; ev.push('power:' + o.power); return false; }
        if (s.shield) { s.shield = false; ev.push('shield'); return false; }
        s.alive = false; ev.push('crash');
      }
      return true;
    });
    return ev;
  }
  /** distance in metres (1 m = 10 px) plus 25 m bonus per pearl */
  function score(s) { return Math.floor(s.dist / 10) + s.pearls * 25; }
  /** milestones shown while sailing */
  function milestone(prevDist, dist) { var a = Math.floor(prevDist / 5000), b = Math.floor(dist / 5000); return b > a ? b * 500 : 0; }
  /** sky colours that move from day through sunset to night as you sail */
  function sky(dist) { var t = (dist / 30000) % 1, stops = [[127, 211, 247, 30, 159, 230], [255, 179, 102, 214, 93, 79], [20, 30, 70, 11, 31, 51], [127, 211, 247, 30, 159, 230]], i = Math.floor(t * 3), f = t * 3 - i, a = stops[i], b = stops[i + 1], mix = function (k) { return Math.round(a[k] + (b[k] - a[k]) * f); }; return { top: 'rgb(' + mix(0) + ',' + mix(1) + ',' + mix(2) + ')', bottom: 'rgb(' + mix(3) + ',' + mix(4) + ',' + mix(5) + ')', night: i === 1 && f > 0.6 || i === 2 && f < 0.7 }; }
  /** lifetime totals after a run */
  function addRun(st, s) { st = st || { runs: 0, pearls: 0, dist: 0, best: 0, shields: 0 }; st.runs++; st.pearls += s.pearls; st.dist += Math.floor(s.dist / 10); st.best = Math.max(st.best, score(s)); return st; }
  var BADGES = [['first', 'First voyage', function (t) { return t.runs >= 1; }], ['m500', 'Sail 500 m in one run', function (t) { return t.best >= 500; }], ['m2000', 'Reach 2,000 m', function (t) { return t.best >= 2000; }], ['m5000', 'Reach 5,000 m', function (t) { return t.best >= 5000; }],
    ['p50', 'Collect 50 pearls in all', function (t) { return t.pearls >= 50; }], ['p500', 'Collect 500 pearls in all', function (t) { return t.pearls >= 500; }], ['runs10', 'Sail 10 times', function (t) { return t.runs >= 10; }], ['km20', 'Sail 20 km in all', function (t) { return t.dist >= 20000; }]];
  function badges(t) { t = t || {}; return BADGES.map(function (b) { return { id: b[0], name: b[1], done: !!b[2](t) }; }); }
  /** keep the top 5 runs, newest wins ties */
  function topRuns(list, entry) { return (list || []).concat([entry]).sort(function (a, b) { return b.score - a.score; }).slice(0, 5); }
  return { MODES: MODES, POWERS: POWERS, milestone: milestone, sky: sky, addRun: addRun, badges: badges, topRuns: topRuns, W: W, H: H, BOAT: BOAT, LANES: LANES, rng: rng, create: create, speedAt: speedAt, move: move, step: step, score: score, hit: hit, boatBox: boatBox };
});
