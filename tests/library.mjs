// Libraries straight from GitHub, against a GitHub that is made up here: which addresses are asked, and what goes along
import assert from 'node:assert/strict';
import { libraries, step, written } from '../map/uses.js';
import { HOME } from '../map/home.js';
import { finder } from '../map/find.js';
import { listed_anew, read, strange } from '../map/read.js';
let asked = []; const R = (b, status = 200) => new Response(b, { status }), F = { 'one/words/HEAD/soft/about.toml': 'gives = ["part", "gone", "lanes"]', 'one/words/HEAD/soft/forms/part.toml': 'is = "kind"\nsays = "x"\n["__proto__"]\nbad = 1', 'one/words/HEAD/soft/forms/lanes.toml': 'is = "shape"\nsays = "x"', 'one/words/HEAD/soft/forms/lanes.js': 'draw()', 'two/more/v1/about.toml': 'gives = []' };
globalThis.fetch = async (url, o) => { asked.push([url, o]); const t = F[url.replace('https://raw.githubusercontent.com/', '')]; return t === undefined ? R('', 404) : R(t); };
const place = (s, at = { repo: '', version: '', path: '' }) => step(at, s), files = more => ({ at: 'github:one/secret-plan@' + 'c'.repeat(40), closed: true, ...more }), of = (more = {}, has = () => false, text) => libraries(files(more), has, text);

const L = await of()(place('../words/soft')); assert.deepEqual(Object.keys(L.forms), ['part', 'gone', 'lanes']); assert.equal(L.forms.gone, null); assert.equal(L.forms.lanes.code, 'draw()'); assert.equal({}.bad, undefined); assert.equal(Object.getPrototypeOf(L.forms.part), null);
assert.equal(asked.length, 7); for (const [url, o] of asked) { assert(url.startsWith('https://raw.githubusercontent.com/one/words/HEAD/soft/')); assert(!url.includes('secret')); { const { signal, ...rest } = o; assert(signal instanceof AbortSignal); assert.deepEqual(rest, { credentials: 'omit', referrerPolicy: 'no-referrer' }); } }      // no token, and no word of the private repository
asked = []; await of()(place('two/more@v1')); assert.deepEqual(asked.map(x => x[0]), [`https://raw.githubusercontent.com/two/more/v1/${HOME}/about.toml`, 'https://raw.githubusercontent.com/two/more/v1/about.toml']);
// a library whose words are all hidden, and one that hides only its forms
{ F[`one/shy/HEAD/${HOME}/about.toml`] = 'gives = ["part"]'; F[`one/shy/HEAD/${HOME}/forms/part.toml`] = 'is = "kind"\nsays = "x"'; F['one/half/HEAD/about.toml'] = 'gives = ["part"]'; F[`one/half/HEAD/${HOME}/forms/part.toml`] = 'is = "kind"\nsays = "y"'; asked = [];
  assert.equal((await of()(place('one/shy'))).forms.part.says, 'x'); assert.equal(asked.length, 3); assert.equal((await of()(place('one/half'))).forms.part.says, 'y'); }
await assert.rejects(of()(place('two/more@v2')), /two\/more@v2 is not on GitHub for everybody/);
asked = []; const own = of({ libraries: JSON.parse('{"one/words/soft": {"uses": {}, "forms": {"__proto__": {"is": "kind"}, "a": null}}}') }); const o = await own(place('../words/soft').repo ? place('../words/soft') : { repo: 'one/words', version: '', path: 'soft' }); assert.deepEqual(Object.keys(o.forms), ['__proto__', 'a']); assert.equal(asked.length, 0);
await of({}, p => p === 'in/about.toml', async () => 'gives = []')(place('./in')); assert.equal(asked.length, 0);
await of({ at: 'folder:x', origin: 'one/here' })(place('../words/soft')); assert.equal(asked.length, 7); await assert.rejects(of({ at: 'folder:x' })(place('../words/soft')), /write owner\/repository\/soft/);
for (const [s, w] of [['a/b', 'a/b'], ['a/b.git/c d@v1', 'a/b/c d@v1'], ['./x/../y', 'y'], ['../x', '../x'], ['../x/./y/../z', '../x/z']]) assert.equal(written(place(s)), w); for (const s of ['a', 'a/..', 'a/b/../c', 'a/b@..', '../../x', '/x', 'https://x/y/z', 'a/b\n']) assert.throws(() => place(s), undefined, s);
assert.equal(written(place('../y', { repo: 'a/b', version: 'v1', path: 'x' })), 'a/b/y@v1'); assert.equal(written(place('../../c/y', { repo: 'a/b', version: 'v1', path: 'x' })), 'a/c/y');

