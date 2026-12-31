import assert from 'node:assert/strict'; import { way, crossed } from '../map/ways.js';
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const all = [], box = (up, X, Y, bw, bh, d) => { const n = { X, Y, bw, bh, up, kids: [], deep: up ? up.deep + 1 : 0 }; all.push(n); if (d) { const g = bw * .03, top = bh * .12, w = (bw - g * 4) / 3, h = (bh - top - g * 4) / 3; for (let i = 0; i < 9; i++) if (rnd() > .25) n.kids.push(box(n, X + g + i % 3 * (w + g), Y + top + g + (i / 3 | 0) * (h + g), w * (.6 + .4 * rnd()), h * (.6 + .4 * rnd()), d - 1)); } return n; };
box(null, 0, 0, 10000, 8000, 3); const rect = k => [k.X, k.Y, k.X + k.bw, k.Y + k.bh], walls = n => [[n.X, n.Y, n.X + n.bw, n.Y + n.bh * .12], ...n.kids.map(rect)], gap = n => n.bw * .03, holds = (a, b) => { while (b && b !== a) b = b.up; return !!b; };
let n = 0, over = 0; const t = performance.now();
for (let i = 0; i < 400; i++) {
  const a = all[1 + rnd() * (all.length - 1) | 0], b = all[1 + rnd() * (all.length - 1) | 0]; if (holds(a, b) || holds(b, a)) { assert.equal(way(a, b, walls, gap), null); continue; } const P = way(a, b, walls, gap); assert(P, 'a way is always found'); n++;
  for (let j = 1; j < P.length; j++) assert(Math.abs(P[j][0] - P[j - 1][0]) < 1e-6 || Math.abs(P[j][1] - P[j - 1][1]) < 1e-6, 'only along and up or down');
  for (const [p, r] of [[P[0], rect(a)], [P[P.length - 1], rect(b)]]) assert(Math.abs(p[0] - r[0]) < 1e-6 || Math.abs(p[0] - r[2]) < 1e-6 || Math.abs(p[1] - r[1]) < 1e-6 || Math.abs(p[1] - r[3]) < 1e-6, 'it begins and ends on the edge of its box');
  const mine = x => holds(x, a) || holds(x, b); for (const r of all) if (r.kids.length && mine(r)) over += crossed(P, [walls(r)[0], ...r.kids.filter(k => !mine(k)).map(rect)]); over += crossed(P, [rect(a), rect(b)]);
}
assert(n > 200); assert.equal(Math.round(over), 0, 'no line runs across a name or a box'); assert(performance.now() - t < 8000); console.log('ok');
