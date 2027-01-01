// fromGitHub against a GitHub that is made up here: nothing is asked for real, and the token is no token
import assert from 'node:assert/strict';
import { fromGitHub, token_form } from '../map/files.js';
import { closed_why } from '../map/subs.js';
const C = 'c'.repeat(40), A = 'a'.repeat(40), B = 'b'.repeat(40), TOKEN = 'made_up_1234', api = 'https://api.github.com/repos/one/thing', R = (b, status = 200, headers = {}) => new Response(b, { status, headers });
let asked = [], now = 0, most = 0;
const hub = own => { asked = []; now = most = 0; globalThis.fetch = async (url, o = {}) => { asked.push([url, o]); most = Math.max(most, ++now); await new Promise(f => setTimeout(f, 2)); now--; const x = own(url, o); if (x instanceof Error) throw x; return x; }; };
const tree = n => JSON.stringify({ tree: [{ path: 'a b.md', type: 'blob', mode: '100644', size: 3, sha: A }, { path: 'raw', type: 'blob', mode: '100644', size: 1, sha: B }, ...Array.from({ length: n }, (_, i) => ({ path: 'n' + i, type: 'blob', mode: '100644', size: 3, sha: A }))] });
const good = url => url === `${api}/commits/HEAD` ? R(C) : url === `${api}/git/trees/${C}?recursive=1` ? R(tree(40)) : url === `${api}/git/blobs/${A}` ? R('hé\n') : url === `${api}/git/blobs/${B}` ? R(new Uint8Array([255])) : url.startsWith('https://raw.githubusercontent.com/') ? R('hé\n') : R('', 404);
const fails = async (own, opts) => { hub(own); let e; await fromGitHub('one/thing', opts).catch(x => { e = x; }); assert(e, 'it should have failed'); assert(!e.message.includes(TOKEN) && !JSON.stringify(e).includes(TOKEN)); return e; };

hub(good); let f = await fromGitHub('one/thing', { token: ` ${TOKEN}\n` });
assert.equal(f.at, `github:one/thing@${C}`); assert.equal(await f.text('a b.md'), 'hé\n'); await assert.rejects(f.text('raw'), /not UTF-8/); await assert.rejects(f.text('else'), /is not there/); await Promise.all(f.list.filter(x => x.path[0] === 'n').map(x => f.text(x.path)));
assert(most <= 12, `${most} at once`); assert.equal(asked.length, 44); assert(!JSON.stringify(f).includes(TOKEN));
for (const [url, o] of asked) { assert(url.startsWith('https://api.github.com/') && !url.includes(TOKEN), url); assert.equal(o.headers.Authorization, 'Bearer ' + TOKEN); assert.deepEqual([o.redirect, o.cache, o.credentials], ['error', 'no-store', 'omit']); }

hub(good); f = await fromGitHub('one/thing'); await f.text('a b.md'); assert.match(asked.at(-1)[0], /^https:\/\/raw\./); { const n = asked.length; assert.equal(await f.text('a b.md'), 'hé\n'); assert.equal(asked.length, n); } for (const [, o] of asked) assert(!o.headers?.Authorization);          // without one all is as before

