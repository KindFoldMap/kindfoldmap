// The net: where thousands of lines of one sort would cover the map, one line between two folders stands for all that run from one into the other. It says how many files those are, never how many lines.
import { beside, language } from './code.js';
const TEST = /(^|\/)(tests?|__tests__|specs?)(\/|$)|(^|\/)test_[^/]*$|[._-](test|tests|spec)\.\w+$/i;
/** is this file a test? A project uses much only in its tests, so they are counted by themselves */
export const isTest = path => TEST.test(path.split('#')[0]);
export const folder = n => n.dir !== undefined, fileOf = n => { while (!n.file && n.up) n = n.up; return (n.file || n.path).split('#')[0]; };      // a class is counted as the file it stands in
/** the two neighbours where the ways to a and b part; null when one lies in the other */
function neighbours(a, b) { let x = a, y = b; while (x.deep > b.deep) x = x.up; while (y.deep > a.deep) y = y.up; if (x === y) return null; while (x.up !== y.up) { x = x.up; y = y.up; } return [x, y]; }
/** [{a, b, link, files, tests, count}]: every two folders that lie side by side, with the files in a that have a line of this sort into b, tests apart; count: how many lines those are. Each way is a line of its own.
    A line within one folder, or from or to a single file beside it, isn't in here: it shows when one taps a box */
export function between(nodes, sorts) {
  const all = new Map(); for (const n of nodes) for (const l of n.links) {
    if (!sorts.has(l.name) || n.ghost || l.to.ghost) continue; const N = neighbours(n, l.to); if (!N || !folder(N[0]) || !folder(N[1])) continue;
    const k = [N[0].path, N[1].path, l.name].join('\n'); let o = all.get(k); if (!o) all.set(k, o = { a: N[0], b: N[1], link: l, files: new Set(), tests: new Set(), count: 0 }); const f = fileOf(n); (isTest(f) ? o.tests : o.files).add(f); o.count++;
  } return [...all.values()];
}
/** the code files of a folder that nobody has read yet: files, which the project is made of; tests; rest: translations, examples and somebody else's code */
export function unread(nodes) {
  const M = new Map(), none = { files: 0, tests: 0, rest: 0 }; for (const n of nodes) if (n.file && !folder(n) && !n.got && !n.path.includes('#') && language(n.file)) { const t = isTest(n.file) ? 'tests' : beside(n.file) ? 'rest' : 'files'; for (let x = n.up; x; x = x.up) { let o = M.get(x); if (!o) M.set(x, o = { ...none }); o[t]++; } }
  return n => M.get(n) || none;
}
const wide = n => 1 + Math.log2(Math.max(1, n)) / 2;
/** how many strands wide the line is: eight times as many files make it about twice as wide. 1 and open: so much is unread that the width could still change, and then it says nothing. Tests don't count: they are read last */
export const heavy = (o, left) => { const n = o.files.size, open = wide(n + left.files) - wide(n) > .3; return [open ? 1 : wide(n), open]; };
