const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../runner.js');
test('moves and clamps lanes', () => {
  const s = R.create(1); R.move(s, -1); R.move(s, -1); assert.equal(s.lane, 0); R.move(s, 5); assert.equal(s.lane, 2);
  for (let i = 0; i < 30; i++) R.step(s, 0.016); assert.ok(Math.abs(s.y - R.LANES[2]) < 2);
});
test('speed ramps and caps', () => { assert.equal(R.speedAt(0), 120); assert.equal(R.speedAt(100000), 360); });
test('pearl and crash', () => {
  const s = R.create(2); s.next = 99;
  s.things.push({ kind: 'pearl', lane: 1, x: 80, y: R.LANES[1] - 8, w: 16, h: 16 });
  assert.deepEqual(R.step(s, 0.01), ['pearl']); assert.equal(s.pearls, 1);
  s.things.push({ kind: 'rock', lane: 1, x: 70, y: R.LANES[1] - 16, w: 34, h: 32 });
  assert.deepEqual(R.step(s, 0.01), ['crash']); assert.equal(s.alive, false); assert.deepEqual(R.step(s, 0.01), []);
});
test('spawns always leave a free lane and dodging survives', () => {
  for (let seed = 1; seed < 40; seed++) {
    const s = R.create(seed);
    for (let f = 0; f < 60 * 60 && s.alive; f++) {
      // simple bot: pick the lane whose nearest rock is farthest ahead
      const ahead = [0, 1, 2].map(l => Math.min(...s.things.filter(o => o.kind === 'rock' && o.lane === l && o.x + o.w > R.BOAT.x - 30).map(o => o.x), 9999));
      const best = ahead.indexOf(Math.max(...ahead)), dir = Math.sign(best - s.lane), nb = s.lane + dir;
      if (dir && ahead[nb] - R.BOAT.x > 60) R.move(s, dir);
      R.step(s, 1 / 60);
      const byX = {}; s.things.filter(o => o.kind === 'rock').forEach(o => { const k = Math.round(o.x); byX[k] = (byX[k] || 0) + 1; });
      assert.ok(Object.values(byX).every(c => c < 3), 'never 3 rocks in one column');
    }
    assert.ok(s.dist > 2000, 'bot travelled ' + s.dist + ' seed ' + seed);
  }
});
test('power-ups', () => {
  const s = R.create(3); s.next = 99;
  s.things.push({ kind: 'power', power: 'shield', lane: 1, x: 80, y: R.LANES[1] - 10, w: 20, h: 20 }); assert.deepEqual(R.step(s, 0.01), ['power:shield']); assert.ok(s.shield);
  s.things.push({ kind: 'rock', lane: 1, x: 70, y: R.LANES[1] - 16, w: 34, h: 32 }); assert.deepEqual(R.step(s, 0.01), ['shield']); assert.ok(s.alive); assert.equal(s.shield, false);
  s.things.push({ kind: 'power', power: 'slow', lane: 1, x: 80, y: R.LANES[1] - 10, w: 20, h: 20 }); R.step(s, 0.01); assert.equal(s.slow, 5); R.step(s, 0.01); assert.ok(s.speed < R.speedAt(s.dist));
  s.things.push({ kind: 'power', power: 'magnet', lane: 1, x: 80, y: R.LANES[1] - 10, w: 20, h: 20 }); R.step(s, 0.01); assert.ok(s.magnet > 5.9);
  s.things.push({ kind: 'pearl', lane: 0, x: 150, y: R.LANES[0] - 8, w: 16, h: 16 }); let got = 0; for (let i = 0; i < 60; i++) got += R.step(s, 1 / 60).filter(e => e === 'pearl').length; assert.equal(got, 1);
});
test('modes, milestones, sky, totals, badges, top runs', () => {
  const c = R.create(5, 'calm'), n = R.create(5, 'storm'); R.step(c, 0.01); R.step(n, 0.01); assert.ok(c.speed < n.speed);
  assert.equal(R.milestone(4990, 5010), 500); assert.equal(R.milestone(100, 200), 0);
  assert.match(R.sky(0).top, /^rgb\(127,211,247\)$/); assert.equal(typeof R.sky(15000).night, 'boolean');
  const t = R.addRun(null, { pearls: 60, dist: 6000 }); assert.deepEqual(t, { runs: 1, pearls: 60, dist: 600, best: 600 + 60 * 25, shields: 0 });
  const b = R.badges(t); assert.equal(b.find(x => x.id === 'p50').done, true); assert.equal(b.find(x => x.id === 'm5000').done, false);
  let top = []; [5, 9, 1, 7, 3, 8].forEach(v => top = R.topRuns(top, { score: v })); assert.deepEqual(top.map(x => x.score), [9, 8, 7, 5, 3]);
});