for (const [status, opts, word] of [[404, {}, /or it is private/], [401, { token: TOKEN }, /mistyped, expired/], [403, { token: TOKEN }, /Contents: Read-only/], [404, { token: TOKEN }, /does not reach/]]) { const e = await fails(() => R('', status), opts); assert.match(e.message, word); assert.equal(e.private, true); assert.equal(asked.length, 1); }
for (const token of ['two words', 'a\nb', 'ü']) { assert.equal((await fails(good, { token })).private, true); assert.equal(asked.length, 0); }
let e = await fails(() => R('', 422), { token: TOKEN, branch: 'none' }); assert.match(e.message, /has no none/); assert(!e.private);
for (const status of [403, 429]) { e = await fails(() => R('', status, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1' }), { token: TOKEN }); assert.match(e.message, /no more questions with this token/); assert(!e.private); assert.equal(asked.length, 1); }          // jsDelivr never hears of it
e = await fails(() => new TypeError('redirect'), { token: TOKEN }); assert.match(e.message, /another name now/);
e = await fails(url => url.includes('jsdelivr') ? R('', 404) : R('', 403, { 'x-ratelimit-remaining': '0' }), {}); assert.match(e.message, /60 questions/); assert(asked.length > 1);
e = await fails(() => R('{"message":"You have exceeded a secondary rate limit"}', 403), { token: TOKEN }); assert.match(e.message, /in a minute/); assert(!e.private);
let bad = 2; hub((url, o) => url.includes('/blobs/') && bad-- > 0 ? R('', 502) : good(url, o)); f = await fromGitHub('one/thing', { token: TOKEN }); assert.equal(await f.text('a b.md'), 'hé\n'); assert.equal(asked.length, 5);          // a short failure is asked again
bad = 9; await assert.rejects(f.text('raw'), /answered 502/); assert.equal(asked.length, 8);
// tags cost a question: none is asked unless a link says which version it was built for and nothing else answers, and then one
{
  const { read } = await import('../map/read.js'), fs = await import('fs'), forms = JSON.parse(fs.readFileSync('map/forms.json', 'utf8')), form = 'is = "link"\nsays = "asks"\n', OLD = 'd'.repeat(40);
  const map = async (rule, built, tags) => { const T = { 'about.toml': 'is = "thing"\npromise = "p"\n', 'forms/asks.toml': form, 'rule.toml': 'is = "thing"\npromise = "p"\n' + rule, 'code.toml': `is = "thing"\npromise = "p"\nasks = { to = "rule"${built} }\n`, 'more.toml': `is = "thing"\npromise = "p"\nasks = { to = "rule"${built} }\n` };
    hub(url => url === `${api}/commits/HEAD` ? R(C) : url.includes('/git/trees/') ? R(JSON.stringify({ tree: Object.keys(T).map(path => ({ path, type: 'blob', mode: '100644', size: T[path].length, sha: A })) })) : url.includes('/tags') ? tags() : url.startsWith('https://raw.githubusercontent.com/') ? R(T[url.split(C + '/')[1]]) : R('', 404));
    const w = await read(await fromGitHub('one/thing'), { forms }); return [w.nodes.find(n => n.path === 'code.toml').links.find(l => l.name === 'asks').says, asked.filter(([u]) => u.includes('/tags')).length]; };
  const two = () => R(JSON.stringify([{ name: 'v1.4', commit: { sha: C } }, { name: 'v1.2', commit: { sha: OLD } }])), never = () => { throw new Error('the tags were asked for'); };
  assert.deepEqual(await map('', '', never), ['', 0]); assert.deepEqual(await map('version = "1.4"\n', ', built_for = "1.2"', never), ['built for 1.2, now 1.4', 0]); assert.deepEqual(await map('', `, built_for = "${C.slice(0, 7)}"`, never), ['built for ccccccc', 0]);
  assert.deepEqual(await map('', ', built_for = "1.2"', two), ['built for 1.2, now v1.4 (in thing)', 1]); assert.deepEqual(await map('', ', built_for = "1.4"', two), ['built for 1.4', 1]);
  for (const t of [() => R('', 403, { 'x-ratelimit-remaining': '0' }), () => R(JSON.stringify(Array.from({ length: 100 }, (_, i) => ({ name: 'v' + i, commit: { sha: OLD } }))))]) assert.match((await map('', ', built_for = "1.2"', t))[0], /^built for 1.2; what it is now is not known: /);
}

// GitHub's form, filled in for the owner of the repository; without one GitHub takes the account of whoever is logged in. The token may read and nothing else, and its name fits
for (const [owner, has] of [['some-org', 'some-org'], ['o'.repeat(39), 'o'.repeat(39)], [undefined, null]]) { const u = new URL(token_form(owner)), q = u.searchParams; assert.equal(u.origin + u.pathname, 'https://github.com/settings/personal-access-tokens/new'); assert.equal(q.get('target_name'), has); assert(q.get('name').length <= 40); assert.deepEqual([...q].filter(([k]) => !['name', 'description', 'target_name'].includes(k)), [['contents', 'read']]); }
// a token that doesn't reach it: the likeliest first, with the names as they stand on GitHub's form
e = await fails(() => R('', 404), { token: TOKEN }); { const at = ['Most likely thing is not chosen under "Repository access"', 'has not approved the token yet', 'without the link here, its "Resource owner" may not be one', 'the name is wrong'].map(s => e.message.indexOf(s)); assert(at.every((x, i) => x > (i ? at[i - 1] : 0)), e.message); }
// one inside that the token doesn't reach: the outer one opened with it, so the reason is another one than outside, and it depends on whose it is
for (const [url, says, not] of [['../part', /^This token does not reach one\/part\. Most likely part is not chosen under "Repository access"/, /Resource owner|another owner/], ['https://github.com/Two/part', /^This token does not reach Two\/part\. It belongs to another owner than one\/thing, and one token reaches the private repositories of one owner only/, /Resource owner|Repository access/]]) {
  hub(u => u.startsWith(api) ? u.includes('/commits/') ? R(C) : u.includes('/trees/') ? R(JSON.stringify({ tree: [{ path: '.gitmodules', type: 'blob', mode: '100644', sha: A, size: 9 }, { path: 'in', type: 'commit', mode: '160000', sha: B }] })) : R(`[submodule "in"]\n\tpath = in\n\turl = ${url}\n`) : R('', 404));
  const x = await (await fromGitHub('one/thing', { token: TOKEN })).sub('in').then(() => null, x => x); assert.match(x.message, says); assert.doesNotMatch(x.message, not); assert(!x.message.includes(TOKEN));
}
for (const [why, says] of [['is another repository', 'it is another repository'], ['This token does not reach a/b', 'This token does not reach a/b'], ['its address does not lead to GitHub', 'its address does not lead to GitHub'], ['could not be fetched', 'it could not be fetched']]) assert.equal(closed_why(why), says);
console.log('ok');
