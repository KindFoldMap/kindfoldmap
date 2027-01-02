// The one place where our tests in JavaScript compare things. As strict as node:assert/strict, but a failure says the first difference in a short line:
// node writes out both sides whole, and a box of the map holds the whole map, so that one failing comparison once took more than 17 GB of memory.
// What comes out of here never carries the two sides along, because node writes out those, too. tests/hands.mjs tries it on a real map.
import strict from 'node:assert/strict'; import { isDeepStrictEqual } from 'node:util';

const LONG = 160, STEPS = 200000;
const cut = (s, n = LONG) => s.length > n ? `${s.slice(0, n)}... (${s.length} long)` : s;
const thing = v => v !== null && (typeof v === 'object' || typeof v === 'function');
const own = (v, k) => { const d = Object.getOwnPropertyDescriptor(v, k); return d && 'value' in d ? d.value : undefined; };
/** one value in a few words: a text or number as it is, of anything else only what it is, how large, and its name; never what lies in it */
function brief(v) {
  if (typeof v === 'string') return cut(JSON.stringify(v));
  if (!thing(v)) return Object.is(v, -0) ? '-0' : typeof v === 'bigint' ? `${v}n` : String(v);
  if (typeof v === 'function') return `the function ${cut(String(own(v, 'name') || 'without a name'), 60)}`;
  if (v instanceof Error) return `${cut(String(own(v, 'name') ?? v.constructor?.name ?? 'Error'), 60)}: ${cut(String(own(v, 'message') ?? ''))}`;
  if (v instanceof Date || v instanceof RegExp) return String(v);
  if (Array.isArray(v) || ArrayBuffer.isView(v)) return `a list of ${v.length ?? v.byteLength}`;
  if (v instanceof Map || v instanceof Set) return `a ${v instanceof Map ? 'Map' : 'Set'} of ${v.size}`;
  const name = ['path', 'name', 'id'].map(k => own(v, k)).find(x => typeof x === 'string'), kind = Object.getPrototypeOf(v)?.constructor?.name ?? 'object without a prototype';
  return `${/^[AEIO]/i.test(kind) ? 'an' : 'a'} ${cut(kind, 60)}${name === undefined ? ` with ${Object.keys(v).length} fields` : ` ${cut(JSON.stringify(name), 80)}`}`;
}
/** where two things first differ: [the way there, here, there], or nothing when it isn't found. Each pair is looked at once, however often it is met */
function first(a, b) {
  const seen = new Map(), todo = [['', a, b]]; let n = 0;
  while (todo.length && n++ < STEPS) {
    const [at, x, y] = todo.shift(); if (Object.is(x, y)) continue;
    if (!thing(x) || !thing(y) || typeof x === 'function' || typeof y === 'function' || Object.getPrototypeOf(x) !== Object.getPrototypeOf(y)) return [at, brief(x), brief(y)];
    if (seen.get(x)?.has(y)) continue; seen.has(x) ? seen.get(x).add(y) : seen.set(x, new Set([y]));
    if (Array.isArray(x) && x.length !== y.length) { const i = Array.from({ length: Math.min(x.length, y.length) }, (_, i) => i).find(i => !thing(x[i]) && !thing(y[i]) ? !Object.is(x[i], y[i]) : thing(x[i]) !== thing(y[i])) ?? Math.min(x.length, y.length);
      return [`${at}[${i}]`, i < x.length ? brief(x[i]) : 'nothing', i < y.length ? brief(y[i]) : 'nothing', `${x.length} long instead of ${y.length}`]; }
    if (x instanceof Map) { for (const [k, v] of x) if (!y.has(k)) { if (!thing(k)) return [`${at}.get(${brief(k)})`, brief(v), 'nothing']; } else todo.push([`${at}.get(${brief(k)})`, v, y.get(k)]); for (const [k, v] of y) if (!thing(k) && !x.has(k)) return [`${at}.get(${brief(k)})`, 'nothing', brief(v)]; }
    else if (x instanceof Set) { for (const v of x) if (!thing(v) && !y.has(v)) return [`${at}, in the set`, brief(v), 'nothing']; for (const v of y) if (!thing(v) && !x.has(v)) return [`${at}, in the set`, 'nothing', brief(v)]; }
    else if (x instanceof Date || x instanceof RegExp) { if (String(x) !== String(y) || +x !== +y && x instanceof Date) return [at, brief(x), brief(y)]; }
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) { const way = Array.isArray(x) ? `${at}[${k}]` : `${at}.${cut(k, 60)}`;
      if (!Object.hasOwn(y, k)) return [way, brief(x[k]), 'nothing']; if (!Object.hasOwn(x, k)) return [way, 'nothing', brief(y[k])]; todo.push([way, x[k], y[k]]); }
  }
  return null;
}
/** ends the test with one short line; an Error that the caller gave is thrown as it is, like node does */
function fail(said, line, from) { if (said instanceof Error) throw said; throw new strict.AssertionError({ message: cut(said === undefined ? line : `${cut(String(said), 400)}: ${line}`, 1200), stackStartFn: from }); }
const apart = (a, b) => { const d = first(a, b); if (!d) return `${brief(a)} and ${brief(b)} are not the same, and no place was found where they differ`;
  const [at, x, y, more] = d; return `${at ? `at ${cut(at.replace(/^\.(?!get\()/, ''), 300)}: ` : ''}is ${x}, should be ${y}${more ? ` (${more})` : ''}`; };

function assert(v, said) { if (!v) fail(said, `is ${brief(v)}, should be true`, assert); }
export default Object.assign(assert, {
  ok: assert,
  equal(a, b, said) { if (!Object.is(a, b)) fail(said, thing(a) && thing(b) ? `is ${brief(a)}, should be the very same ${brief(b)}` : `is ${brief(a)}, should be ${brief(b)}`, assert.equal); },
  notEqual(a, b, said) { if (Object.is(a, b)) fail(said, `is ${brief(a)}, and should be something else`, assert.notEqual); },
  deepEqual(a, b, said) { if (!isDeepStrictEqual(a, b)) fail(said, apart(a, b), assert.deepEqual); },
  notDeepEqual(a, b, said) { if (isDeepStrictEqual(a, b)) fail(said, `both are ${brief(a)} with the same in it, and should differ`, assert.notDeepEqual); },
  match(a, r, said) { if (typeof a !== 'string' || !(a.search(r) >= 0)) fail(said, `${brief(a)} should match ${cut(String(r))}`, assert.match); },
  doesNotMatch(a, r, said) { if (typeof a !== 'string' || a.search(r) >= 0) fail(said, `${brief(a)} should not match ${cut(String(r))}`, assert.doesNotMatch); },
  fail(said = 'this should not have been reached') { fail(undefined, String(said), assert.fail); }, throws: strict.throws, rejects: strict.rejects,
});
