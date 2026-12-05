// Known-answer check for the drive simulation in ../index.html. It cuts the block between `// SIM-START` and
// `// SIM-END` out of the page itself, so it tests the code the page runs. Hand-worked answers:
// 1. rng(1) is deterministic and stays in 0..1; two drives built from the same seed are identical after 300 steps.
// 2. The car stays on the road: at 10, 40, 80 and 120 km/h for 60 s its centre never strays more than
//    ROAD_W / 2 - CAR_W / 2 (2.7 m) from the centre line, so the whole body stays on the dirt.
// 3. The heading follows the tangent: after the first second the car's heading is always within 0.2 rad of
//    roadAngle at its position, and over the minute the tangent itself swings by more than 0.5 rad (the road bends).
// 4. Headlights: on at night (12 m ahead on the centre line is lit, 5 m behind is dark), off by day (nothing lit).
//    In auto they are on at 0 s, off at 45 s (day) and back on at 75 s (after dusk).
// 5. A night honk 5 m from a firefly scatters it (startled for SCARE_TIME, pushed away from the click) and leaves one
//    40 m away alone; a day honk sends a perched bird 5 m away flying off and leaves one 40 m away perched.
//    A honk also flashes the high beams: 40 m ahead is lit only during the flash.
// 6. The drive is endless: after 4 km at 120 km/h all 40 fireflies and 8 birds are still around the view.
// 7. The car draws more than 100 points under the canopy; the status line reads like
//    "forest drive · night · 40 km/h · 0.67 km driven · fireflies N lit · headlights on".
// Usage: node sim-check.mjs           (checks the page)
//        control: node control-sim.mjs (same check with the car steering straight up instead of along the road; must fail)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
export const pageSim = () => {
  const html = readFileSync(here('../index.html'), 'utf8');
  const m = html.match(/\/\/ SIM-START[\s\S]*?\/\/ SIM-END/);
  assert.ok(m, 'SIM-START ... SIM-END block not found in index.html');
  return m[0];
};

const NAMES = ['rng', 'makeSim', 'stepSim', 'honk', 'emit', 'roadX', 'roadAngle', 'wrapAngle', 'headlightOn', 'headlightAt',
               'statusText', 'ROAD_W', 'CAR_W', 'SCARE_TIME', 'FIREFLIES', 'BIRDS'];
const load = (code) => new Function(`${code}\nconst headlightOn = headlightsOn;\nreturn { ${NAMES.join(', ')} };`)();
const run = (S, sim, seconds) => { for (let i = 0; i < Math.round(seconds * 30); i++) S.stepSim(sim, 1 / 30); };
// A point `ahead` metres in front of the car's centre along its heading, and `side` metres to its left.
const carPoint = (sim, ahead, side = 0) => {
  const c = sim.car;
  return [c.x + Math.cos(c.h) * ahead - Math.sin(c.h) * side, c.y + Math.sin(c.h) * ahead + Math.cos(c.h) * side];
};

