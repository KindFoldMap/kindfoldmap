// Finding a box, and which files of a big repository are read first. For tests/test_map.py
import assert from 'node:assert/strict'; import fs from 'fs';
import { seek } from '../map/seek.js'; import { beside, pieces } from '../map/code.js'; import { read } from '../map/read.js'; import { tidy } from '../map/files.js';
const n = (path, name = path.split('#').pop(), kind = 'class', says = '') => ({ path, name, kind, says }), found = (L, q) => seek(L, q).hits.map(x => x.path);

// the exact name first, also with its capitals; the project before its tests; then what only holds the word
const L = [n('tests/a.py#QuerySetTest'), n('tests/a.py#QuerySet'), n('db/query.py#QuerySet'), n('db/x.py#queryset'), n('db/query.py#lines', 'around them', 'lines', 'a QuerySet is made here')];
assert.deepEqual(found(L, 'QuerySet'), ['db/query.py#QuerySet', 'tests/a.py#QuerySet', 'db/x.py#queryset', 'tests/a.py#QuerySetTest', 'db/query.py#lines']); assert(seek(L, ' QuerySet ').exact); assert(!seek(L, 'Query').exact);
assert.deepEqual(found([n('a/renderElement.ts', 'renderElement.ts', 'file'), n('a/renderElements.ts', 'renderElements.ts', 'file')], 'renderelement'), ['a/renderElement.ts', 'a/renderElements.ts']);
// several words: all of them, wherever they stand; only when no box has them all, those that have some, and it is said
const W = [n('core/wsgi.py#Handler', 'Handler', 'class', 'answers a request'), n('core/base.py#Handler', 'Handler'), n('docs/request.md', 'request.md', 'file')];
assert.deepEqual(seek(W, 'request handler'), { hits: [W[0]], exact: false, some: false }); const s = seek(W, 'handler nowhere'); assert(s.some && s.hits.length === 2 && !s.exact); assert.deepEqual(seek(W, 'nowhere').hits, []); assert.deepEqual(seek(W, '   ').hits, []);
for (const p of ['tests/a.py', 'a/test/b.js', 'src/a.test.ts', 'conf/locale/de/x.po', 'a/__tests__/b.js', 'x_test.go', 'vendor/a.go', 'test_a.py']) assert.equal(beside(p), 1, p);
for (const p of ['src/a.ts', 'django/test_utils/a.py', 'latest/a.py', 'contest.py', 'a/protests/b.py', 'db/query.py#tests/x']) assert.equal(beside(p), 0, p);

// a function with one parameter in each line is one; brackets that hold a sum or a call are none
const P = pieces('export const a = (\n  x: number,\n  f: () => void = () => {},\n) => {\n  return 1;\n};\nconst b = (\n  1 + 2\n);\nconst c = async (\n  x,\n): Promise<{\n  y: number;\n}> => {\n  go();\n};\nconst d = <T,>(\n  x: T,\n) => x;\nconst e = (\n  q ? 1 : 2\n) + m((z) => z);\nconst f = (\n  never closed', 'a.ts');
assert.deepEqual(P.map(p => [p.name, p.kind, p.from, p.to]), [['a', 'function', 0, 5], ['c', 'function', 9, 15], ['d', 'function', 16, 18]]);

// a big repository: hundreds of folders without a word cost nothing, and what the project is made of comes before tests and translations. Asked again, the rest comes
const T = {}; for (let i = 0; i < 900; i++) T[`a/locale/x${i}/words.po`] = 'msgid ""'; for (let i = 0; i < 900; i++) T[`tests/t${i}/test_x.py`] = 'class Test:\n    pass\n'; for (let i = 0; i < 800; i++) T[`src/deep/down/here/m${i}.py`] = `class Made${i}:\n    pass\n`;
const w = await read({ name: 'big', at: 'folder:big', start: '', list: tidy(Object.entries(T).map(([path, t]) => ({ path, size: t.length }))), left: [], wrong: [], subs: [], text: async p => T[p], bytes: async p => new TextEncoder().encode(T[p]) }, { forms: JSON.parse(fs.readFileSync('map/forms.json', 'utf8')) });
await w.fill(); assert.equal(w.nodes.filter(k => /^Made\d+$/.test(k.name)).length, 800); let t = w.reader.told_read(); assert.deepEqual(t, { read: 800, all: 2600, big: 0 });
for (let i = 0; i < 9 && t.read < t.all; i++) { await w.fill(); const u = w.reader.told_read(); assert(u.read > t.read); t = u; } assert.deepEqual(t, { read: 2600, all: 2600, big: 0 }); assert(seek(w.nodes, 'Test').exact);
