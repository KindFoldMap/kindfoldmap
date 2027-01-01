// The net: one line between two folders, and what it counts. For tests/test_map.py
import assert from 'node:assert/strict';
import { between, heavy, isTest, unread } from '../map/between.js';
// a tree out of paths; [from, to, sort] are the lines; a path with * hasn't been read
function tree(paths, lines) {
  const root = { path: '', name: 'r', dir: '', deep: 0, up: null, kids: [], links: [] }, at = new Map([['', root]]), all = [root];
  const put = (path, more) => { const i = Math.max(path.lastIndexOf('/'), path.lastIndexOf('#')), dir = i < 0 ? '' : path.slice(0, i), up = at.get(dir) || put(dir, { dir }), n = { path, name: path.slice(i + 1), up, deep: up.deep + 1, kids: [], links: [], ...more }; up.kids.push(n); at.set(path, n); all.push(n); return n; };
  for (const p of paths) { const path = p.replace('*', ''); put(path, { file: path.split('#')[0], got: !p.endsWith('*') }); } for (const [a, b, name = 'imports'] of lines) at.get(a).links.push({ to: at.get(b), name }); return { all, at };
}
const P = ['a/x.py', 'a/x.py#C', 'a/y.py', 'a/deep/z.py', 'a/tests/t.py', 'a/late.py*', 'a/locale/de.py*', 'a/tests/late.py*', 'b/m.py', 'b/n.py', 'c/o.py*', 'top.py'];
const { all, at } = tree(P, [['a/x.py', 'b/m.py'], ['a/x.py', 'b/n.py'], ['a/x.py#C', 'b/n.py'], ['a/deep/z.py', 'b/m.py'], ['a/tests/t.py', 'b/m.py'], ['b/n.py', 'a/y.py'], ['a/x.py', 'a/y.py'], ['a/deep/z.py', 'a/y.py'], ['a/deep/z.py', 'a/tests/t.py'], ['top.py', 'b/m.py'], ['a/y.py', 'b/m.py', 'mentions'], ['b', 'b/m.py']]);
const N = between(all, new Set(['imports'])), of = (a, b) => N.find(o => o.a.path === a && o.b.path === b);
// files, not lines: x.py imports twice, and its class once more, and is one file; tests apart; each way by itself
let o = of('a', 'b'); assert.equal(o.files.size, 2); assert.equal(o.tests.size, 1); assert.equal(o.count, 5); assert.equal(of('b', 'a').files.size, 1);
// within a folder they part further in; a single file is no folder; another sort isn't counted; a folder and what lies in it have no line
assert.equal(of('a/deep', 'a/tests').files.size, 1); assert.equal(N.length, 3); assert.equal(between(all, new Set(['mentions'])).length, 1);
// what nobody has read: what the project is made of, tests, and the rest
const left = unread(all); assert.deepEqual(left(at.get('a')), { files: 1, tests: 1, rest: 1 }); assert.deepEqual(left(at.get('b')), { files: 0, tests: 0, rest: 0 }); assert.deepEqual(left(at.get('')), { files: 2, tests: 1, rest: 1 });
// the more files the thicker; open, and one strand, as long as what is unread could still change that
const w = (n, files) => heavy({ files: { size: n } }, { files }); assert.deepEqual(w(1, 0), [1, false]); assert(w(200, 0)[0] > w(20, 0)[0]); assert.deepEqual(w(4, 20), [1, true]); assert.equal(w(215, 2)[1], false); assert.deepEqual(w(0, 0), [1, false]);
for (const p of ['tests/a.py', 'x/__tests__/a.ts', 'a/test_b.py', 'a/b_test.go', 'a/b.test.tsx', 'a/b.spec.js']) assert(isTest(p), p); for (const p of ['a/latest.py', 'contest/a.py', 'a/testing.py']) assert(!isTest(p), p);