export function check(code) {
  const S = load(code);

  // 1. determinism
  const r1 = S.rng(1), r2 = S.rng(1);
  for (let i = 0; i < 1000; i++) { const v = r1(); assert.ok(v >= 0 && v < 1, `rng value ${v} outside 0..1`); assert.equal(v, r2()); }
  const d1 = S.makeSim(1.6, 3), d2 = S.makeSim(1.6, 3);
  run(S, d1, 10); run(S, d2, 10);
  assert.deepEqual([d1.car, d1.flies.map((f) => [f.x, f.y])], [d2.car, d2.flies.map((f) => [f.x, f.y])], 'same seed gave different drives');

  // 2 + 3. on the road, heading along the tangent
  const limit = S.ROAD_W / 2 - S.CAR_W / 2;
  for (const kmh of [10, 40, 80, 120]) {
    const sim = S.makeSim(1.6, 1, 'night', kmh);
    let maxOff = 0, maxErr = 0, lo = Infinity, hi = -Infinity;
    for (let i = 0; i < 60 * 30; i++) {
      S.stepSim(sim, 1 / 30);
      const c = sim.car, tangent = S.roadAngle(c.y, 1);
      maxOff = Math.max(maxOff, Math.abs(c.x - S.roadX(c.y, 1)));
      if (i >= 30) maxErr = Math.max(maxErr, Math.abs(S.wrapAngle(c.h - tangent)));
      lo = Math.min(lo, tangent); hi = Math.max(hi, tangent);
    }
    assert.ok(maxOff < limit, `at ${kmh} km/h the car strayed ${maxOff.toFixed(2)} m from the centre line (limit ${limit} m)`);
    assert.ok(maxErr < 0.2, `at ${kmh} km/h the heading was ${maxErr.toFixed(3)} rad off the road tangent`);
    if (kmh >= 40) assert.ok(hi - lo > 0.5, `the road tangent only swung ${(hi - lo).toFixed(2)} rad over a minute at ${kmh} km/h`);
  }

  // 4. headlights
  const night = S.makeSim(1.6, 1, 'night');
  assert.equal(S.headlightOn(night), true, 'headlights off at night');
  assert.ok(S.headlightAt(night, ...carPoint(night, 12)) > 0.3, 'nothing lit 12 m ahead at night');
  assert.equal(S.headlightAt(night, ...carPoint(night, -5)), 0, 'the headlights lit the road behind the car');
  const day = S.makeSim(1.6, 1, 'day');
  assert.equal(S.headlightOn(day), false, 'headlights on in the day');
  assert.equal(S.headlightAt(day, ...carPoint(day, 12)), 0, 'headlight light 12 m ahead in the day');
  const auto = S.makeSim(1.6, 1, 'auto');
  assert.equal(S.headlightOn(auto), true, 'auto: headlights off at 0 s (night)');
  run(S, auto, 45);
  assert.equal(S.headlightOn(auto), false, 'auto: headlights still on at 45 s (day)');
  run(S, auto, 30);
  assert.equal(S.headlightOn(auto), true, 'auto: headlights still off at 75 s (after dusk)');

  // 5. honk: fireflies at night, birds by day, high beams either way
  const n = S.makeSim(1.6, 1, 'night');
  n.flies.forEach((f) => { f.x = n.car.x + 500; f.y = n.car.y; });
  const [cx, cy] = carPoint(n, 20, 10);
  Object.assign(n.flies[0], { x: cx + 5, y: cy, vx: 0, vy: 0 });
  Object.assign(n.flies[1], { x: cx - 40, y: cy, vx: 0, vy: 0 });
  assert.equal(S.headlightAt(n, ...carPoint(n, 40)), 0, '40 m ahead lit before the flash');
  assert.equal(S.honk(n, cx, cy), 'honk: 1 fireflies scattered');
  assert.equal(n.flies[0].scared, S.SCARE_TIME, 'the near firefly was not startled');
  assert.ok(n.flies[0].vx > 5, `the near firefly was not pushed away (vx ${n.flies[0].vx})`);
  assert.equal(n.flies[1].scared, 0, 'the firefly 40 m away was startled');
  assert.ok(S.headlightAt(n, ...carPoint(n, 40)) > 0, 'the high beams did not reach 40 m during the flash');
  const b = S.makeSim(1.6, 1, 'day');
  b.birds.forEach((x) => { x.x = b.car.x + 500; x.mode = 'perch'; x.timer = 99; });
  Object.assign(b.birds[0], { x: cx, y: cy + 5 });
  Object.assign(b.birds[1], { x: cx, y: cy + 40 });
  assert.equal(S.honk(b, cx, cy), 'honk: 1 birds flew off');
  assert.equal(b.birds[0].mode, 'fly', 'the near bird stayed perched');
  assert.ok(b.birds[0].vy > 10, `the near bird did not fly away from the click (vy ${b.birds[0].vy})`);
  assert.equal(b.birds[1].mode, 'perch', 'the bird 40 m away flew off');

  // 6. endless drive keeps its animals near the view
  const far = S.makeSim(1.6, 2, 'night', 120);
  run(S, far, 120);
  assert.ok(far.car.s > 3900, `only ${far.car.s.toFixed(0)} m driven in 2 minutes at 120 km/h`);
  assert.equal(far.flies.length, S.FIREFLIES);
  assert.equal(far.birds.length, S.BIRDS);
  for (const f of far.flies) assert.ok(f.y > far.camY - 10 && f.y < far.camY + far.Hu + 31, `a firefly was left behind at y ${f.y}`);

  // 7. drawing and status
  const s7 = S.makeSim(1.6, 1, 'night');
  run(S, s7, 60);
  const layers = [0, 0, 0];
  S.emit(s7, (x, y, r, g, bl, size, layer) => { layers[layer]++; assert.ok(size > 0 && Number.isFinite(x + y + r + g + bl)); });
  assert.ok(layers[0] > 100, `the car drew only ${layers[0]} points`);
  assert.ok(layers[2] >= S.FIREFLIES, 'no firefly glow at night');
  assert.match(S.statusText(s7), /^forest drive · night · 40 km\/h · 0\.67 km driven · fireflies \d+ lit · headlights on$/);
  return true;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  check(pageSim());
  console.log('sim-check passed: determinism, car on the road at 10-120 km/h, heading along the tangent, headlights night/day/auto, honk scatter and high beams, endless drive, drawing and status');
}
