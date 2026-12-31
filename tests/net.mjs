import assert from 'node:assert/strict'; import { got, publicFile } from '../map/net.js';
const never = o => new Promise((_, no) => o.signal.addEventListener('abort', () => no(Object.assign(new Error('given up'), { name: 'AbortError' })))), C = 'a'.repeat(40); let asked = [];
const net = f => { asked = []; globalThis.fetch = (u, o) => { asked.push(u); return f(u, o); }; };
const drip = (o, gap, n) => new Response(new ReadableStream({ async start(c) { for (let i = 0; i < n; i++) { await new Promise(f => setTimeout(f, gap)); if (o.signal.aborted) return; c.enqueue(new Uint8Array([65 + i])); } c.close(); } }));
net((u, o) => drip(o, 60, 6)); assert.equal(await (await got('x', {}, 250)).text(), 'ABCDEF');                      // slow, but it moves: longer in all than the silence allowed
net((u, o) => never(o)); await assert.rejects(got('x', {}, 40));                                                 // no answer at all
net((u, o) => new Response(new ReadableStream({ start(c) { c.enqueue(new Uint8Array([65])); o.signal.addEventListener('abort', () => c.error(new Error('given up'))); } }))); await assert.rejects(got('x', {}, 40));      // it begins and falls silent
net(() => new Response('no', { status: 404 })); assert.equal((await publicFile('a/b', C, 'x y.toml', 40)).status, 404); assert.equal(asked.length, 1); assert(asked[0].endsWith('/x%20y.toml'));                            // a no is a no
net((u, o) => u.includes('raw.') ? never(o) : new Response('from the copy')); assert.equal(await (await publicFile('a/b', C, 'x', 40)).text(), 'from the copy'); assert.equal(asked.length, 2);
assert.equal(await (await publicFile('a/b', C, 'y', 40)).text(), 'from the copy'); assert.equal(asked.length, 3); assert(asked[2].includes('jsdelivr'));            // the next one doesn't wait for the silent one again
net((u, o) => never(o)); assert.equal(await publicFile('a/b', 'HEAD', 'x', 20), null); assert(asked.every(u => u.includes('raw.')) && asked.length === 2);            // a branch is never taken from a copy that could be old
console.log('ok');
