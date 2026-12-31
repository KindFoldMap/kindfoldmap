import assert from 'node:assert/strict'; import { execFileSync } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { commands, folders, reaches, together } from '../map/pick.js'; import { Proposal } from '../map/propose.js'; import { NestingMap } from '../map/draw.js';
const T = { 'a.txt': 'one\n', 'b/c.txt': 'two\n', 'b/d.txt': 'three\n', 'gone.txt': 'x\n' }, world = { files: { at: 'folder:t', list: Object.keys(T).map(path => ({ path, size: 4 })), text: async p => { if (!(p in T)) throw new Error('is not there'); return T[p]; } } };
const p = new Proposal(world); await p.edit('a.txt', 'ONE\n', 'so it is loud'); await p.move('b/c.txt', 'b/e.txt'); await p.edit('b/e.txt', 'TWO\n'); await p.remove('gone.txt'); await p.add('new.txt', 'n\n'); p.note('b/d.txt', 'why three?');
const C = await p.changes(), only = async (...L) => (await (await p.only(new Set(L), C)).patch());
assert.deepEqual(folders(C).map(([d, F]) => [d, F.map(c => c.path)]), [['', ['a.txt', 'gone.txt', 'new.txt']], ['b', ['b/e.txt']]]);
let t = await only('a.txt'); assert.match(t, /\+ONE/); assert.match(t, /so it is loud/); assert.doesNotMatch(t, /TWO|gone|new\.txt|three/);                      // only what is ticked, with its reason
t = await only('b/e.txt', 'gone.txt'); assert.match(t, /rename from b\/c\.txt[^]*\+TWO/); assert.match(t, /deleted file/); assert.doesNotMatch(t, /ONE/); assert.equal(t.match(/^diff --git/gm).length, 2);
assert.match(await only('b/d.txt'), /why three\?/); assert.equal(await only(), ''); assert.equal(await only(...C.map(c => c.path), 'b/d.txt').then(x => x.match(/^diff --git/gm).length), 4); assert.equal(p.list.length, 6);
assert(reaches({ do: 'move', path: 'b', to: 'q' }, { path: 'q/c.txt', from: 'b/c.txt' })); assert(!reaches({ path: 'b' }, { path: 'bb/c.txt' }));
const odd = commands([{ do: 'edit', path: 'a b/ü.txt' }, { do: 'move', path: 'n.txt', from: 'o.txt' }, { do: 'add', path: 'x$(touch y).txt' }, { do: 'add', path: 'q"; ls.txt' }, { do: 'note', path: 'r.txt' }, { do: 'note', path: 'pic.png', how: 'add' }]);
assert.deepEqual(odd, { lines: ['git reset -q -- .', 'git --literal-pathspecs add -- "a b/ü.txt" "o.txt" "n.txt" "pic.png"', 'git commit -m "say here what changes"'], odd: ['x$(touch y).txt', 'q"; ls.txt'] });                    // a name never becomes a command
assert.equal(commands(Array.from({ length: 90 }, (_, i) => ({ do: 'add', path: `f${i}` }))).lines.length, 5); assert.deepEqual(commands([]).lines, []);
// a map that changes its width keeps no sheet of the old one: every second picture would be painted on it
const m = { c: { getBoundingClientRect: () => ({ width: 100, height: 50 }) }, W: 200, free: { width: 200 }, pic: {}, base: {}, job: {} }; globalThis.devicePixelRatio = 1; NestingMap.prototype.size.call(m); assert.deepEqual([m.free, m.pic, m.base, m.job, m.c.width], [null, null, null, null, 100]);
// the lines, typed into a real repository: only what is ticked is in the commit, whatever was staged before
{ const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pick-')), sh = l => execFileSync('sh', ['-ec', l], { cwd: d, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' } }), put = (f, x) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), x); };
  try {
    sh('git init -q; git config user.name x; git config user.email x@x'); for (const f of ['a.txt', 'other.txt', 'app/[id]/page.tsx', 'app/i/page.tsx', 'gone.txt', 'old.txt']) put(f, f); sh('git add .; git commit -qm first');
    for (const f of ['a.txt', 'other.txt', 'app/[id]/page.tsx', 'app/i/page.tsx']) put(f, 'new'); sh('git add other.txt; git rm -q gone.txt; git mv old.txt new.txt');
    sh(commands([{ do: 'edit', path: 'a.txt' }, { do: 'edit', path: 'app/[id]/page.tsx' }, { do: 'remove', path: 'gone.txt' }, { do: 'move', from: 'old.txt', path: 'new.txt' }]).lines.join('\n'));
    assert.deepEqual(sh('git show --no-renames --name-status --format= HEAD').trim().split('\n').sort(), ['A\tnew.txt', 'D\tgone.txt', 'D\told.txt', 'M\ta.txt', 'M\tapp/[id]/page.tsx']); assert.equal(fs.readFileSync(path.join(d, 'other.txt'), 'utf8'), 'new');
  } finally { fs.rmSync(d, { recursive: true }); } }
// hidden words of a file: they go with a move made on the map and share its tick; when only the file was moved in the folder, they stay
const H = { 'a.py': 'a\n', '.kindfoldmap/a.py.toml': 'is = "thing"\n', 'pic.png': '' }, hw = { files: { at: `github:o/r@${'0'.repeat(40)}`, list: Object.keys(H).map(path => ({ path, size: 4 })), text: async p => { if (p === 'pic.png') throw new Error('is no text'); return H[p]; } } };
{ const m = new Proposal(hw); await m.move('a.py', 'b.py'); const C = await m.changes(), key = together(C, () => true); assert.deepEqual(C.map(key), ['b.py', 'b.py']); assert(C.every(c => reaches(m.steps[0], c)));
  const f = new Proposal(hw); f.put({ do: 'move', path: 'a.py', to: 'b.py', here: true }); const D = await f.changes(); assert.deepEqual(D.map(c => c.path), ['b.py']); const o = await f.only(new Set(['b.py']), D); assert.deepEqual((await o.changes()).map(c => c.path), ['b.py']);
  const back = await new Proposal(hw).fromLink(await o.link('')); assert.deepEqual((await back.changes()).map(c => c.path), ['b.py']); }                                   // and whoever gets the link sees the same
{ const m = new Proposal(hw); await m.remove('pic.png'); const o = await m.only(new Set(['pic.png'])); assert.deepEqual(o.list.map(s => [s.do, s.path]), [['remove', 'pic.png']]); assert.deepEqual((await (await new Proposal(hw).fromLink(await o.link(''))).changes()).map(c => [c.do, c.path]), [['remove', 'pic.png']]); }
// the address of one's own changes on top of a file that is changed in the folder, too: opened again, both are there
{ const m = new Proposal(hw); m.put({ do: 'edit', path: 'a.py', before: 'a\n', after: 'folder\n', here: true }); await m.edit('a.py', 'folder\nmine\n'); const l = await m.link('', m.steps.filter(s => !s.here));
  const n = new Proposal(hw); n.put({ do: 'edit', path: 'a.py', before: 'a\n', after: 'folder\n', here: true }); await n.fromLink(l); assert.deepEqual(n.list.map(s => !!s.here), [true, false]); assert.equal(await n.text('a.py'), 'folder\nmine\n');
  await assert.rejects(new Proposal(hw).fromLink(l), /not the same here/); }
console.log('ok');
