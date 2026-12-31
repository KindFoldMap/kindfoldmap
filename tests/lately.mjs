// what was opened lately: newest first, each once, twelve at most, and nothing strange out of the store
import assert from 'node:assert/strict';
import { lately, opened, moved, forget, pins, pin, unpin } from '../map/lately.js';
const M = new Map(), S = { getItem: k => M.get(k) ?? null, setItem: (k, v) => M.set(k, v) }, keys = () => lately(S).map(e => e.key);
opened({ key: 'github:a/b', name: 'b' }, S); opened({ key: 'folder:mine', name: 'mine' }, S); opened({ key: 'github:a/b', name: 'b', box: 'x/y' }, S);
assert.deepEqual(keys(), ['github:a/b', 'folder:mine']); assert.equal(lately(S)[0].box, 'x/y');
moved('github:a/b', 'z', S); assert.equal(lately(S)[0].box, 'z'); moved('github:a/b', undefined, S); assert.equal(lately(S)[0].box, undefined); moved('github:no/one', 'z', S); assert.equal(keys().length, 2);
for (let i = 0; i < 20; i++) opened({ key: 'github:a/n' + i, name: 'n' + i }, S); assert.equal(keys().length, 12); assert.equal(keys()[0], 'github:a/n19');
forget('github:a/n19', S); assert.equal(keys()[0], 'github:a/n18'); forget(undefined, S); assert.deepEqual(keys(), []);
for (const bad of ['not json', '{}', '[1,null,{"key":"javascript:x","name":"x"},{"key":"github:a/b"}]']) { M.set('kindfold lately', bad); assert.deepEqual(lately(S), []); }
assert.deepEqual(opened({ key: 'github:a/b', name: 'b' }, { getItem() { throw 1; }, setItem() { throw 1; } }).length, 1);
// the pinned list belongs to the user: three to begin with, any of them can go, and an empty list stays empty
{ const P = new Map(), T = { getItem: k => P.get(k) ?? null, setItem: (k, v) => P.set(k, v) }, names = () => pins(T).map(e => e.name); assert.equal(names().length, 3); pin({ key: 'github:a/b', name: 'Mine' }, T); assert.deepEqual(names().slice(3), ['Mine']); pin({ key: 'github:a/b', name: 'Still mine' }, T); assert.deepEqual(names().slice(3), ['Still mine']);
  for (const e of pins(T)) unpin(e, T); assert.deepEqual(names(), []); P.set('kindfold pins', '[{"key":"javascript:x","name":"x"}]'); assert.deepEqual(names(), []); P.set('kindfold pins', 'broken'); assert.equal(names().length, 3); }
// a pin can stay on a branch or a commit; the same repository stands there once for each state
{ const P = new Map([['kindfold pins', '[]']]), T = { getItem: k => P.get(k) ?? null, setItem: (k, v) => P.set(k, v) }, all = () => pins(T).map(e => `${e.name}@${e.at || ''}`), e = { key: 'github:a/b', name: 'B' }, id = 'c'.repeat(40);
  pin(e, T); pin({ key: 'github:x/y', name: 'Y' }, T); pin({ ...e, at: 'dev/one' }, T); assert.deepEqual(all(), ['B@', 'Y@', 'B@dev/one']); pin({ ...e, at: id }, T, e); assert.deepEqual(all(), [`B@${id}`, 'Y@', 'B@dev/one']);
  pin({ ...e, at: 'dev/one' }, T, { ...e, at: id }); assert.deepEqual(all(), ['B@dev/one', 'Y@']); pin({ ...e, name: 'New', at: 'dev/one' }, T); assert.deepEqual(all(), ['New@dev/one', 'Y@']); unpin(e, T); assert.equal(all().length, 2); unpin({ ...e, at: 'dev/one' }, T); assert.deepEqual(all(), ['Y@']);
  P.set('kindfold pins', JSON.stringify([{ ...e, at: 7 }, { ...e, at: 'a\u202eb' }, { ...e, at: '' }])); assert.deepEqual(all(), []); }
// a repository inside another one that was closed here stays closed at the next visit, and forgetting a map forgets that, too
{ const { was_shut, keep_shut, forget } = await import('../map/lately.js'), P = new Map(), T = { getItem: k => P.get(k) ?? null, setItem: (k, v) => P.set(k, v), removeItem: k => P.delete(k) }; assert.deepEqual(was_shut('github:a/b', T), []); keep_shut('github:a/b', [], T); assert.equal(P.size, 0); keep_shut('github:a/b', ['x/y'], T); keep_shut('github:c/d', ['z'], T);
  assert.deepEqual([was_shut('github:a/b', T), was_shut('github:c/d', T)], [['x/y'], ['z']]); keep_shut('github:c/d', [], T); assert.deepEqual(was_shut('github:c/d', T), []); forget('github:a/b', T); assert.deepEqual(was_shut('github:a/b', T), []); }
console.log('ok');
