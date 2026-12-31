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
{ const P = new Map(), T = { getItem: k => P.get(k) ?? null, setItem: (k, v) => P.set(k, v) }, names = () => pins(T).map(e => e.name); assert.equal(names().length, 3); pin('github:a/b', 'Mine', T); assert.deepEqual(names().slice(3), ['Mine']); pin('github:a/b', 'Still mine', T); assert.deepEqual(names().slice(3), ['Still mine']);
  for (const e of pins(T)) unpin(e.key, T); assert.deepEqual(names(), []); P.set('kindfold pins', '[{"key":"javascript:x","name":"x"}]'); assert.deepEqual(names(), []); P.set('kindfold pins', 'broken'); assert.equal(names().length, 3); }
console.log('ok');
