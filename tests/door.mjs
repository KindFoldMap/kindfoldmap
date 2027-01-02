// The door as an attacker sees it: code from a library runs locked in (lock.html), and what comes out is taken for a stranger's (door.js). In a browser the lock itself was tried, too; here stands what can be checked without one.
import assert from './assert.mjs';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
let failed = 0; const test = async (name, f) => { try { await f(); } catch (x) { failed++; console.error(`${name}: ${x.message.split('\n').slice(0, 6).join(' ')}`); } };

// ---- a page whose locked frame answers whatever the attacker likes
const hears = []; let answer, frame; globalThis.addEventListener = (_, f) => hears.push(f); const tell = (source, data) => hears.forEach(f => f({ source, data }));
globalThis.document = { createElement: () => frame = { style: {}, attributes: {}, setAttribute(k, v) { this.attributes[k] = v; }, remove() { }, contentWindow: { postMessage: m => queueMicrotask(() => { for (const d of answer(m)) tell(frame.contentWindow, d); }) } }, body: { append: f => queueMicrotask(() => tell(f.contentWindow, { open: true })) } };
const { drawn } = await import('../map/door.js');
const inside = [{ name: 'one', w: 100, h: 50, rest: 10, need: 40 }, { name: 'two', w: 100, h: 50, rest: 0, need: 1 }], box = { inside, away_n: 2 };
const says = (...out) => m => [{ id: m.id, got: JSON.stringify(out.map(o => ({ out: o }))) }], of = async (o, b = box) => { answer = says(o); return (await drawn('', [b]))[0]; }, figure = o => ({ w: 300, h: 200, marks: [], ...o });
const refused = async (o, why = /./) => { const r = await of(o); assert.match(String(r.bad), why, JSON.stringify(o).slice(0, 120)); };

await test('an honest figure goes through', async () => { const r = await of(figure({ marks: [{ k: 'box', x: 0, y: 0, w: 9, h: 9, to: 1 }], inside: [{ i: 1, x: 0, y: 60 }] })); assert.equal(r.bad, undefined); assert.equal(r.marks[0].to, 1); assert.deepEqual([r.inside[0].w, r.inside[0].h], [100, 50]); });
await test('the frame has no right but to run', () => assert.equal(frame.attributes.sandbox, 'allow-scripts'));
await test('no usable numbers', async () => { for (const w of [null, '9', -1, 1e9, undefined, [], {}]) await refused({ w, h: 9, marks: [] }); answer = m => [{ id: m.id, got: '[{"out":{"w":1e999,"h":1,"marks":[]}}]' }]; assert((await drawn('', [box]))[0].bad); });
await test('a box as wide as a city', () => refused({ w: 90000, h: 90000, marks: [] }));                    // all others would be dots beside it
await test('marks that are none', async () => { for (const marks of [{ length: 3 }, 'x', [null], [{ k: 'html', x: 0, y: 0 }], [{ k: 'text', x: 0, y: 0, w: 1, h: 1, px: 9 }], Array(20001).fill({ k: 'dot', x: 0, y: 0, r: 1 })]) await refused(figure({ marks })); });
await test('boxes over each other, outside, twice, squeezed, or not there', async () => {
  for (const L of [[{ i: 0, x: 0, y: 0 }, { i: 1, x: 50, y: 20 }], [{ i: 0, x: 250, y: 0 }], [{ i: 0, x: 0, y: 0 }, { i: 0, x: 150, y: 0 }], [{ i: 0, x: 0, y: 0, w: 20 }], [{ i: 7, x: 0, y: 0 }], [{ i: '__proto__', x: 0, y: 0 }], [null]]) await refused(figure({ inside: L }));
});
await test('a colour is a colour', async () => { for (const c of ['constructor', '__proto__', 'toString', 'url(x)', ['#aabbcc'], {}, 5]) { const r = await of(figure({ marks: [{ k: 'dot', x: 1, y: 1, r: 1, ink: c }, { k: 'box', x: 0, y: 0, w: 1, h: 1, line: c }] })); for (const v of [r.marks[0].ink, r.marks[1].line]) assert(v === undefined || typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v), `${JSON.stringify(c)} became ${typeof v} ${String(v).slice(0, 30)}`); } });
await test('a tap leads only to what the box itself points at', async () => { for (const to of [2, -1, 1.5, '0', null]) assert.equal((await of(figure({ marks: [{ k: 'box', x: 0, y: 0, w: 1, h: 1, to }] }))).marks[0].to, undefined, String(to)); });
await test('a tick names a field, or leads to what lies elsewhere, and never both', async () => { const t = async o => (await of(figure({ marks: [{ k: 'tick', x: 0, y: 0, s: 9, on: true, ...o }] }))).marks[0]; assert.equal((await t({ shows: 'done' })).shows, 'done'); for (const shows of [5, '', {}, 'x'.repeat(101)]) assert.equal((await t({ shows })).shows, undefined); const both = await t({ shows: 'done', to: 1 }); assert.deepEqual([both.shows, both.to], [undefined, 1]); assert.equal((await t({ shows: 'done', to: 7 })).shows, undefined); });
await test('answers that are none', async () => { for (const got of ['', 'null', '{}', '[]', '[null]', '[{"out":null}]', '[{"out":5}]', 'not json', '[{"bad":{"x":1}}]']) { answer = m => [{ id: m.id, got }]; assert.equal(typeof (await drawn('', [box]))[0].bad, 'string', got); } });
await test('somebody else than the frame speaks', async () => { answer = m => { tell({}, { id: m.id, got: '[{"out":{"w":1,"h":1,"marks":[]}}]' }); return says(figure({}))(m); }; assert.equal((await drawn('', [box]))[0].w, 300); });

