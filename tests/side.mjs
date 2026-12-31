import assert from 'node:assert/strict'; import { side } from '../map/side.js';
const F = { kinds: { task: { says: 'to do', why: 'so nothing is forgotten', side: ['who', 'needs', 'open', 'nobody_knows_this'], fields: { who: { label: 'who does it' }, secret: { show: 'hidden' } } }, plain: { says: 'a thing' } }, links: { needs: { back: 'comes before' }, sees: {} }, views: {} };
const node = (name, kind, data) => ({ name, kind, data, links: [], kids: [], scope: { forms: F }, concept: true, up: null }), a = node('a', 'task', { is: 'task', name: 'a', who: 'Ana', note: 'soon', secret: 'x', nothing: '' }), b = node('b', 'plain', { size: 3 });
a.links.push({ name: 'needs', to: b, says: 'first', colour: '#111111' }, { name: 'sees', to: b, says: '' }); const world = { nodes: [a, b], root: { ...a, kids: [b] }, forms: F }, short = n => side(n, world).map(r => (r.rest ? '~' : '') + r.part + ':' + (r.title || ''));
assert.deepEqual(short(a), ['field:who does it', 'link:needs', '~libraries:', '~lay:', '~link:sees', '~field:note', '~inside:', '~texts:', '~kind:task']);          // its own list first, the rest below it, the hidden field nowhere
assert.deepEqual(short(b), ['libraries:', 'lay:', 'link:comes before', 'link:sees ←', 'field:size', 'inside:', 'texts:', 'kind:plain']);                                // a kind without a list; a link is told from its other end
assert.equal(side(a, world).at(-1).why, 'so nothing is forgotten'); assert.deepEqual(side(a, world)[1].links, [[b, 'first']]);
assert(side({ ...b, kind: 'file', scope: undefined }, { ...world, forms: null }).length);                                                                                // a plain file, no form at all
let looked = 0; const long = { kinds: { task: { side: Array(39000).fill('open') } }, links: {}, views: { get open() { looked++; return { asks: 'is it open?', find: 'task' }; } } };       // a stranger's list that says the same word over and over
side({ ...a, links: [], scope: { forms: long } }, { ...world, forms: long, root: { ...world.root, kids: [] } }); assert(looked > 0 && looked < 20, `${looked} times`);
console.log('ok');
