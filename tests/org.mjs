// a whole organisation, against a GitHub that is made up here: which questions are asked, and what stands in the boxes
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fromOwner, openSub, openSubs, shutSub, owner, read } from '../map/read.js';
import { lately, opened, pin, pins } from '../map/lately.js';
for (const s of ['One', ' @One ', 'github.com/One', 'https://github.com/One/', 'https://github.com/orgs/One/repositories?type=all', 'https://github.com/One?tab=repositories']) assert.equal(owner(s), 'One', s);
for (const s of ['', null, 'one/thing', 'https://github.com/one/thing', 'github.com', 'https://github.com/settings', 'a b', 'live=xyz', 'at=github:a/b', 'javascript:x', '../x', 'https://gitlab.com/one', 'x'.repeat(61)]) assert.equal(owner(s), null, String(s));

const C = 'c'.repeat(40), J = (o, status = 200, headers = {}) => new Response(JSON.stringify(o), { status, headers }), forms = JSON.parse(readFileSync(new URL('../map/forms.json', import.meta.url)));
const F = { plan: { 'about.toml': 'name = "The plan"\npromise = "says it itself"\n[uses]\nsoft = "../words/soft"\nfar = "two/more"\nhere = "./own"', 'own/about.toml': 'gives = []', 'a.md': 'x' }, words: { 'README.md': '# w\n\nWords for all.\n', 'soft/about.toml': 'gives = []' }, old: { 'README.md': '# o\n\nWhat we did in the years before.\n' } };
const repos = [{ full_name: 'One/words', description: 'our words', archived: true, fork: true }, { full_name: 'One/plan', description: 'the plan of GitHub' }, { full_name: 'One/old', description: null, archived: true }, { full_name: 'One/Bare', description: null }, { full_name: 'One/..', description: 'no name' }];
let list = repos, asked = [], total = 0;
globalThis.fetch = async url => {
  asked.push(url); const api = 'https://api.github.com/'; let m;
  if (url === `${api}users/one/repos?per_page=100&sort=pushed`) return J(list); if (url === `${api}users/one`) return total ? J({ public_repos: total }) : J({}, 500); if (url === `${api}users/empty/repos?per_page=100&sort=pushed`) return J([]);
  if ((m = /repos\/One\/(\w+)\/commits\/HEAD$/.exec(url))) return F[m[1]] ? new Response(C) : J({}, 409);
  if ((m = /repos\/One\/(\w+)\/git\/trees\//.exec(url))) return J({ tree: Object.entries(F[m[1]]).map(([path, t]) => ({ path, type: 'blob', mode: '100644', size: t.length, sha: C })) });
  if ((m = /^https:\/\/raw\.githubusercontent\.com\/One\/(\w+)\/\w+\/(.+)$/.exec(url)) && F[m[1]]?.[m[2]]) return new Response(F[m[1]][m[2]]);
  return J({}, 404);
};
const at = (w, p) => w.nodes.find(n => n.path === p), says = (w, p) => at(w, p).says, uses = w => w.nodes.flatMap(n => n.links.filter(l => l.name === 'uses').map(l => [n.path, l.to.path]));

let f = await fromOwner('one'), w; assert.equal(asked.length, 1); assert.deepEqual([f.name, f.at, f.owner], ['One', 'github:One', 'One']); 
{ // few repositories open by themselves; those that were open the last time, and only those, when somebody opened or closed one; and one that was closed is gone from the map with all that lay in it
  const n = asked.length, names = f => f.subs.filter(s => s.open).map(s => s.path).sort(), all = await openSubs(f); assert.deepEqual(names(all), f.subs.filter(s => !all.subs.find(x => x.path === s.path).why).map(s => s.path).sort()); assert(names(all).length > 0); assert.equal(await openSubs(f, { only: [] }), f); const one = names(all)[0]; assert.deepEqual(names(await openSubs(f, { only: [one] })), [one]);
  const less = shutSub(all, one); assert.deepEqual(names(less), names(all).slice(1)); assert(!less.list.some(x => x.path.startsWith(one + '/'))); assert(all.list.some(x => x.path.startsWith(one + '/'))); assert.deepEqual(names(await openSubs(less)), names(less)); assert.deepEqual(names(await openSub(less, one)), names(all)); const many = { ...f, subs: Array.from({ length: 9 }, (_, i) => ({ path: 'r' + i, repo: 'One/r' + i })) }; assert.equal(await openSubs(many), many); asked.length = n; }

w = await read(f, { forms }); assert.equal(asked.length, 1); assert.deepEqual(w.wrong, []); assert.equal(w.root.says, '4 public repositories'); assert.deepEqual(w.root.kids.map(k => k.name), ['Bare', 'old', 'plan', 'words']); assert(w.root.kids.every(k => k.closed));
assert.deepEqual(['words', 'plan', 'old', 'Bare'].map(p => says(w, p)), ['An archived fork. our words', 'the plan of GitHub', 'Archived. Not opened yet.', 'Not opened yet.']);
// one is opened: two questions, its own words win over GitHub's, and its list of libraries leads to the box of the repository they come from
f = await openSub(f, 'plan'); assert.equal(asked.filter(u => u.includes('api.github.com')).length, 3); w = await read(f, { forms }); assert.equal(says(w, 'plan'), 'says it itself'); assert.equal(at(w, 'plan').name, 'The plan'); assert.deepEqual(uses(w), [['plan', 'words']]); assert(at(w, 'plan/a.md'));
f = await openSub(await openSub(f, 'words'), 'old'); w = await read(f, { forms }); assert.deepEqual(uses(w), [['plan', 'words/soft']]); assert.deepEqual(w.root.kids.map(k => k.path), ['Bare', 'old', 'plan', 'words']); assert.equal(says(w, 'words'), 'An archived fork. our words'); assert.equal(says(w, 'old'), 'Archived. What we did in the years before.'); assert.equal(await f.text('words/README.md'), F.words['README.md']);
f = await openSub(f, 'Bare'); w = await read(f, { forms }); assert.match(says(w, 'Bare'), /Could not be opened: One\/Bare is empty/); F.Bare = { 'x.md': 'now' }; f = await openSub(f, 'Bare'); assert(f.subs.find(s => s.path === 'Bare').open && !f.subs.find(s => s.path === 'Bare').why); await assert.rejects(f.text('nothing'));
// with the box one was at, the repository around it opens, and no other
asked = []; f = await fromOwner('one', { open: 'plan/a.md' }); assert.deepEqual(f.subs.filter(s => s.open).map(s => s.path), ['plan']); asked = []; await fromOwner('one', { open: 'gone/x' }); assert.equal(asked.length, 1);
// a repository that is called like a folder with words in it speaks for itself, and never for the whole organisation
{ const was = list; list = ['forms', '.kindfoldmap', 'about.toml', 'plan'].map(n => ({ full_name: 'One/' + n, description: null })); const real = globalThis.fetch, T = { forms: { 'part.toml': 'is = "kind"\nsays = "a trick"', 'about.toml': 'name = "The forms"\npromise = "mine"' }, '.kindfoldmap': { 'about.toml': 'name = "All of it is mine"\npromise = "p"', 'plan.toml': 'name = "Not the plan"\npromise = "no"', 'forms/part.toml': 'is = "kind"\nsays = "a trick"' } };
  globalThis.fetch = async url => { const m = /One\/(forms|\.kindfoldmap)\/(.*)$/.exec(url); if (!m) return real(url); const R = T[m[1]]; if (m[2] === 'commits/HEAD') return new Response(C); if (m[2].startsWith('git/trees/')) return J({ tree: Object.entries(R).map(([path, t]) => ({ path, type: 'blob', mode: '100644', size: t.length, sha: C })) }); const t = R[m[2].slice(41)]; return t ? new Response(t) : J({}, 404); };
  f = await fromOwner('one'); for (const p of ['forms', '.kindfoldmap', 'plan']) f = await openSub(f, p); w = await read(f, { forms }); assert.equal(w.root.name, 'One'); assert.equal(w.root.says, '4 public repositories'); assert(!w.root.concept); assert(!w.root.scope?.forms?.kinds.part); assert.equal(at(w, 'plan').name, 'The plan');
  assert.equal(at(w, 'forms').name, 'The forms'); assert.equal(at(w, '.kindfoldmap').name, 'All of it is mine'); globalThis.fetch = real; list = was; }
// more than a hundred: said with the number, for one question more
list = Array.from({ length: 100 }, (_, i) => ({ full_name: 'One/r' + i, description: 'x' })); total = 345; asked = []; f = await fromOwner('one'); assert.equal(asked.length, 2); w = await read(f, { forms }); assert.match(w.root.says, /^345 public repositories; here are the 100 /); assert.equal(w.root.kids.length, 100);
total = 100; assert.equal((await fromOwner('one')).says, '100 public repositories'); total = 0; assert.match((await fromOwner('one')).says, /there may be more/);
await assert.rejects(fromOwner('nobody'), /knows no account "nobody"/); await assert.rejects(fromOwner('empty'), /no public repository/);
globalThis.fetch = async () => J({}, 403, { 'x-ratelimit-remaining': '0' }); await assert.rejects(fromOwner('one'), /60 questions/);
// pinned and opened lately like any other
{ const M = new Map(), S = { getItem: k => M.get(k) ?? null, setItem: (k, v) => M.set(k, v) }; opened({ key: 'github:One', name: 'One', box: 'plan' }, S); assert.equal(lately(S)[0].key, 'github:One'); pin({ key: 'github:One', name: 'All of ours' }, S); assert.equal(pins(S).at(-1).name, 'All of ours'); }
console.log('ok');
