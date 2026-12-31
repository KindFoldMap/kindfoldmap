// The list of folders beside the map, and the address on GitHub that shows a box. The page is only pretended: a few objects in the place of the browser's
import assert from 'node:assert/strict';
class Node_ { constructor(tag) { this.tag = tag; this.kids = []; this.at = {}; this.on = {}; this.className = ''; this.textContent = ''; } append(...L) { this.kids.push(...L); } replaceChildren(...L) { this.kids = L; } setAttribute(k, v) { this.at[k] = String(v); } addEventListener(k, f) { this.on[k] = f; } contains() { return false; } scrollIntoView() { } focus() { } get said() { return this.textContent + this.kids.map(k => k.said ?? String(k)).join(''); } }
globalThis.document = { createElementNS: (_, t) => new Node_(t), activeElement: null };
const { beside, page_of, tree } = await import('../map/tree.js'), el = (tag, o = {}, ...L) => { const { on, style, ...r } = o, e = Object.assign(new Node_(tag), r); if (on) e.on.click = on; e.append(...L.filter(Boolean)); return e; };
const box = (path, up, more = {}) => { const n = { path, name: path.split('/').pop() || 'all', kids: [], links: [], ink: '#123456', kind: 'folder', dir: path, ...more, up }; up?.kids.push(n); return n; };
const D = 'd'.repeat(40), C = 'c'.repeat(40), root = box('', null), a = box('a', root), deep = box('a/deep', a), f = box('a/f.md', a, { dir: undefined, file: 'a/f.md', kind: 'file' }), fn = box('a/f.md#x', f, { dir: undefined, kind: 'function' }), inn = box('in', root, { sub: { path: 'in', id: D, open: { at: 'github:me/in@' + D } } }), inner = box('in/é b.py', inn, { dir: undefined, file: 'in/é b.py', kind: 'file' }), shut = box('shut', root, { sub: { path: 'shut', id: 'e'.repeat(40), repo: 'me/shut' } });
box('ghost', root, { ghost: true }); const world = { root, nodes: [root, a, deep, f, inn, inner, shut], files: { at: 'github:me/it@' + C }, reader: {} };

const gone = [], T = tree({ el, colour: c => c, pick: n => gone.push(n.path), changed: n => n === a ? 'note' : n === f ? 'remove' : null, door: n => n.sub ? el('button', { textContent: n.sub.open ? 'Close' : 'Open' }) : null }), rows = () => T.node.kids.map(r => r.said); T.show(world);
assert.deepEqual(rows(), ['all', 'aremark', 'inClose', 'shutOpen']);                       // one level, what was done to a box as a word, and a repository with its door; nothing that is only proposed
T.node.kids[1].kids[0].on.click({ stopPropagation() { } }); assert.deepEqual(rows(), ['all', 'aremark', 'deep', 'f.mdgoes', 'inClose', 'shutOpen']); assert.deepEqual(gone, []);      // opening a level goes nowhere
T.node.kids[2].on.click(); assert.deepEqual(gone, ['a/deep']);
T.here(inner); assert(rows().includes('é b.py')); assert.equal(T.node.kids.find(r => r.at['aria-selected'] === 'true').said, 'é b.py');                                                        // the box one stands at is in sight, and it alone is marked
const key = k => { let stopped = 0; T.node.on.keydown({ key: k, preventDefault() { stopped++; }, stopPropagation() { } }); return stopped; }; gone.length = 0; key('ArrowLeft'); assert.deepEqual(gone, ['in']); key('ArrowUp'); assert.equal(gone[1], 'in'); assert.equal(key('x'), 0);
T.show({ ...world, nodes: [root, a], root }); assert.equal(T.node.kids.filter(r => r.at['aria-selected'] === 'true').length, 0);                                                                // the box is gone in the new state: nothing is marked
assert.deepEqual(beside(a).map(n => n.name), ['a', 'in', 'shut']); assert.deepEqual(beside(root), [root]);

const hub = (n, files = world.files) => page_of(n, { ...world, files }), H = 'https://github.com/';
assert.equal(hub(root), `${H}me/it/tree/${C}`); assert.equal(hub(a), `${H}me/it/tree/${C}/a`); assert.equal(hub(f), `${H}me/it/blob/${C}/a/f.md`); assert.equal(hub(fn), hub(f));                 // a function has no page: that of its file
assert.equal(hub(inn), `${H}me/in/tree/${D}`); assert.equal(hub(inner), `${H}me/in/blob/${D}/%C3%A9%20b.py`); assert.match(hub(shut), /^https:\/\/github\.com\/me\/shut\/tree\/e{40}$/);
assert.equal(hub(a, { at: 'github:me/it/tree/a%2Ftry' }), `${H}me/it/tree/a/try/a`); assert.equal(hub(a, { at: 'folder:it' }), null); assert.equal(hub(root, { at: 'github:me', owner: 'me' }), H + 'me');
console.log('ok');
