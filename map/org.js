// A whole organisation, or a person's account, by its name alone: every public repository is a box with its name and its description, and opens inside that box as a git submodule does (subs.js).
//   Files = {name, at: 'github:OWNER', owner, says, list: [], subs: [{path, repo: 'owner/name', says, marks: ['archived', 'fork'], open?, why?}], sub(path)}
// The list is one question to GitHub, a second one only when there may be more than it gives. Nothing in a repository is read before somebody opens it.
import { asker, fromGitHub } from './files.js';
import { openSub } from './subs.js';
const MOST = 100, QUIET = () => { }, calls = 'https://api.github.com/users/';
const NOBODY = new Set(['orgs', 'users', 'settings', 'search', 'topics', 'explore', 'features', 'marketplace', 'login', 'about']);     // pages of github.com, not accounts

/** the name of an account out of what somebody wrote: KindFoldMap, @KindFoldMap or its address on github.com; null when it is something else, as owner/repository */
export function owner(s) {
  const t = String(s ?? '').trim(), m = /^(?:(?:https?:\/\/)?(?:www\.)?github\.com\/(?:orgs\/([\w-]+)(?:\/repositories)?|([\w-]+))|@?([\w-]+))\/?(?:[?#].*)?$/i.exec(t), n = m && (m[1] || m[2] || m[3]);
  return n && n.length <= 60 && !(m[2] && NOBODY.has(n.toLowerCase())) ? n : null;
}

/** open: a box one was at; the repository it lies in is opened at once, and no other */
export async function fromOwner(name, { say = QUIET, open = '' } = {}) {
  const ask = asker(name); say(`asking GitHub for the repositories of ${name} …`);
  const get = async url => { try { return await (await ask(url)).json(); } catch (x) { if (x.private) throw new Error(`GitHub knows no account "${name}"`); throw x; } };
  const L = (await get(`${calls}${encodeURIComponent(name)}/repos?per_page=${MOST}&sort=pushed`)).filter(r => r && /^[\w-]+\/(?!\.{1,2}$)[\w.-]+$/.test(r.full_name));
  if (!L.length) throw new Error(`${name} has no public repository`);
  const who = L[0].full_name.split('/')[0], all = L.length < MOST ? L.length : await get(`${calls}${encodeURIComponent(name)}`).then(u => Number(u.public_repos) || 0, () => 0), more = all > L.length;
  const says = more ? `${all} public repositories; here are the ${L.length} that were worked on last` : L.length === MOST && !all ? `the ${MOST} public repositories that were worked on last; there may be more` : L.length === 1 ? 'one public repository' : `${L.length} public repositories`;
  const subs = L.map(r => ({ path: r.full_name.split('/')[1], repo: r.full_name, says: typeof r.description === 'string' ? r.description.trim() : '', marks: [r.archived && 'archived', r.fork && 'fork'].filter(Boolean) })).sort((a, b) => a.path.toLowerCase() < b.path.toLowerCase() ? -1 : 1);
  const none = async () => { throw new Error('is not there'); }, files = { name: who, at: `github:${who}`, owner: who, says, start: '', list: [], left: [], wrong: [], cut: false, text: none, bytes: none, subs, sub: p => { const s = subs.find(s => s.path === p); return s ? fromGitHub(s.repo, { say }) : none(); } };
  const at = open.split('/')[0]; return subs.some(s => s.path === at) ? openSub(files, at) : files;
}

/** what stands in front of the sentence of a repository that is archived or a fork */
export const marked = s => { const M = s.marks || []; return !M.length ? '' : M.length > 1 ? 'An archived fork. ' : M[0] === 'fork' ? 'A fork. ' : 'Archived. '; };
