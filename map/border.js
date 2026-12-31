// Across the border of a repository: a link may name a box in another one, "owner/repository//name", or "../repository//name" for the one beside this one. The same rules as in kindfold/border.py.
// Which repository a submodule is, its address in .gitmodules says; which commit is meant, the outer repository says. So the name in a link carries no version; what this side was built for stands beside it, as built_for (built.js).
import { repoOf } from './subs.js';
import { moved } from './uses.js';
const dots = s => /^\.+$/.test(s), owner = r => (r || './').split('/')[0];

/** {repo, name} of a link that leaves the repository own (owner/name, '' when nobody knows it), or null when it names something in here. An owner nobody knows is written . */
export function outside(written, own) {
  const i = written.indexOf('//'), at = written.slice(0, Math.max(0, i)), m = /^(\.\.|[\w-]+)\/([\w.-]+)$/.exec(at); if (!m || dots(m[2])) return null;
  return { repo: m[1] === '..' ? `${owner(own)}/${m[2]}` : moved(at), name: written.slice(i + 2) };
}
/** which repository an address in .gitmodules means: on GitHub, beside the outer one, or a folder of this computer, which counts with its last two parts. null: somewhere else */
export function repoAt(url, outer) {
  const r = repoOf(url, outer && !outer.startsWith('.') ? outer : ''); if (r) return moved(r);
  let m = /^\.\.\/([\w.-]+?)(?:\.git)?\/?$/.exec(url); if (m) return dots(m[1]) ? null : `${owner(outer)}/${m[1]}`;
  m = /^(?:file:\/\/)?\/(?:.*\/)?([\w-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(url); return m && !dots(m[2]) ? `${m[1]}/${m[2]}` : null;
}
/** the same repository? Where one owner is not known, the name decides */
export const same = (a, b) => { if (!a || !b) return false; const [p, q] = a.toLowerCase().split('/'), [r, s] = b.toLowerCase().split('/'); return q === s && (p === r || p === '.' || r === '.'); };