// ---- nothing a library draws leaves its own box: neither the figure, nor what stands before the name, nor the line of an item
const { NestingMap } = await import('../map/draw.js');
await test('drawn inside its own box only', async () => {
  const wild = [{ k: 'box', x: -5000, y: -5000, w: 9999, h: 9999, fill: 'white' }, { k: 'line', x: 0, y: 0, x2: 9000, y2: 9000, thick: 900 }, { k: 'dot', x: 0, y: 0, r: 9000 }, { k: 'text', x: 0, y: 0, w: 1, h: 1, px: 40, L: ['GIVE ME YOUR TOKEN'] }];
  for (const [what, n] of [['before the name', { front: { w: 10, marks: wild } }], ['the line of an item', { head: { h: 20, m: 0, px: 13, q: 13, rows: 0, line: wild } }]]) {
    let depth = 0, clip = 0, free = []; const keep = [], g = new Proxy({}, { get: (t, k) => k in t ? t[k] : (...a) => { if (k === 'save') keep.push(clip); else if (k === 'restore') clip = keep.pop(); else if (k === 'clip') clip++; else if (k === 'measureText') return { width: 9 }; else if (/^(fill|stroke)/.test(k) && !clip && a[0] !== 'Innocent') free.push(k); }, set: (t, k, v) => (t[k] = v, true) });
    const m = Object.assign(Object.create(NestingMap.prototype), { g, W: 1000, H: 800, tints: new Map(), wide: new Map(), cut: new Map(), flips: new Map(), long: () => 50 }); m.name({ name: 'Innocent', kind: 'thing', says: '', w: 200, head: { h: 20, m: 8, px: 13, q: 13, rows: 0 }, ...n }, { x: 300, y: 300, w: 200, h: 100 }, 1, '#16161a');
    assert.deepEqual(free, [], `${what}: ${free.length} strokes that no edge holds back`);
  }
});

// ---- the locked page
const page = await readFile(new URL('../map/lock.html', import.meta.url), 'utf8'), script = /<script>([\s\S]*)<\/script>/.exec(page)[1];
await test('the locked page allows no connection', () => { const rules = /Content-Security-Policy" content="([^"]*)"/.exec(page)[1].split(';').map(s => s.trim()); assert.deepEqual(rules, ["default-src 'none'", "script-src 'unsafe-inline' blob:", 'worker-src blob:']); assert.equal(page.match(/<script/g).length, 1); });
const lock = () => {
  const told = [], workers = [], parent = { postMessage: m => told.push(m) }; let hear; class Worker { constructor(u) { this.u = u; workers.push(this); } postMessage(b) { this.boxes = b; } terminate() { this.ended = true; } }
  vm.runInNewContext(script, { parent, Worker, Blob: class { constructor(L) { this.text = L.join(''); } }, URL: { createObjectURL: b => b.text, revokeObjectURL() { } }, addEventListener: (_, f) => hear = f, setTimeout, clearTimeout, String, JSON });
  return { told, workers, ask: (d, source = parent) => hear({ source, data: { id: 1, code: '', boxes: [{}], ms: 40, ...d } }) };
};
await test('what never ends is ended', async () => { const l = lock(); l.ask({}); await new Promise(f => setTimeout(f, 90)); assert(l.workers[0].ended); assert.match(l.told.at(-1).why, /took longer/); });
await test('one answer, and no second one', () => { const l = lock(); l.ask({}); const w = l.workers[0]; w.onmessage({ data: '[1]' }); w.onmessage({ data: '[2]' }); assert(w.ended); assert.deepEqual(l.told.slice(1).map(m => m.got), ['[1]']); });
await test('an answer too long, or not a text', () => { for (const data of ['x'.repeat(2e7 + 1), { got: '[]' }, null]) { const l = lock(); l.ask({}); l.workers[0].onmessage({ data }); assert.equal(l.told.at(-1).got, ''); assert(l.workers[0].ended); } });
await test('only the page itself may ask', () => { const l = lock(); l.ask({}, {}); assert.equal(l.workers.length, 0); });
await test('the same files give the same picture', () => { const l = lock(); l.ask({ code: 'function draw() { return { chance: Math.random(), clock: typeof Date }; }' }); const got = [], c = { postMessage: s => got.push(s), OffscreenCanvas: undefined }; c.self = c; vm.runInNewContext(l.workers[0].u, c); c.onmessage({ data: [{}, {}] }); assert.deepEqual(JSON.parse(got[0]), [{ out: { chance: .5, clock: 'undefined' } }, { out: { chance: .5, clock: 'undefined' } }]); });
if (!failed) console.log('ok'); process.exit(failed ? 1 : 0);        // the page's own limits of time are still running