// a proposed list of libraries counts at once, and what was fetched once is not fetched again
{ const D = { 'about.toml': 'name = "a"\n[uses]\nsoft = "one/words/soft"\n', 'p.toml': 'is = "part"\n', 'q.toml': 'is = "part"\n', 'r.toml': 'is = "room"\n' }, reads = []; F['two/rooms/v1/about.toml'] = 'gives = ["room"]'; F['two/rooms/v1/forms/room.toml'] = 'is = "kind"\nsays = "x"'; F['one/words/HEAD/soft/about.toml'] = 'gives = ["part"]';
  const w = await read({ name: 'a', at: 'github:one/a@' + 'c'.repeat(40), start: '', left: [], wrong: [], list: Object.keys(D).map(path => ({ path, size: D[path].length })), text: async p => { reads.push(p); return D[p]; } }, { forms: { thing: 'is = "kind"\nsays = "x"' } }); await w.fill();
  const has = (w, k) => k in w.forms.kinds, plain = w => w.wrong.filter(x => /looks plain/.test(x[1])).map(x => x[1]), to = u => p => p === 'about.toml' && u !== null ? 'name = "a"\n[uses]\n' + u : undefined;
  assert(has(w, 'part')); assert.equal(plain(w).length, 1); assert.equal(await listed_anew(w, () => undefined), null); assert.equal(await listed_anew(w, to('soft = "one/words/soft" # why\n')), null); assert.equal(await listed_anew(w, to('soft = = broken')), null);
  asked = []; reads.length = 0; const off = await listed_anew(w, to('')); assert(!has(off, 'part')); assert.equal(plain(off).length, 2); assert(plain(off).some(x => x.startsWith('looks plain, and 1 more: no form is called "part"'))); assert.equal(await listed_anew(off, to('')), null);
  const back = await listed_anew(off, to(null)); assert(has(back, 'part')); assert.deepEqual(back.wrong, w.wrong); assert.deepEqual(back.nodes.map(n => [n.path, n.kind, n.colour]), w.nodes.map(n => [n.path, n.kind, n.colour])); assert.deepEqual([asked, reads], [[], []]);
  const both = 'soft = "one/words/soft"\nmore = {from = "two/rooms@v1", take = ["room"]}\n', real = globalThis.fetch; globalThis.fetch = async () => { throw new TypeError('no connection'); };
  const away = await listed_anew(w, to(both)); assert(has(away, 'part') && !has(away, 'room')); assert(away.wrong.some(x => /^uses\.more two\/rooms@v1 could not be fetched$/.test(x[1]))); globalThis.fetch = real;
  const other = await listed_anew(w, to(both)); assert(has(other, 'room')); assert.equal(plain(other).length, 0); assert.equal(asked.length, 3);              // it failed before, and is asked for again
  // the libraries that somebody else chose wait: a new one stays out, one that was changed stays as it was
  asked = []; const held = strange(w), stays = await listed_anew(w, to(both), { held }); assert.deepEqual([...held], ['two/rooms@v1']); assert(has(stays, 'part') && !has(stays, 'room')); assert.equal(asked.length, 0); { const same = strange(w); assert.equal(await listed_anew(stays, to(both), { held: same }), null); assert.deepEqual([...same], [...held]); }
  const sly = 'soft = "evil/words/soft"\n', H = strange(w), was = await listed_anew(w, to(sly), { held: H }); assert.deepEqual([...H], ['evil/words/soft']); assert(has(was, 'part')); assert.equal(plain(was).length, 1); { const none = strange(w); await listed_anew(w, to('soft = {from = "one/words/soft", take = []}\n'), { held: none }); assert.deepEqual([...none], []); } assert.equal(asked.length, 0);
  const let_in = strange(w, new Set(held)); assert(has(await listed_anew(stays, to(both), { held: let_in }), 'room'), 'let in by its name, it counts'); assert.deepEqual([...let_in], []);
}

// a pattern that never ends is stopped beside the page, and the next one is tried all the same
let made = 0; globalThis.Worker = class { constructor() { made++; setTimeout(() => this.onmessage({ data: 'ready' }), 1); } postMessage([s]) { if (s !== 'slow') setTimeout(() => this.onmessage({ data: s === 'odd' ? { wrong: 'can’t be read here' } : { found: [[]] } }), 1); } terminate() { this.ended = true; } };
const f = finder(30); await assert.rejects(f.seek('slow', ['x']), /takes too long/); assert.deepEqual(await f.seek('good', ['x']), [[]]); await assert.rejects(f.seek('odd', ['x']), /can’t be read/); await f.seek('good', ['x']); assert.equal(made, 2); f.end();
// our own libraries have moved: the old address, the new one and the folder beside us are one library, somebody else's of that name is not
{ const { step, written } = await import('../map/uses.js'), at = (repo, w) => written(step({ repo, version: '', path: '' }, w)), N = 'KindFoldMap/kindfold-library/thinking';
  for (const w of ['YoraiLeviAIAgentBot/kindfold-library/thinking', N]) assert.equal(at('', w), N); assert.equal(at('YoraiLeviAIAgentBot/kindfold', '../kindfold-library/thinking'), N); assert.equal(at('', 'YoraiLeviAIAgentBot/kindfold-library/thinking@v1'), N + '@v1');
  for (const w of ['ann/kindfold-library/thinking', 'YoraiLeviAIAgentBot/other/x', 'YoraiLeviAIAgentBot/kindfold-library-2/x']) assert.equal(at('', w), w); }
// several repositories in one map name the same library: GitHub is asked once, and again only after it failed
{ let n = 0, ok = false; const real = globalThis.fetch; globalThis.fetch = async u => { n++; return !ok ? new Response('', { status: 403 }) : /\/about\.toml$/.test(u) && !/kindfoldmap\/about/.test(u) ? new Response('gives = []') : new Response('', { status: 404 }); };
  const all = new Map(), L = ['a', 'b', 'c'].map(x => libraries({ at: `github:o/${x}@${'1'.repeat(40)}` }, () => false, null, all)), p = { repo: '', version: '', path: '../words' };
  for (const l of L) await assert.rejects(l(p)); ok = true; n = 0; await Promise.all(L.map(l => l(p))); const once = n; await L[0]({ repo: 'o/words', version: '', path: '' }); assert.equal(n, once); assert.equal(once, 2); globalThis.fetch = real; }
console.log('ok');
