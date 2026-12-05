// Control for sim-check.mjs: the same check on the page with the steering rule broken, so the car aims straight up
// the screen instead of along the road's tangent (only the pull back to the centre line is left). It must fail.
import { check, pageSim } from './sim-check.mjs';

const broken = pageSim().replace('const want = roadAngle(c.y + 0.15 * c.v, seed) - ', 'const want = Math.PI / 2 - ');
if (broken === pageSim()) throw new Error('control could not find the steering rule to break');
check(broken);
console.log('control passed: sim-check cannot tell a car that ignores the road tangent');
