// the layout in a file: one line changes, and nothing else
import assert from 'node:assert/strict';
import { layOf, layTo } from '../map/lay.js';
assert.equal(layTo('', 'down'), '[draw]\nkids = "down"\n');
assert.equal(layTo('name = "a"\n', 'right'), 'name = "a"\n\n[draw]\nkids = "right"\n');
assert.equal(layTo('[draw]\nkids   = "down"   # why\ncolour = "#112233"\n\n[fields]\nkids = "mine"\n', 'bag'), '[draw]\nkids   = "bag"   # why\ncolour = "#112233"\n\n[fields]\nkids = "mine"\n');
assert.equal(layTo('[draw]\ncolour = "#112233"\n', 'bag'), '[draw]\nkids = "bag"\ncolour = "#112233"\n');
assert.equal(layTo('a = 1\r\n[draw]\r\nkids = \'flow\'\r\n', 'down'), 'a = 1\r\n[draw]\r\nkids = "down"\r\n');
assert.equal(layOf('[draw]\nkids = "flow"\n'), 'right'); assert.equal(layOf('a = 1\n'), undefined); assert.equal(layOf('not = = toml'), undefined);
for (const t of ['draw = {kids = "down"}\n', 'x = """\n[draw]\n"""\n', 'not = = toml\n']) assert.throws(() => layTo(t, 'right'), /can't be changed with a tap/);
console.log('ok');
