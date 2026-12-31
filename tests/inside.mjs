// what the page makes of the repositories inside: how many open by themselves, whose a change is, and what follows the folder
import assert from 'node:assert/strict'; import { join, openNear, openSub, openSubs, shutSub, theirs } from '../map/subs.js'; import { Proposal } from '../map/propose.js'; import { side } from '../map/side.js'; import { fromOwn } from '../map/own.js';
const repo = (n, size, inner = {}, changed = []) => ({ name: n, at: 'folder:' + n, near: true, list: Array.from({ length: size }, (_, i) => ({ path: `f${i}`, size: 10 })), left: [], wrong: [], changed, commit: 'c', text: async p => `${n} ${p}`, bytes: async () => null, subs: Object.entries(inner).map(([path, f]) => ({ path, id: '1', many: f.list.length, size: f.list.length * 10 })), sub: async p => { if (!inner[p]) throw new Error('is not there'); return inner[p]; } });
const open = f => f.subs.filter(s => s.open).map(s => s.path).sort(), code = repo('code', 3, {}, [{ path: 'f1', how: 'edit', before: 'a\nb\n', after: 'a\nc\n' }, { path: 'f2', how: 'move', to: 'g', before: 'x', after: 'x' }]), make = () => repo('mega', 2, { big: repo('big', 50), part: repo('part', 5, { code }), side: repo('side', 5) });
let f = await openNear(make(), { files: 100, bytes: 1e6 }); assert.deepEqual(open(f), ['big', 'part', 'part/code', 'side']); assert.equal(await f.text('part/code/f1'), 'code f1');
f = await openNear(make(), { files: 16, bytes: 1e6 }); assert.deepEqual(open(f), ['part', 'part/code', 'side']);                       // a big one stays closed and doesn't close the others
f = await openNear(make(), { files: 100, bytes: 60 }); assert.deepEqual(open(f), []); assert.equal((await openSubs(f)), f);             // the page doesn't open on its own what is too much
f = await openSub(await openSub(f, 'part'), 'part/code'); assert.deepEqual(open(f), ['part', 'part/code']);                              // a tap does
assert.deepEqual(theirs(f).map(c => [c.do, c.path, c.to, c.repo]), [['edit', 'part/code/f1', undefined, 'part/code'], ['move', 'part/code/f2', 'part/code/g', 'part/code']]); assert.equal(f.changed.length, 0);
// what somebody opened stays open when the folder changes, and is taken as it is now
let fn; const live = { ...make(), watch: g => { fn = g; return () => { }; } }; f = await openSub(await openSub(live, 'part'), 'part/code'); let seen; f.watch(g => { seen = g; }); const later = make(); later.commit = 'd'; await fn(later); assert.deepEqual([open(seen), seen.commit], [['part', 'part/code'], 'd']);
await fn(repo('mega', 2)); assert.deepEqual(open(seen), []);                                                                             // it is gone
// closed and opened again: what lies in it opens as before, what one had closed stays closed, and nothing else opens. A file in it is out of sight, not gone
{ let g = shutSub(await openNear(make()), 'part'); g = shutSub(g, 'side'); await assert.rejects(new Proposal({ files: g }).text('part/f1'), x => x.closed && /not open here/.test(x.message)); await assert.rejects(new Proposal({ files: g }).text('nothing'), x => !x.closed);
  assert.deepEqual(open(await openSubs(await openSub(g, 'part'), { under: 'part' })), ['big', 'part', 'part/code']); assert.deepEqual(open(await openSubs(await openSub(g, 'part'), { under: 'part', shut: ['part/code'] })), ['big', 'part']); }
// the sidebar: the list on the repository, the lines on the file
const world = { files: f, nodes: [], forms: null }, row = n => side({ data: {}, links: [], kids: [], kind: 'folder', ...n }, world).filter(r => r.part === 'field');
assert.deepEqual(row({ dir: 'part/code', sub: f.subs.find(s => s.path === 'part/code') })[0].value, [{ what: 'changed', file: 'f1' }, { what: 'moved', file: 'f2 → g' }]);
assert.deepEqual(row({ file: 'part/code/f1' })[0].value, [{ line: 2, before: 'b', after: 'c' }]); assert.equal(row({ file: 'part/f1' }).length, 0); assert.equal(row({ dir: 'part', sub: f.subs.find(s => s.path === 'part') }).length, 0);
// own.json is made by a program, but it may have been changed on its way: nothing in it leads the page elsewhere
const asked = []; globalThis.fetch = async u => { asked.push(String(u)); return new Response('{}'); }; const o = await fromOwn({ name: 'x', at: 'folder:x', files: { a: 'é' }, others: { 'p.png': [9, 'https://x.org/a'], 'q.png': [9, '../up'], 'r.bin': [9] }, libraries: {}, subs: [{ path: 's', id: '1', file: 'in/../../x', many: 1, size: 1 }] });
assert.deepEqual(o.list, [{ path: 'a', size: 2 }, { path: 'p.png', size: 9 }, { path: 'q.png', size: 9 }, { path: 'r.bin', size: 9 }]); for (const p of ['p.png', 'q.png', 'r.bin', 'z']) await assert.rejects(o.bytes(p)); assert.equal(o.subs[0].why, 'is not there'); assert.deepEqual(asked, []);
{ // those of one depth are fetched side by side
  let now = 0, top = 0; const g = make(), slow = f => ({ ...f, sub: async p => { top = Math.max(top, ++now); await new Promise(r => setTimeout(r, 5)); now--; return slow(await f.sub(p)); } }); f = await openNear(slow(g), { files: 100, bytes: 1e6 }); assert.deepEqual(open(f), ['big', 'part', 'part/code', 'side']); assert.equal(top, 3);
}
console.log('ok');
