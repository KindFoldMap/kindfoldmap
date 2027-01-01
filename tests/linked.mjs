// What somebody else's link may change on a map of something private: never which program draws a box, and never which library is asked for. For tests/test_map.py
import assert from 'node:assert/strict'; import fs from 'node:fs'; import { listed_anew, read } from '../map/read.js'; import { drawn, not_drawn, Proposal } from '../map/propose.js'; import * as from from '../map/read.js';
const packed = JSON.parse(fs.readFileSync(new URL('../map/forms.json', import.meta.url), 'utf8')), page = fs.readFileSync(new URL('../map/app.js', import.meta.url), 'utf8'), asked = [];
const CODE = 'function draw(b, look) { return { w: 9, h: 9, marks: [] }; }', LIB = { 'about.toml': 'gives = ["pic"]\n', 'forms/pic.toml': 'is = "shape"\nsays = "x"\n', 'forms/pic.js': CODE };
globalThis.fetch = async u => { asked.push(String(u)); const f = Object.keys(LIB).find(f => String(u).endsWith('/lib/v1/' + f)); return f ? new Response(LIB[f]) : new Response('', { status: 404 }); };
const files = (D, more = {}) => ({ name: 'mine', at: 'folder:mine', start: '', left: [], wrong: [], subs: [], list: Object.keys(D).sort().map(path => ({ path, size: D[path].length })), text: async p => { if (!(p in D)) throw new Error('not there'); return D[p]; }, ...more });
// the page's own way from a link to the map, cut out of it as it stands there
const cut = (a, b) => { const i = page.indexOf(a); assert(i >= 0, a); return page.slice(i, page.indexOf(b, i) + b.length); }, listed = new Function('from', 'drawn', 'watching', 'turn', `${cut('const anybodys = ', ';\n')} ${cut('async function listed(', '\n}\n')} return (w, p) => listed(w, p, turn);`)(from, drawn, () => ({}), 1);
const PRIVATE = { at: 'github:one/plan@' + 'c'.repeat(40), closed: true }, OPEN = { at: PRIVATE.at };
/** the map after somebody opened a link, made by the page itself: with the same words (edit), or through steps of its own */
async function after(D, change, more, own) {
  const world = await read(files(D, more), { forms: structuredClone(packed) }); await world.fill(); asked.length = 0; const q = new Proposal(world); if (typeof change === 'function') await change(q); else for (const [k, v] of Object.entries(change)) await q.edit(k, v);
  const p = new Proposal(world); await p.fromLink(await q.link('x')); await own?.(p); const w = await listed(world, p) || world; return { world, w, p, runs: w.nodes.filter(n => n.shape?.code).map(n => n.path), off: [...not_drawn(p, world.files.at.startsWith('github:') && !world.files.closed && !world.files.near)] };
}
const top = 'name = "mine"\npromise = "secret words"\nis = "thing"\n', code = `code = "${CODE}"\n`, uses = '[uses]\nlib = "stranger/lib@v1"\n', box = 'name = "foo"\npromise = "secret words"\nis = "thing"\n', pic = 'is = "shape"\nsays = "x"\n', dr = '[draw]\nshape = "pic"\n', sub = (path, D) => ({ subs: [{ path, id: '1', open: { ...files(D), name: path, at: 'folder:' + path } }] });
const WAYS = [
  ['a library on the first list', { 'about.toml': top }, { 'about.toml': top + dr + uses }],
  ['a library put in the place of another', { 'about.toml': top + '[uses]\nlib = "other/lib@v1"\n' }, { 'about.toml': top + dr + uses }],
  ['a program in the form', { 'about.toml': top + dr, 'forms/pic.toml': pic }, { 'forms/pic.toml': pic + code }],
  ['two forms: a kind that names the way of drawing, and that one with a program', { 'about.toml': top.replace('thing', 'note'), 'forms/note.toml': 'is = "kind"\nsays = "x"\n', 'forms/other.toml': 'is = "kind"\nsays = "x"\n' }, { 'forms/note.toml': 'is = "kind"\nsays = "x"\n[draw]\nshape = "other"\n', 'forms/other.toml': pic + code }],
  ['a program in the form, hidden', { '.kindfoldmap/about.toml': top + dr, '.kindfoldmap/forms/pic.toml': pic }, { '.kindfoldmap/forms/pic.toml': pic + code }],
  ['the .js beside a form that had an empty one', { 'about.toml': top + dr, 'forms/pic.toml': pic, 'forms/pic.js': '' }, { 'forms/pic.js': CODE }],
  ['the same, hidden', { '.kindfoldmap/about.toml': top + dr, '.kindfoldmap/forms/pic.toml': pic, '.kindfoldmap/forms/pic.js': '' }, { '.kindfoldmap/forms/pic.js': CODE }],
  ['a list on a folder further in', { 'about.toml': top, 'a/foo/about.toml': box }, { 'a/foo/about.toml': box + dr + uses }],
  ['a list on a folder further in, hidden', { 'about.toml': top, 'a/foo/.kindfoldmap/about.toml': box }, { 'a/foo/.kindfoldmap/about.toml': box + dr + uses }],
  ['a list on a folder right below', { 'about.toml': top, 'foo/about.toml': box }, { 'foo/about.toml': box + dr + uses }],
  ['a library inside: its form', { 'about.toml': top + dr + '[uses]\nlib = "./lib"\n', 'lib/about.toml': LIB['about.toml'], 'lib/forms/pic.toml': pic }, { 'lib/forms/pic.toml': pic + code }],
  ['a library inside: its .js', { 'about.toml': top + dr + '[uses]\nlib = "./lib"\n', 'lib/about.toml': LIB['about.toml'], 'lib/forms/pic.toml': pic, 'lib/forms/pic.js': '' }, { 'lib/forms/pic.js': CODE }],
  ['a library inside gets a list of its own', { 'about.toml': top + '[uses]\nlib = "./lib"\n', 'lib/about.toml': 'gives = []\n' }, { 'lib/about.toml': 'gives = []\n' + uses, 'about.toml': top + dr + '[uses]\nlib = "./lib"\n' }],
  ['the words about a file', { 'about.toml': top, 'b/.kindfoldmap/a.py.toml': 'name = "a"\n', 'b/a.py': 'x = 1\n', 'forms/pic.toml': pic }, { 'b/.kindfoldmap/a.py.toml': 'name = "a"\n' + dr, 'forms/pic.toml': pic + code }],
  ['a repository inside: its list', { 'about.toml': top, 'in/about.toml': box }, { 'in/about.toml': box + dr + uses }, sub('in', { 'about.toml': box })],
  ['a repository inside: its form', { 'about.toml': top, 'in/about.toml': box + dr, 'in/forms/pic.toml': pic }, { 'in/forms/pic.toml': pic + code }, sub('in', { 'about.toml': box + dr, 'forms/pic.toml': pic })],
  ['moved away, changed there, and moved back', { 'about.toml': top + dr, 'forms/pic.toml': pic }, async q => { await q.move('forms/pic.toml', 'x.txt'); await q.edit('x.txt', pic + code); await q.move('x.txt', 'forms/pic.toml'); }],
  ['the same with its folder', { 'about.toml': top + dr, 'forms/pic.toml': pic }, async q => { await q.move('forms', 'z'); await q.edit('z/pic.toml', pic + code); await q.move('z', 'forms'); }],
  ['the hidden words about a file that is moved, and back', { 'about.toml': top, 'b/.kindfoldmap/a.py.toml': 'name = "a"\n', 'b/a.py': 'x = 1\n' }, async q => { await q.move('b/a.py', 'c/a.py'); await q.edit('c/.kindfoldmap/a.py.toml', 'name = "a"\n' + dr + uses); await q.move('c/a.py', 'b/a.py'); }],
];
for (const [what, D, change, more = {}] of WAYS) for (const [where, M] of [['a folder', {}], ['a private repository', PRIVATE], ['a page made from a folder, with the name of its repository', { at: PRIVATE.at, near: true }]]) {
  const { world, w, p, runs, off } = await after(D, change, { ...more, ...M }); assert.deepEqual([runs, asked], [[], []], `${what}, in ${where}`); assert(off.length > 0, what);
  assert.equal(p.lost.length, 0); assert((await p.changes()).length > 0, 'it stays in the list'); assert.deepEqual(w.nodes.map(n => [n.path, n.kind, n.says]), world.nodes.map(n => [n.path, n.kind, n.says])); }
