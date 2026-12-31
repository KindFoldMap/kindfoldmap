// node tests/hands.mjs → what taps and keys do on the map: a line is easy to hit and easy to let go of. For tests/test_map.py
import assert from 'node:assert/strict'; import fs from 'fs';
const ctx = () => new Proxy({ measureText: s => ({ width: s.length * 11 }) }, { get: (o, k) => k in o ? o[k] : () => { }, set: () => true }), on = {}, frames = [];
const canvas = () => ({ width: 0, height: 0, style: {}, getContext: ctx, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }), setPointerCapture() { }, addEventListener: (k, f) => { on[k] = f; } });
Object.assign(globalThis, { ResizeObserver: class { observe() { } }, Path2D: class { moveTo() { } lineTo() { } arc() { } closePath() { } }, document: { createElement: canvas }, devicePixelRatio: 1, matchMedia: () => ({ matches: true }), requestAnimationFrame: f => { frames.push(f); return 1; } });
const { NestingMap } = await import('../map/draw.js'), { read } = await import('../map/read.js');
const L = [['about.toml', 'is = "thing"\npromise = "all"\n'], ['forms/asks.toml', 'is = "link"\nsays = "asks"\n'], ...['a', 'b', 'c', 'd'].map(n => [`${n}/about.toml`, `is = "thing"\npromise = "one of them"\n${n === 'a' ? 'asks = "d"\n' : n === 'b' ? 'asks = "c"\n' : ''}`]), ...['a', 'b', 'c', 'd'].map(n => [`${n}/text.md`, 'words '.repeat(900)])], T = new Map(L);
const w = await read({ name: 'x', at: 'folder:x', list: L.map(([path, t]) => ({ path, size: t.length })), subs: [], left: [], wrong: [], text: async p => T.get(p) }, { forms: JSON.parse(fs.readFileSync('map/forms.json', 'utf8')) });
const said = [], m = new NestingMap(canvas(), { onSelect: n => said.push(['box', n && n.path]), onLine: l => said.push(['line', l && `${l.from.path} ${l.to.path}`]) }), wait = ms => new Promise(r => setTimeout(r, ms)), at = p => w.nodes.find(n => n.path === p);
const still = async () => { for (let i = 0; i < 400; i++) { while (frames.length) frames.shift()(performance.now()); if (!m.asked && !m.fly && m.strands.ready) return; await wait(2); } throw new Error('the map never stands still'); };
let clock = 0; const tap = async (x, y, pointerType = 'touch') => { clock += 1000; const e = { clientX: x, clientY: y, pointerId: 1, pointerType, button: 0, timeStamp: clock }; on.pointerdown({ ...e, type: 'pointerdown' }); on.pointerup({ ...e, type: 'pointerup' }); await wait(300); await still(); return said.splice(0); };
m.show(w); m.lines(['asks']); await still(); const S = m.strands; assert.equal(S.shown.length, 2);
// the longest straight piece of a line, and a place beside it that is no box
const line = S.shown[0], other = S.shown[1], place = (p, off) => { const { x, y, s } = m.cam; let best = null; p.L.forEach((t, i) => { const l = t.e[1] - t.e[0]; if (!best || l > best.l) best = { l, t, i }; }); const q = [0, 1].map(k => (p.Q[best.i][k] + p.Q[best.i + 1][k]) / 2); q[best.t.x] += off / s; return [x + q[0] * s, y + q[1] * s]; }, name = p => `${p.a.path} ${p.b.path}`;
const hit = (x, y, finger) => { const g = m.meant(x, y, finger); return g.line && name(g.line.line); };
assert.deepEqual(await tap(...place(line, 0)), [['line', name(line)]]); assert(S.thread); const cam = { ...m.cam };
assert.deepEqual(await tap(...place(line, 0)), [['line', null]], 'a second tap lets go, and nothing else happens'); assert.equal(S.thread, null); assert.equal(m.here, null); assert.deepEqual(m.cam, cam);
await tap(...place(line, 0)); assert.deepEqual(await tap(...place(other, 0)), [['line', name(other)]], 'another line is taken at once');
// how far one may miss: on the ground between the boxes a finger 22, a mouse 12; the nearest one wins
{ const near = S.near.bind(S), r = []; S.near = (x, y, d) => { r.push(d); return null; }; const { x, y, s } = m.cam, root = w.root, a = at('a'), b = m.box(a), ground = [m.box(root).x + 2, b.y + b.h / 2];
  assert(m.meant(...ground, true).ground); assert.deepEqual(r.splice(0), [22]); assert(m.meant(...ground, false).ground); assert.deepEqual(r.splice(0), [12]); const rb = m.box(root); assert(!m.meant(rb.x + 30, rb.y + 8, true).ground, 'the name of a box is the box'); S.near = near; }
{ const [x, y] = place(line, 0), d = S.near(x, y, 30); assert.equal(name(d.line), name(line)); let k = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const g = S.near(x + dx * 21, y + dy * 21, 22); if (g) k++; } assert(k >= 2); }
// a lifted line, and a tap on the ground: only the line goes. Then a box can be chosen as ever
await tap(...place(line, 0)); const r = m.box(w.root); let spot = null; for (let y = r.y + 4; y < r.y + r.h && !spot; y += 3) for (let x = r.x + 4; x < r.x + r.w; x += 3) { const g = m.meant(x, y, true); if (g.ground && !g.line) { spot = [x, y]; break; } }
if (spot) { assert.deepEqual(await tap(...spot), [['line', null]]); assert.equal(m.here, null); assert.equal(S.thread, null); }
const c = m.box(at('c')); assert.deepEqual(await tap(c.x + c.w / 2, c.y + 6), [['box', 'c']]); assert.equal(m.here, at('c'));
// keys: Escape lets go of the line, then of the box, and the camera never moves
const key = async (key, o = {}) => { on.keydown({ key, preventDefault() { }, ...o }); await still(); return said.splice(0); }, seen = () => { const { x, y, s } = m.cam; return [x, y, s].map(v => +v.toFixed(6)); };
m.go(at('c')); await still(); const near = seen(); await tap(...place(line, 0)); m.strands.lift(m.strands.thread || { lines: [m.strands.shown[0]], beside: [], at: [0, 0] }); m.here = at('c'); assert.deepEqual(await key('Escape'), [['line', null]]); assert.equal(m.here, at('c')); assert.deepEqual(await key('Backspace'), [['box', null]]); assert.equal(m.here, null); assert.deepEqual(await key('Escape'), [['box', null]], 'the page closes what it still shows'); assert.deepEqual(seen(), near);
// places: a jump can be taken back, to the very place one had moved to by hand
m.show(Object.create(w, { at: { value: 'folder:y' } })); m.swap(m.world); await still(); assert.equal(m.back(), false); assert.equal(m.forth(), false); assert.deepEqual(m.places.map(p => [p.path, p.now]), [['', true]]);
const whole = seen(); m.go(at('a')); await still(); m.zoom(1.7, 300, 200); m.pan(13, 7); await still(); const hand = seen(); m.go(at('d')); await still(); const d = seen(); assert.deepEqual(m.places.map(p => [p.path.split('/')[0], p.now]), [['', false], ['a', false], ['d', true]]); assert.equal(m.places[2].path, 'd', 'the box one jumped to gives the place its name');
assert(m.back()); await still(); assert.deepEqual(seen(), hand); assert(m.back()); await still(); assert.deepEqual(seen(), whole); assert(!m.back()); assert(m.forth() && m.forth()); await still(); assert.deepEqual(seen(), d); assert(!m.forth());
m.back(); m.whole(); await still(); assert.deepEqual(m.places.map(p => p.path.split('/')[0]), ['', 'a', ''], 'a new jump takes the place of what lay ahead'); m.swap(m.world); await still(); assert(m.back()); await still(); assert.deepEqual(seen(), hand, 'the poster was laid out anew');
m.go(at('b'), false); await still(); assert.equal(m.places.length, 3, 'what the page does by itself is no jump');
console.log('ok', spot ? 'with ground' : 'no free ground in this map');
