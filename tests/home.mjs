// where a description goes, and that it goes along with its file; run by test_home.py
import assert from 'node:assert/strict';
import { HOME, beside } from '../map/home.js';
import { describing, read } from '../map/read.js';
import { Proposal } from '../map/propose.js';
const world = (D, more) => read({ name: 'x', at: 'folder:x', start: '', left: [], wrong: [], list: Object.keys(D).sort().map(path => ({ path, size: D[path].length })), text: async p => D[p], ...more }, { forms: { thing: 'is = "kind"\nsays = "x"' } }), at = (w, p) => w.nodes.find(n => n.path === p), H = HOME;
const T = 'is = "thing"\npromise = "x"\n', py = 'def f():\n  "says"\n  return 1\n';

// ordinary code: everything is hidden
let w = await world({ 'README.md': '# x', 'src/a.py': py, 'src/b.py': py }); await w.fill();
assert.equal(describing(w.root), `${H}/about.toml`); assert.equal(describing(at(w, 'src')), `src/${H}/about.toml`); assert.equal(describing(at(w, 'src/a.py')), `src/${H}/a.py.toml`); assert.equal(describing(at(w, 'src/a.py#f')), null); assert.equal(at(w, 'src').concept, false);
// a project that speaks openly: its folders do, too, but a file of code gets no visible neighbour; the body of a concept has its words already
w = await world({ 'about.toml': T, 'src/a.py': py, 'add.toml': T, 'add.py': py });
assert.equal(describing(w.root), 'about.toml'); assert.equal(describing(at(w, 'src')), 'src/about.toml'); assert.equal(describing(at(w, 'src/a.py')), `src/${H}/a.py.toml`); assert.equal(describing(at(w, 'add.py')), 'add.toml'); assert.equal(describing(at(w, 'add.toml')), 'add.toml');
// a deep file of a project that speaks: the folders on the way are there, and point to where their words would go
const D = { [`${H}/about.toml`]: T, 'src/deep/a.py': py, 'src/deep/b.py': py, [`src/deep/${H}/a.py.toml`]: T + 'why = "y"\n' };
w = await world(D); const a = at(w, `src/deep/${H}/a.py.toml`);
assert.deepEqual(w.wrong, []); assert.equal(a.of, 'src/deep/a.py'); assert.equal(a.name, 'a.py'); assert.deepEqual(a.kids.map(k => k.path), ['src/deep/a.py']); assert.equal(a.up.path, 'src/deep'); assert.equal(at(w, 'src').concept, true); assert.equal(describing(at(w, 'src')), `src/${H}/about.toml`); assert.equal(describing(at(w, 'src/deep/a.py')), a.path);
assert(!w.nodes.some(n => n.name === HOME), 'a hidden folder with nothing left in it is no box');

// what is proposed: the words go where the file goes, in one step, there and back
const p = new Proposal(w), now = () => [...p.now().keys()].sort(); await p.move('src/deep/a.py', 'src/c.py'); assert.equal(p.list.length, 1);
assert.deepEqual(now(), [`${H}/about.toml`, `src/${H}/c.py.toml`, 'src/c.py', 'src/deep/b.py'].sort()); assert.match(await p.patch(), new RegExp(`rename to src/${H.replace('.', '\\.')}/c\\.py\\.toml`));
p.back(); assert.deepEqual(now(), Object.keys(D).sort()); await p.forth(); assert(p.now().has(beside('src/c.py'))); p.back();
await p.remove('src/deep/a.py'); assert.deepEqual(now(), [`${H}/about.toml`, 'src/deep/b.py']); p.back();
await p.move('src/deep', 'lib'); assert(p.now().has(`lib/${H}/a.py.toml`)); p.back(); await p.move('src/deep/b.py', 'src/deep/z.py'); assert.equal((await p.changes()).length, 1); p.back();
await p.add(beside('src/deep/b.py'), T); await p.move('src/deep/b.py', 'b.py'); assert.equal(await p.text(`${H}/b.py.toml`), T); p.back(); p.back();
await p.add(beside('src/deep/z.py'), T); await assert.rejects(p.move('src/deep/a.py', 'src/deep/z.py'), /there is a file .*z\.py\.toml" already/); assert(p.now().has('src/deep/a.py')); p.back();
p.put({ do: 'move', path: 'src/deep/a.py', to: 'q.py', here: true }); assert(p.now().has(`src/deep/${H}/a.py.toml`));                    // git tells each file by itself
// a file called just "about": the words in that place are the folder's
w = await world({ [`${H}/about.toml`]: T, about: 'x', 'a.py': py, [`${H}/a.py.toml`]: T }); await w.fill(); assert.equal(describing(at(w, 'about')), null);
const q = new Proposal(w); await q.move('about', 'b/other'); assert(q.now().has(`${H}/about.toml`)); q.back(); await q.remove('about'); assert(q.now().has(`${H}/about.toml`)); q.back();
await assert.rejects(q.move('a.py', 'about2/about'), /called just "about"/); assert(q.now().has('a.py') && q.now().has(`${H}/a.py.toml`));

// Safari hands over no hidden file; the page says so, and nobody else hears of it
const { fromInput } = await import('../map/files.js'), file = p => Object.assign(new Blob(['x']), { webkitRelativePath: p }), browser = vendor => Object.defineProperty(globalThis, 'navigator', { value: { vendor }, configurable: true });
for (const [vendor, more, n] of [['Apple Computer, Inc.', [], 1], ['Apple Computer, Inc.', [file('d/.gitignore')], 0], ['', [], 0]]) { browser(vendor); assert.equal((await fromInput([file('d/a.py'), ...more])).wrong.length, n); }
console.log('ok');
