// Only the large parts: which those are, what is counted, and that no line and no number lies over a name. For tests/test_map.py
import assert from 'node:assert/strict';
import { hopes, large, MOST, route, row_stands } from '../map/large.js';
function tree(paths, lines) {
  const root = { path: '', name: 'r', dir: '', deep: 0, up: null, kids: [], links: [] }, at = new Map([['', root]]);
  const put = (path, more) => { const i = Math.max(path.lastIndexOf('/'), path.lastIndexOf('#')), dir = i < 0 ? '' : path.slice(0, i), up = at.get(dir) || put(dir, { dir }), n = { path, name: path.slice(i + 1), up, deep: up.deep + 1, kids: [], links: [], ...more }; up.kids.push(n); at.set(path, n); return n; };
  for (const path of paths) put(path, { file: path.split('#')[0] }); for (const [a, b, name = 'imports'] of lines) at.get(a).links.push({ to: at.get(b), name }); return root;
}
const some = (dir, n) => Array.from({ length: n }, (_, i) => `${dir}/f${i}.js`), from = (dir, n, to) => some(dir, n).map(f => [f, to]);
const P = [...some('packages/app', 20), 'packages/app/f0.js#C', 'packages/app/tests/t.js', 'packages/app/locales/de.js', ...some('packages/core', 8), ...some('packages/core/deep', 2), ...some('tools', 3), 'docs/a.md', 'docs/b.md', 'top.js', 'tests/x.js'];
const L = [...from('packages/app', 12, 'packages/core/f0.js'), ['packages/app/f0.js', 'packages/core/deep/f1.js'], ['packages/app/f0.js#C', 'packages/core/f0.js'], ['packages/app/tests/t.js', 'packages/core/f0.js'], ['tests/x.js', 'packages/core/f0.js'], ['top.js', 'packages/core/f0.js'], ['packages/core/deep/f0.js', 'packages/core/f1.js'], ...from('tools', 2, 'packages/app/f3.js'), ['packages/core/f2.js', 'packages/app/f1.js'], ['docs/a.md', 'docs/b.md', 'mentions']];
const o = large(tree(P, L)), tie = (a, b) => o.ties.find(t => t.a.n.path === a && t.b.n.path === b);
// "packages" holds nearly everything, so its folders are the parts, beside those around it: one depth
assert.deepEqual([...o.open].map(n => n.path), ['', 'packages']); assert.deepEqual(o.list.map(p => p.n.path).sort(), ['docs', 'packages/app', 'packages/core', 'tests', 'tools']);
// known before anything is read, so that the row above the map is there from the start, or never
assert.equal(hopes(tree(P, [])), 34); assert.equal(hopes(tree(['a/x.md', 'b/y.md', ...some('c', 9)], [])), 0);
// the row: as long as one can't know, then only where there is a picture, and never again by itself once it has gone; whoever asks for the picture has it
assert.deepEqual([[34, undefined], [34, {}], [34, null], [0, undefined], [0, null]].map(([hope, got]) => row_stands({ hope, got }, null, false)), [true, true, false, false, false]); assert.equal(row_stands({ hope: 34, got: {} }, null, true), false); assert.equal(row_stands({ hope: 34, got: undefined }, null, true), false); assert.equal(row_stands({ hope: 0, got: {} }, {}, true), true);
// files, each once; its class is the same file; tests apart; a line within a part or from a loose file isn't one between parts
assert.deepEqual(o.ties.map(t => [t.a.n.path, t.b.n.path, t.files]), [['packages/app', 'packages/core', 12], ['tools', 'packages/app', 2], ['packages/core', 'packages/app', 1]]); assert.equal(tie('packages/app', 'packages/core').tests, 1); assert.equal(tie('packages/app', 'packages/core').a.all, 20, 'without tests and translations'); assert.equal(tie('packages/core', 'packages/app').a.all, 10);
// where nothing but tests uses the other part there is no arrow, but the card of the way back must be able to say so
{ const t = large(tree([...some('a', 9), ...some('b', 9), ...some('c', 3), 'b/tests/t.js', 'b/tests/u.js'], [...from('a', 9, 'b/f0.js'), ...from('c', 2, 'b/f0.js'), ['b/tests/t.js', 'a/f0.js'], ['b/tests/u.js', 'a/f0.js']])); assert.deepEqual(t.tested.map(t => [t.a.n.path, t.b.n.path, t.files, t.tests]), [['b', 'a', 0, 2]]); assert.equal(t.ties.length, 2); }
// nothing to show where no two parts use each other, or only one does
assert.equal(large(tree(['a/x.js', 'b/y.js'], [])), null); assert.equal(large(tree(['a/x.js', 'b/y.js'], [['a/x.js', 'b/y.js']])), null);
const M = (dir, to) => Array.from({ length: 5 }, (_, i) => [`${dir}/${i}.md`, `${to}/0.md`, 'mentions']), D = ['a', 'b'].flatMap(d => M(d, d).map(x => x[0])); assert.equal(large(tree(D, [...M('a', 'b'), ...M('b', 'a')])).sort, 'mentions'); assert.equal(large(tree(D, [...M('a', 'b').slice(2), ...M('b', 'a').slice(2)])), null, 'three files say nothing about the whole');
// one thick line is enough: forty files of app use lib and nothing goes back; a thin one is not
{ const Q = [...some('app', 40), ...some('lib', 3)], t = large(tree(Q, from('app', 40, 'lib/f0.js'))); assert.deepEqual(t.ties.map(t => [t.a.n.path, t.b.n.path, t.files]), [['app', 'lib', 40]]); assert.equal(hopes(tree(Q, [])), 43); assert.equal(large(tree(Q, from('app', 4, 'lib/f0.js'))), null); }
// the lines: over no name, their numbers over no name and no other number; what finds no such place is left out, not drawn badly
const B = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) B.push({ x: 10 + x * 190, y: 60 + y * 190, w: 170, h: 170 }); const names = B.map(b => ({ x: b.x, y: b.y, w: 90, h: 22 })), T = []; for (let i = 0; i < MOST; i++) T.push({ a: B[i], b: B[(i * 5 + 1) % 12], w: [60, 24] });
const over = (p, q) => p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h, R = route(T, names, B, 780, 640), got = R.filter(Boolean); assert(got.length >= 8, `${got.length}`);
for (const [i, r] of R.entries()) { if (!r) continue; for (const h of names) { assert(!r.tag || !over(r.tag, h)); for (const [x, y] of r.way) assert(!(x > h.x && x < h.x + h.w && y > h.y && y < h.y + h.h)); } for (const q of got) assert(q === r || !q.tag || !r.tag || !over(q.tag, r.tag)); const { a, b } = T[i]; assert(r.from[0] > a.x && r.from[0] < a.x + a.w && r.to[1] > b.y && r.to[1] < b.y + b.h, 'it begins and ends in its own boxes'); }
assert.deepEqual(route([{ a: B[0], b: B[1], w: [60, 24] }], [{ x: 0, y: 0, w: 780, h: 640 }], B, 780, 640), [null]);
// a long line doesn't slip over the corner of a small name between two of the places where its cost is reckoned
{ const a = { x: 10, y: 10, w: 120, h: 120 }, b = { x: 1060, y: 560, w: 120, h: 120 }, small = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) small.push({ x: 150 + x * 100 + y % 2 * 50, y: 20 + y * 85, w: 26, h: 12 });
  const [r] = route([{ a, b, w: [60, 24] }], small, [a, b], 1200, 700); assert(r); for (let i = 0; i <= 3000; i++) { const t = i / 3000, [x, y] = [0, 1].map(j => (1 - t) ** 2 * r.from[j] + 2 * t * (1 - t) * r.bend[j] + t * t * r.to[j]); assert(!small.some(h => x > h.x && x < h.x + h.w && y > h.y && y < h.y + h.h), `over a name at ${Math.round(x)}, ${Math.round(y)}`); } }
console.log('ok');
