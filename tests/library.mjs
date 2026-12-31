// Libraries straight from GitHub, against a GitHub that is made up here: which addresses are asked, and what goes along
import assert from 'node:assert/strict';
import { libraries, step, written } from '../map/uses.js';
import { finder } from '../map/find.js';
let asked = []; const R = (b, status = 200) => new Response(b, { status }), F = { 'one/words/HEAD/soft/about.toml': 'gives = ["part", "gone", "lanes"]', 'one/words/HEAD/soft/forms/part.toml': 'is = "kind"\nsays = "x"\n["__proto__"]\nbad = 1', 'one/words/HEAD/soft/forms/lanes.toml': 'is = "shape"\nsays = "x"', 'one/words/HEAD/soft/forms/lanes.js': 'draw()', 'two/more/v1/about.toml': 'gives = []' };
globalThis.fetch = async (url, o) => { asked.push([url, o]); const t = F[url.replace('https://raw.githubusercontent.com/', '')]; return t === undefined ? R('', 404) : R(t); };
const place = (s, at = { repo: '', version: '', path: '' }) => step(at, s), files = more => ({ at: 'github:one/secret-plan@' + 'c'.repeat(40), closed: true, ...more }), of = (more = {}, has = () => false, text) => libraries(files(more), has, text);

const L = await of()(place('../words/soft')); assert.deepEqual(Object.keys(L.forms), ['part', 'gone', 'lanes']); assert.equal(L.forms.gone, null); assert.equal(L.forms.lanes.code, 'draw()'); assert.equal({}.bad, undefined); assert.equal(Object.getPrototypeOf(L.forms.part), null);
assert.equal(asked.length, 5); for (const [url, o] of asked) { assert(url.startsWith('https://raw.githubusercontent.com/one/words/HEAD/soft/')); assert(!url.includes('secret')); { const { signal, ...rest } = o; assert(signal instanceof AbortSignal); assert.deepEqual(rest, { credentials: 'omit', referrerPolicy: 'no-referrer' }); } }      // no token, and no word of the private repository
asked = []; await of()(place('two/more@v1')); assert.equal(asked[0][0], 'https://raw.githubusercontent.com/two/more/v1/about.toml');
await assert.rejects(of()(place('two/more@v2')), /two\/more@v2 is not on GitHub for everybody/);
asked = []; const own = of({ libraries: JSON.parse('{"one/words/soft": {"uses": {}, "forms": {"__proto__": {"is": "kind"}, "a": null}}}') }); const o = await own(place('../words/soft').repo ? place('../words/soft') : { repo: 'one/words', version: '', path: 'soft' }); assert.deepEqual(Object.keys(o.forms), ['__proto__', 'a']); assert.equal(asked.length, 0);
await of({}, p => p === 'in/about.toml', async () => 'gives = []')(place('./in')); assert.equal(asked.length, 0);
await of({ at: 'folder:x', origin: 'one/here' })(place('../words/soft')); assert.equal(asked.length, 5); await assert.rejects(of({ at: 'folder:x' })(place('../words/soft')), /write owner\/repository\/soft/);
for (const [s, w] of [['a/b', 'a/b'], ['a/b.git/c d@v1', 'a/b/c d@v1'], ['./x/../y', 'y'], ['../x', '../x'], ['../x/./y/../z', '../x/z']]) assert.equal(written(place(s)), w); for (const s of ['a', 'a/..', 'a/b/../c', 'a/b@..', '../../x', '/x', 'https://x/y/z', 'a/b\n']) assert.throws(() => place(s), undefined, s);
assert.equal(written(place('../y', { repo: 'a/b', version: 'v1', path: 'x' })), 'a/b/y@v1'); assert.equal(written(place('../../c/y', { repo: 'a/b', version: 'v1', path: 'x' })), 'a/c/y');

// a pattern that never ends is stopped beside the page, and the next one is tried all the same
let made = 0; globalThis.Worker = class { constructor() { made++; setTimeout(() => this.onmessage({ data: 'ready' }), 1); } postMessage([s]) { if (s !== 'slow') setTimeout(() => this.onmessage({ data: s === 'odd' ? { wrong: 'can’t be read here' } : { found: [[]] } }), 1); } terminate() { this.ended = true; } };
const f = finder(30); await assert.rejects(f.seek('slow', ['x']), /takes too long/); assert.deepEqual(await f.seek('good', ['x']), [[]]); await assert.rejects(f.seek('odd', ['x']), /can’t be read/); await f.seek('good', ['x']); assert.equal(made, 2); f.end();
console.log('ok');