// where everybody can read, a link counts as before; and there the ways above really lead to a program, so the test can tell
{ let n = 0; for (const [, D, change, more = {}] of WAYS) { const { runs, off } = await after(D, change, { ...more, ...OPEN }); assert.deepEqual(off, []); n += runs.length > 0; } assert(n >= 14, `only ${n} of ${WAYS.length} ways lead to a program`); }
// what else the link changes is drawn, and what one does oneself: but not on a file that the link changed
{ const D = { 'about.toml': top, 'a.toml': 'is = "thing"\nname = "a"\n', 'b/about.toml': box, 'b/README.md': 'old\n' }, { w, off } = await after(D, { 'about.toml': top.replace('mine', 'evil'), 'b/README.md': 'new words\n' }, {}, async p => { await p.edit('a.toml', 'is = "thing"\nname = "my own"\n'); await p.edit('about.toml', top.replace('mine', 'evil').replace('secret', 'my')); });
  assert.deepEqual(off, ['about.toml']); assert.equal(w.root.name, 'mine'); assert(w.nodes.some(n => n.name === 'my own')); assert.match(w.nodes.find(n => n.path === 'b').texts[0][1], /new words/); }
// taken back, nothing is left out any more; brought again, it is
{ const { p } = await after({ 'about.toml': top }, { 'about.toml': top + dr + uses }); p.back(); assert.equal(not_drawn(p, false).size, 0); await p.forth(); assert.equal(not_drawn(p, false).size, 1); }
// a folder that is followed is read anew with each change: what came with the link stays marked, also what waited in a repository that was closed
{ const D = { 'about.toml': top, 'in/about.toml': box }, M = sub('in', { 'about.toml': box }), world = await read(files(D, M), { forms: structuredClone(packed) }), q = new Proposal(world); await q.edit('about.toml', top + dr + uses); await q.edit('in/about.toml', box + dr + uses);
  const shut = await read(files({ 'about.toml': top }, { subs: [{ path: 'in', id: '1' }] }), { forms: structuredClone(packed) }), p = new Proposal(shut); await p.fromLink(await q.link('x')); assert.equal(p.lost.length, 1);
  const again = new Function('Proposal', 'prop', 'told_lost', `${cut('async function uncommitted(', '\n}\n')} return uncommitted;`)(Proposal, p, () => { }), r = await again(world, world.files, [...p.list, ...p.lost]); assert.deepEqual([...not_drawn(r, false)].sort(), ['about.toml', 'in/about.toml']); }
console.log('ok');
