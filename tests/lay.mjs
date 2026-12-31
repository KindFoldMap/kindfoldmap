// the layout in a file: one line changes, and nothing else
import assert from 'node:assert/strict';
import { layOf, layTo, uses } from '../map/lay.js';
assert.equal(layTo('', 'down'), '[draw]\nkids = "down"\n');
assert.equal(layTo('name = "a"\n', 'right'), 'name = "a"\n\n[draw]\nkids = "right"\n');
assert.equal(layTo('[draw]\nkids   = "down"   # why\ncolour = "#112233"\n\n[fields]\nkids = "mine"\n', 'bag'), '[draw]\nkids   = "bag"   # why\ncolour = "#112233"\n\n[fields]\nkids = "mine"\n');
assert.equal(layTo('[draw]\ncolour = "#112233"\n', 'bag'), '[draw]\nkids = "bag"\ncolour = "#112233"\n');
assert.equal(layTo('a = 1\r\n[draw]\r\nkids = \'flow\'\r\n', 'down'), 'a = 1\r\n[draw]\r\nkids = "down"\r\n');
assert.equal(layOf('[draw]\nkids = "flow"\n'), 'right'); assert.equal(layOf('a = 1\n'), undefined); assert.equal(layOf('not = = toml'), undefined);
for (const t of ['draw = {kids = "down"}\n', 'x = """\n[draw]\n"""\n', 'not = = toml\n']) assert.throws(() => layTo(t, 'right'), /can't be changed with a tap/);
console.log('ok');

// the list of libraries: one entry changes, and nothing else
const A = 'name = "a"   # mine\n\n[uses]\nthinking = "../lib/thinking"   # ideas\ndoing    = {from = "../lib/doing", take = [\n  "person",   # one\n  "needs",\n]}\n# a word at the end\n\n[draw]\nkids = "bag"\n';
assert.equal(uses(A, 'thinking', null), A.replace('thinking = "../lib/thinking"   # ideas\n', ''));
assert.equal(uses(A, 'thinking', 'o/r/thinking@v1.0'), A.replace('"../lib/thinking"', '"o/r/thinking@v1.0"'));
assert.equal(uses(A, 'doing', null), A.replace(/doing[^]*?\]\}\n/, ''));
assert.equal(uses(A, 'doing', '../lib/doing'), A.replace(/\{from[^]*?\]\}/, '"../lib/doing"'));
assert.equal(uses(A, 'thinking', { from: '../lib/thinking', leave: ['idea', 'a "b"'] }), A.replace('"../lib/thinking"', '{from = "../lib/thinking", leave = ["idea", "a \\"b\\""]}'));
assert.equal(uses(A, 'telling', '../lib/telling'), A.replace(']}\n', ']}\ntelling = "../lib/telling"\n'));
assert.equal(uses('[uses]\nthinking = "./a"', 'do', './b'), '[uses]\nthinking = "./a"\ndo       = "./b"\n');
assert.equal(uses('[ uses ] # libraries\r\na = "./a" # x\r\n', 'a', './b'), '[ uses ] # libraries\r\na = "./b" # x\r\n');
assert.equal(uses('', 'a', './a'), '[uses]\na = "./a"\n');
assert.equal(uses('n = 1\n[draw]\nkids = "bag"', 'a', './a'), 'n = 1\n[draw]\nkids = "bag"\n\n[uses]\na = "./a"\n');
assert.equal(uses('[uses]\r\na = "./a"\r\n\r\n[draw]\r\n', 'b', './b'), '[uses]\r\na = "./a"\r\nb = "./b"\r\n\r\n[draw]\r\n');
assert.equal(uses('[uses]\r\na = "./a"\r\n', 'a', './c'), '[uses]\r\na = "./c"\r\n');
assert.equal(uses('[uses]\n"a" = "./a # b"\n', 'a', './c'), '[uses]\n"a" = "./c"\n');
assert.equal(uses('[uses]\na = "./a"\n', 'a', null), '[uses]\n');                // the empty list stays, so that one can put it on again
assert.equal(uses(uses('[uses]\na = "./a"\n', 'a', null), 'a', './a'), '[uses]\na = "./a"\n');
assert.equal(uses('a = 1\n', 'x', null), 'a = 1\n');                                 // not there: nothing to take off
for (const t of ['uses = {a = "./a"}\n', '[uses.a]\nfrom = "./a"\n', 'uses.a = "./a"\n', 'x = """\n[uses]\n"""\n', 'not = = toml\n', 'uses = 3\n']) for (const v of ['./b', null]) if (!(v === null && t.startsWith('x ='))) assert.throws(() => uses(t, 'a', v), /can't be changed with a tap/, t);
for (const n of ['', 'a b', 'a.b', 'a"', 'ä']) assert.throws(() => uses('', n, './a'), /made of letters/);
assert.throws(() => uses('', 'a', './\u007f'), /can't be changed/);
