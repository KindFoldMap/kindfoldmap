// a repository in a repository in a repository, as "git clone --recurse-submodules" lays them: the innermost keeps its .git in the outermost
import assert from 'node:assert/strict'; import fs from 'fs'; import path from 'path'; import { fromGit } from '../map/git.js'; import { openSubs } from '../map/subs.js';
const dir = d => ({ entries: async () => new Map(fs.readdirSync(d, { withFileTypes: true }).map(e => [e.name, e.isDirectory() ? { dir: dir(path.join(d, e.name)) } : { file: async () => new File([fs.readFileSync(path.join(d, e.name))], e.name) }])) });
const at = process.argv[2], T = async way => { let f = await fromGit(dir(at), { name: 'mega' }); for (let i = 0; i < way; i++) f = await openSubs(f); return f; };
let f = await T(2); assert.deepEqual(f.subs.map(s => [s.path, !!s.open]), [['part', true], ['part/code', true]]); assert.equal(await f.text('part/code/hear.py'), 'hears\n');
fs.writeFileSync(path.join(at, 'part/code/.git'), 'gitdir: ../../../.git/modules/part/modules/code\n'); f = await T(2); assert.match(f.subs[1].why, /outside this folder/);       // one step too far up: nothing is read from outside what was opened
console.log('ok');
