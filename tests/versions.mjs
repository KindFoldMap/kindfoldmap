// Branches, commits and repositories inside a repository: on a GitHub that is made up here, and in a folder that test_live.py makes with git itself
import assert from 'node:assert/strict'; import { openAsBlob, readFileSync } from 'node:fs'; import { readdir, stat } from 'node:fs/promises'; import { join as way } from 'node:path';
import { fromGitHub } from '../map/files.js'; import { fromGit } from '../map/git.js'; import { read, versions, openSub, openSubs } from '../map/read.js'; import { modules, repoOf } from '../map/subs.js'; import { Proposal } from '../map/propose.js';
const forms = JSON.parse(readFileSync(new URL('../map/forms.json', import.meta.url), 'utf8')), folder = process.argv[2];

if (!folder) {
  assert.deepEqual([...modules('[submodule "x"]\n\tpath = lib/x\n\turl = https://github.com/a/b.git\n[other]\npath = no\n[submodule "y"] # y\n  URL = "../c"\n  path = y/\n[submodule "half"]\npath = half\n')], [['lib/x', 'https://github.com/a/b.git'], ['y', '../c']]);
  for (const [url, to] of [['https://github.com/a/b.git', 'a/b'], ['https://github.com/a/b/', 'a/b'], ['git@github.com:a/b.git', 'a/b'], ['ssh://git@github.com/a/b', 'a/b'], ['../b', 'me/b'], ['../../a/b.git', 'a/b'], ['https://gitlab.com/a/b', null], ['https://github.com.evil.invalid/a/b', null], ['https://evil.invalid/github.com/a/b', null], ['../../../a/b', null], ['/srv/b', null], ['https://github.com/a/..', null], ['https://github.com/a/b/c', null], ['file:///a/b', null]]) assert.equal(repoOf(url, 'me/it'), to, url);

  const C = 'c'.repeat(40), D = 'd'.repeat(40), E = 'e'.repeat(40), A = 'a'.repeat(40), api = 'https://api.github.com/repos/', J = x => new Response(JSON.stringify(x)), blob = path => ({ path, type: 'blob', mode: '100644', size: 9, sha: A }), sub = (path, sha) => ({ path, type: 'commit', mode: '160000', sha });
  const T = { 'me/it': { [C]: { '.gitmodules': '[submodule "in"]\npath = parts/in\nurl = ../in\n[submodule "far"]\npath = far\nurl = https://gitlab.com/x/y\n[submodule "lost"]\npath = lost\nurl = https://github.com/x/lost\n', 'about.toml': 'is = "thing"\npromise = "outside"\n', 'parts/about.toml': 'is = "thing"\n', 'forms/box.toml': 'is = "kind"\nsays = "x"\n' } }, 'me/in': { [D]: { 'about.toml': 'is = "box"\npromise = "inside"\n', 'forms/box.toml': 'is = "kind"\nsays = "x"\ndraw = { colour = "#123456" }\n' } } };
  const S = { [C]: [sub('parts/in', D), sub('far', E), sub('lost', E)], [D]: [] }; let asked = [];
  globalThis.fetch = async (u, o) => {
    asked.push([u, o]); let m;
    if (m = /^https:\/\/raw\.githubusercontent\.com\/([^/]+\/[^/]+)\/(\w+)\/(.+)$/.exec(u)) { const t = T[m[1]]?.[m[2]]?.[m[3]]; return t === undefined ? new Response('', { status: 404 }) : new Response(t); }
    const [p, q] = u.replace(api, '').split('?'); if (m = /^([^/]+\/[^/]+)\/git\/trees\/(\w+)$/.exec(p)) { const t = T[m[1]]?.[m[2]]; return t ? J({ tree: [...Object.keys(t).map(blob), ...S[m[2]]] }) : new Response('', { status: 404 }); }
    if (p === 'me/it/commits/HEAD') return new Response(C); if (p === 'me/it') return J({ default_branch: 'main' });
    if (p === 'me/it/branches') return J([{ name: 'a/try', commit: { sha: D } }, { name: 'main', commit: { sha: C } }]); if (p === 'me/it/tags') return J([{ name: 'v1', commit: { sha: E } }]);
    if (p === 'me/it/commits') { assert.match(q, /sha=(a%2Ftry|c{40})$/); return J([{ sha: E, commit: { message: 'one\n\nmore', committer: { date: '2026-12-31T10:00:00Z' }, author: { name: 'x' } } }]); }
    return new Response('', { status: 404 });
  };
  let f = await fromGitHub('me/it'); assert.deepEqual(f.wrong, []); assert.deepEqual(f.subs.map(s => s.path), ['parts/in', 'far', 'lost']);
  const v = await versions(f); assert.deepEqual([v.first, v.now, v.branches.map(b => b.name), v.tags, v.more], ['main', { id: C, name: 'main' }, ['main', 'a/try'], [{ name: 'v1', id: E }], false]); assert.equal((await v.commits('a/try'))[0].says, 'one'); assert.equal((await v.commits())[0].when.getUTCHours(), 10);
  asked = []; await fromGitHub('me/it', { branch: C }); assert.equal(asked.length, 1);                                       // a whole commit costs one question
  let w = await read(f, { forms }); const at = p => w.nodes.find(n => n.path === p); assert(at('far').closed && at('parts/in').sub); assert.match(at('parts/in').says, /not opened yet/);
  f = await openSubs(f); w = await read(f, { forms }); assert.equal(at('parts/in').says, 'inside'); assert.equal(at('parts/in').colour, '#123456'); assert.equal(at('parts/in').up, at('parts')); assert.notEqual(at('parts/in').scope, at('parts').scope); assert.equal(at('').says, 'outside');          // its own words, not ours
  assert.match(at('far').says, /does not lead to GitHub/); assert.match(at('lost').says, /not there, or it is private/); assert.equal(f.at, 'github:me/it@' + C); assert.equal(await f.text('parts/in/about.toml'), T['me/in'][D]['about.toml']); assert.equal(await openSubs(f), f);
  const p = new Proposal(w); await assert.rejects(p.edit('parts/in/about.toml', 'x'), /belongs to another repository/); await p.edit('about.toml', 'is = "thing"\n'); assert.doesNotMatch(await p.patch(), /parts/);
  T['me/it'][C]['.gitmodules'] = ''; f = await openSub(await fromGitHub('me/it'), 'far'); assert.match(f.subs[1].why, /does not say where/);
  asked = []; f = await openSubs(await fromGitHub('me/it', { token: 'made_up' })).catch(() => null); for (const [u, o] of asked) assert(u.startsWith('https://api.github.com/') && o.redirect === 'error');                 // with a token nothing is asked anywhere else
  console.log('ok');
} else {
  const Dir = at => ({ async entries() { const o = new Map(); for (const x of await readdir(at, { withFileTypes: true })) { const p = way(at, x.name); if (x.isDirectory()) o.set(x.name, { dir: Dir(p) }); else if (x.isFile()) o.set(x.name, { async file() { const s = await stat(p); return Object.assign(await openAsBlob(p), { lastModified: Math.floor(s.mtimeMs) }); } }); } return o; } });
  let f = await fromGit(Dir(folder), { name: 'x' }); const v = await versions(f), out = { now: v.now, branches: v.branches, tags: v.tags, commits: (await v.commits()).map(c => [c.id, c.says, c.when.getTime() / 1000, c.who]), changed: f.changed.map(c => c.path), wrong: f.wrong, subs: f.subs, old: {}, inside: {} };
  for (const b of [...v.branches, ...v.tags]) { const o = await f.version(b.id), T = out.old[b.name] = { commit: o.commit, changed: o.changed, files: {} }; assert(!o.watch); for (const x of o.list) { T.files[x.path] = await o.text(x.path); assert.equal(x.size, new Blob([T.files[x.path]]).size); } }
  f = await openSubs(f); out.why = f.subs.map(s => [s.path, s.why || '']); for (const s of f.subs) for (const x of s.open?.list || []) out.inside[`${s.path}/${x.path}`] = await f.text(`${s.path}/${x.path}`);
  console.log(JSON.stringify(out));
}
