// a proposal written into a folder that is made up here, with the names and errors of a real FileSystemDirectoryHandle
import assert from 'node:assert/strict';
import { write } from '../map/write.js';
import { Proposal } from '../map/propose.js';
const no = name => Object.assign(new Error(name), { name }), enc = new TextEncoder();
function Dir(o, log, at = '') {
  return {
    kind: 'directory', async requestPermission() { return log.allow; }, async queryPermission() { return log.allow; },
    async getDirectoryHandle(n, { create } = {}) { if (o[n] instanceof Uint8Array) throw no('TypeMismatchError'); if (!o[n]) { if (!create) throw no('NotFoundError'); o[n] = {}; } return Dir(o[n], log, at + n + '/'); },
    async getFileHandle(n, { create } = {}) { if (o[n] && !(o[n] instanceof Uint8Array)) throw no('TypeMismatchError'); if (!o[n]) { if (!create) throw no('NotFoundError'); o[n] = new Uint8Array(); }
      return { async getFile() { return new Blob([o[n]]); }, async createWritable() { let b; return { async write(x) { if (log.full === at + n) throw no('QuotaExceededError'); b = x; }, async close() { o[n] = b; log.push('w ' + at + n); }, async abort() { } }; } }; },
    async removeEntry(n) { delete o[n]; log.push('r ' + at + n); }
  };
}
const start = () => ({ 'a.txt': enc.encode('one\ntwo\n'), 'win.txt': enc.encode('one\r\ntwo\r\n'), 'gone.md': enc.encode('bye\n'), sub: { 'old.py': enc.encode('x = 1\n') }, '.git': { config: enc.encode('k') } });
const T = { 'a.txt': 'one\ntwo\n', 'win.txt': 'one\ntwo\n', 'gone.md': 'bye\n', 'sub/old.py': 'x = 1\n' };
const world = (more = {}) => ({ files: { at: 'folder:x', left: ['node_modules'], wrong: [['link', 'is a symbolic link']], list: Object.keys(T).map(path => ({ path, size: 1 })), text: async p => T[p], ...more } });
const read = o => Object.fromEntries(Object.entries(o).flatMap(([n, x]) => x instanceof Uint8Array ? [[n, new TextDecoder().decode(x)]] : Object.entries(read(x)).map(([m, y]) => [`${n}/${m}`, y])));
const log = () => Object.assign([], { allow: 'granted' });

let o = start(), l = log(), p = new Proposal(world()); await p.edit('a.txt', 'one\n2\n'); await p.edit('win.txt', 'one\n2\nthree\n'); await p.add('new/deep/n.md', 'hi ü\n'); await p.remove('gone.md'); await p.move('sub/old.py', 'sub/new.py');
assert.deepEqual(await write(Dir(o, l), p), { done: ['a.txt', 'new/deep/n.md', 'sub/new.py', 'win.txt', 'gone.md', 'sub/old.py'], left: [] });
assert.deepEqual(read(o), { 'a.txt': 'one\n2\n', 'win.txt': 'one\r\n2\r\nthree\r\n', 'sub/new.py': 'x = 1\n', '.git/config': 'k', 'new/deep/n.md': 'hi ü\n' }); assert(l.findIndex(x => x[0] === 'r') === 4, 'what goes comes last');

// one thing wrong: nothing at all is written
const refuses = async (make, word, change = () => { }, ignores, w = world()) => { const o = start(), l = log(), p = new Proposal(w); change(o, l); const was = read(o); await p.edit('a.txt', 'mine\n'); await make(p); await assert.rejects(write(Dir(o, l), p, ignores), word); assert.deepEqual(read(o), was); assert.equal(l.length, 0); };
await refuses(p => p.remove('gone.md'), /"gone\.md" is not the same any more/, o => { o['gone.md'] = enc.encode('bye \n'); });
await refuses(p => p.remove('win.txt'), /"win\.txt" is not the same any more/);                                      // a file is taken away only when it is the old one byte for byte
await refuses(p => p.edit('gone.md', 'x\n'), /no longer there/, o => { delete o['gone.md']; });
await refuses(p => p.add('extra', 'x\n'), /is there already/, o => { o.extra = enc.encode('mine'); });
await refuses(p => p.add('extra', 'x\n'), /is a folder/, o => { o.extra = {}; });
await refuses(p => p.add('extra/y', 'x\n'), /a file lies where/, o => { o.extra = enc.encode('mine'); });
await refuses(p => p.add('.env', 'x\n'), /git ignores/, undefined, async q => q === '.env');
await refuses(p => p.add('node_modules/x.js', 'x\n'), /not opened here/); await refuses(p => p.add('link/x.js', 'x\n'), /not opened here/);
await refuses(() => { }, /not allowed/, (o, l) => { l.allow = 'denied'; }); await refuses(() => { }, /not allowed/, (o, l) => { l.allow = 'prompt'; });
await assert.rejects(new Proposal(world()).add('.git/hooks/x', 'x'), /can't be the path/); await assert.rejects(new Proposal(world()).add('../x', 'x'), /can't be the path/);

// what lies changed in the folder already is the ground, not the work
o = start(); o['a.txt'] = enc.encode('one\ntwo\nmine\n'); l = log(); p = new Proposal(world()); await p.edit('a.txt', 'one\ntwo\nmine\n'); p.steps[0].here = true; await p.edit('a.txt', 'one\ntwo\nmine\nmore\n');
assert.deepEqual(await write(Dir(o, l), p), { done: ['a.txt'], left: [] }); assert.equal(read(o)['a.txt'], 'one\ntwo\nmine\nmore\n');

// the disk is full in the middle: it says what was done and what not, and nothing is taken away
o = start(); l = log(); l.full = 'win.txt'; p = new Proposal(world()); await p.edit('a.txt', 'A\n'); await p.edit('win.txt', 'W\n'); await p.remove('gone.md');
const r = await write(Dir(o, l), p); assert.deepEqual(r.done, ['a.txt']); assert.deepEqual(r.left.map(x => x[0]), ['win.txt', 'gone.md']); assert.equal(read(o)['win.txt'], 'one\r\ntwo\r\n'); assert('gone.md' in o);
console.log('ok');
