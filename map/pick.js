// The list of what changed, for somebody who picks from it: in folders, with a tick for each, and what git is to be told for those that lie in the folder already.

import { beside } from './home.js';

/** [[folder, [change]]], folders and files in order; '' is the first folder */
export function folders(changes) {
  const M = new Map(); for (const c of changes) { const d = c.path.includes('/') ? c.path.slice(0, c.path.lastIndexOf('/')) : ''; if (M.has(d)) M.get(d).push(c); else M.set(d, [c]); }
  return [...M].sort((a, b) => a[0] < b[0] ? -1 : 1);
}

/** does a step reach this change? A step on a folder reaches all that lies in it, and a file that goes takes its hidden words along (step() in propose.js) */
export const reaches = (s, c) => reaching(s)(c);
/** the same for many changes: c => true or false */
export function reaching(s) {
  const P = [s.path, s.to].filter(Boolean).map(p => [p, p + '/', !s.bare && ['move', 'remove'].includes(s.do) ? beside(p) : null]);
  return c => P.some(([p, d, w]) => [c.path, c.from].some(q => q && (q === p || q.startsWith(d) || q === w)));
}
/** under which path a change is ticked: hidden words that went along with their file share its tick. own(c): was it made on the map? */
export function together(changes, own) {
  const M = new Map(); for (const c of changes) if (own(c) && ['move', 'remove'].includes(c.do)) for (const p of [c.path, c.from]) if (p && beside(p)) M.set(beside(p), c.path);
  return c => own(c) && (M.get(c.path) ?? M.get(c.from)) || c.path;
}

const PLAIN = /^[\p{L}\p{N}\p{M} _.\/@+=,()[\]-]+$/u, MANY = 40;

/** {lines, odd}: what to type, in the top folder of the repository, for a commit of just these files. What was staged before would go along, so that is emptied first; [id] in a name is no wildcard here.
    odd: paths with signs that a shell would take for a command; they come from the folder, and nobody should run them unseen */
export function commands(changes) {
  const all = [...new Set(changes.filter(c => c.do !== 'note' || c.how).flatMap(c => c.from ? [c.from, c.path] : [c.path]))], good = all.filter(p => PLAIN.test(p)), lines = [];
  for (let i = 0; i < good.length; i += MANY) lines.push(`git --literal-pathspecs add -- ${good.slice(i, i + MANY).map(p => `"${p}"`).join(' ')}`);
  if (lines.length) lines.unshift('git reset -q -- .'); if (lines.length) lines.push('git commit -m "say here what changes"'); return { lines, odd: all.filter(p => !PLAIN.test(p)) };
}
