// what a reader sees of a proposal, and taking steps back and bringing them again
import assert from 'node:assert/strict'; import { Proposal, said, undoKey } from '../map/propose.js'; import { review, told } from '../map/review.js';
const world = (T, more) => ({ files: { at: 'github:some/thing@' + 'a'.repeat(40), name: 'x', list: Object.keys(T).map(path => ({ path })), text: async p => T[p], ...more } }), body = async p => new URL(await p.issue('https://x.invalid/')).searchParams.get('body');
const T = { 'a.md': 'one\ntwo\nthree\n', 'b.md': 'b\n', 'src/c.py': 'c\n', 'long.md': 'x '.repeat(300) + 'the old word here ' + 'y '.repeat(300) + '\n' };

// back and forth
let p = new Proposal(world(T)); assert.equal(p.canBack, null); assert.equal(p.back(), null); assert.equal(await p.forth(), null);
await p.edit('a.md', 'one\n2\nthree\n'); await p.move('b.md', 'z.md'); assert.equal(said(p.canBack), 'move b.md to z.md');
p.back(); assert(p.now().has('b.md')); assert.equal(said(p.canForth), 'move b.md to z.md'); p.back(); assert.equal(await p.patch(), ''); assert.equal(p.canBack, null);
await p.forth(); await p.forth(); assert(p.now().has('z.md')); assert.equal(await p.text('a.md'), 'one\n2\nthree\n'); assert.equal(p.canForth, null);
p.back(); await p.add('new', 'n\n'); assert.equal(p.canForth, null);                                      // something new: what was undone is gone
p = new Proposal(world(T)); await p.edit('a.md', 'folder\n'); p.steps[0].here = true; assert.equal(p.canBack, null); await assert.rejects(p.without(0), /in the folder/);
{ const q = new Proposal(world(T)); await q.edit('a.md', 'mine\n'); q.back(); p.undone = q.undone; await assert.rejects(p.forth(), /changed meanwhile/); assert.equal(p.list.length, 1); }          // the folder changed while it was undone
// one out of the middle
p = new Proposal(world(T)); await p.edit('a.md', 'A\n'); await p.edit('b.md', 'B\n'); await p.edit('a.md', 'AA\n');
await assert.rejects(p.without(0), /change a\.md" builds on it/); assert.equal(p.list.length, 3); await p.without(1); assert.equal(await p.text('b.md'), 'b\n'); assert.equal(await p.text('a.md'), 'AA\n'); await p.forth(); assert.equal(await p.text('b.md'), 'B\n');

// before and after
p = new Proposal(world(T)); await p.edit('a.md', 'zero\none\n2\n', 'shorter @everyone'); await p.edit('long.md', T['long.md'].replace('old', 'new')); await p.add('n', 'hi\n![x](https://evil.invalid/p.png)\n```\n'); await p.remove('src'); await p.move('b.md', 'c.md');
const R = Object.fromEntries((await review(p)).map(c => [c.path, c]));
assert.deepEqual(R['a.md'].places, [{ line: 1, now: 1, before: [], after: ['zero'] }, { line: 2, now: 3, before: ['two', 'three'], after: ['2'] }]); assert.deepEqual(R['a.md'].notes, ['shorter @everyone']);
{ const { cut, before, after } = R['long.md'].places[0]; assert.equal(before[0].slice(cut.start, cut.before), 'old'); assert.equal(after[0].slice(cut.start, cut.after), 'new'); }
assert.equal(R['c.md'].said, 'move b.md to c.md');
const t = await told(p); assert.match(t, /### Change `a\.md`/); assert.match(t, /Before:\n```text\ntwo\nthree\n```\nAfter:\n```text\n2\n```/); assert.match(t, /…[^\n]{30,}old word[^\n]*…/); assert.match(t, /````text\nhi\n!\[x\]/);
{ let open = ''; for (const l of t.split('\n')) { const f = /^(`{3,})/.exec(l)?.[1]; if (f && !open) open = f; else if (f && l === open) open = ''; else if (!open) assert(!/@everyone|evil/.test(l), l); } assert.equal(open, ''); }          // a stranger's words stand only inside blocks
{ const b = await body(p); assert.match(b, /^5 files change\./); assert(b.indexOf('Before:') > 0 && b.indexOf('Before:') < b.indexOf('```diff')); assert.match(b, /<details><summary>/); assert.match(b, /\[See it on the map\]\(https:\/\/x\.invalid\/#at=/); }
p = new Proposal(world(T)); await p.edit('a.md', 'one\ntwo\nthree'); assert.equal((await review(p))[0].places[0].ends, true);                       // only the last line end goes
p = new Proposal(world(T)); await p.edit('a.md', 'one\ntwo\u202e\nthree\n'); assert.match(await told(p), /two⟨202E⟩/);
p = new Proposal(world(T)); p.note('a.md', 'why?'); assert.match(await body(p), /there is only a note[^]*why\?/);
{ let s = 9; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; p = new Proposal(world(T)); await p.add('long', Array.from({ length: 3000 }, () => rnd().toString(36)).join('\n')); const a = await p.issue('https://x.invalid/'); assert(a.length < 7600); assert.match(await body(p), /2970 more lines/); }          // too much for the exact lines: the words stay

// another repository inside this one is not ours to change
p = new Proposal(world({ ...T, 'sub/in/x': 'x' }, { subs: [{ path: 'sub/in', id: 'b'.repeat(40) }] }));
for (const f of [() => p.edit('sub/in/x', 'y'), () => p.add('sub/in/new', ''), () => p.move('a.md', 'sub/in/a.md'), () => p.remove('sub'), () => p.move('sub', 'other'), () => p.remove('sub/in')]) await assert.rejects(async () => f(), /another repository/);
assert.equal(p.list.length, 0); await p.add('sub/beside', ''); p.note('sub/in/x', 'look');
for (const [e, to] of [[{ ctrlKey: true, key: 'z' }, 'back'], [{ metaKey: true, shiftKey: true, key: 'Z' }, 'forth'], [{ ctrlKey: true, key: 'y' }, 'forth'], [{ key: 'z' }, null], [{ ctrlKey: true, altKey: true, key: 'z' }, null], [{ ctrlKey: true, key: 'z', target: { tagName: 'TEXTAREA' } }, null]]) assert.equal(undoKey(e), to);
console.log('ok');
