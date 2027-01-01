// Finding a box by its name, or by words that stand in its name, its place or its sentence.
import { beside } from './code.js';

/** how well one word or phrase fits a box: 0 is best, 9 not at all */
function fit(q, small, n) {
  const a = n.name.toLowerCase(); if (n.name === q) return 0; if (a === small) return 1; if (a.replace(/\.\w+$/, '') === small) return 2;
  return a.startsWith(small) ? 3 : a.includes(small) ? 4 : n.path.toLowerCase().includes(small) ? 5 : (n.says || '').toLowerCase().includes(small) ? 6 : 9;
}
/** {hits: the boxes, the best first, exact: one of them has just this name, some: no box has all the words, and these have some of them}
    The exact name comes before one that only holds it, and what the project is made of before its tests and translations */
export function seek(nodes, written) {
  const q = written.trim().replace(/\s+/g, ' '), small = q.toLowerCase(), words = [...new Set(small.split(' '))], L = [], part = []; if (!q) return { hits: [], exact: false, some: false };
  for (const n of nodes) {
    if (n.ghost) continue; let f = fit(q, small, n);
    if (f === 9 && words.length > 1) { const F = words.map(w => fit(w, w, n)), has = F.filter(x => x < 9).length; if (has === words.length) f = 7 + Math.max(...F) / 10; else if (has) part.push([words.length - has, Math.min(...F), n]); }
    if (f < 9) L.push([0, f, n]);
  }
  const some = !L.length && part.length > 0, hits = (some ? part : L).map(x => [...x, beside(x[2].path) + (x[2].kind === 'lines')]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[3] - b[3] || a[2].path.length - b[2].path.length);
  return { hits: hits.map(x => x[2]), exact: hits[0]?.[1] < 3 && !some, some };
}
