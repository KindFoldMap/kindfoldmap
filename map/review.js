// A proposal as somebody reads it who knows nothing of patches: which file, where in it, what stands there before and what after.
// The panel and the form on GitHub are made of the same, so that both say the same.
import { lines, pieces, said, shown } from './propose.js';

const AROUND = 60, LONG = 160, MOST = 30;                   // signs around a change in a long line; when a line is long; lines of one place on GitHub

/** [{do, path, from?, said, notes: [text], no?, places: [{line, now, before: [line], after: [line], cut?, ends?}]}], one for each file that ends up different, and one for a file with only a note.
    line, now: where the place begins, before and after. cut, for one line that becomes one other: {start, before, after}, the first sign that differs and where each side's difference ends.
    ends: only the end of the line differs. no: why it can't be shown as text. Signs that can't be seen are written out */
export async function review(proposal) {
  const notes = new Map(); for (const s of proposal.list) if (s.note) { const p = s.to ?? s.path; notes.set(p, [...notes.get(p) ?? [], shown(s.note)]); }
  const out = (await proposal.changes()).map(({ before, after, ...c }) => {
    const L = [...new Set([c.from, c.path])].flatMap(p => { const n = notes.get(p) ?? []; notes.delete(p); return n; });
    return { ...c, said: said(c), notes: L, places: look({ no: c.no, before, after }) };
  });
  for (const [path, n] of notes) out.push({ do: 'note', path, said: said({ do: 'note', path }), notes: n, places: [] });
  return out;
}

/** the places of one change out of Proposal.changes() */
export const look = c => c.no ? [] : places(c.before ?? '', c.after ?? '');
function places(before, after) {
  const a = lines(before), bare = l => shown(l.replace(/\r?\n$/, '')); let shift = 0;
  return pieces(a, lines(after)).map(([i, n, come]) => {
    const p = { line: i + 1, now: i + 1 + shift, before: a.slice(i, i + n).map(bare), after: come.map(bare) }; shift += come.length - n;
    if (n === 1 && come.length === 1) { if (p.before[0] === p.after[0]) p.ends = true; else p.cut = cut(p.before[0], p.after[0]); }
    return p;
  });
}
/** where two lines begin and end to differ, in whole words */
function cut(a, b) {
  const word = /[\p{L}\p{N}\p{M}_\uD800-\uDFFF]/u; let s = 0, x = a.length, y = b.length;
  while (s < x && s < y && a[s] === b[s]) s++; while (x > s && y > s && a[x - 1] === b[y - 1]) { x--; y--; }
  while (s > 0 && word.test(a[s - 1])) s--; while (x < a.length && word.test(a[x])) { x++; y++; }
  return { start: s, before: x, after: y };
}

/** the same as Markdown for GitHub. Whatever comes from a file or a stranger stands in a block of code: there no @name calls anybody and no picture is loaded */
export async function told(proposal) {
  const run = t => Math.max(0, ...(t.match(/`+/g) ?? []).map(x => x.length));
  const block = L => { const t = L.join('\n'), f = '`'.repeat(Math.max(3, run(t) + 1)); return `${f}text\n${t}\n${f}\n`; };
  const code = t => { t = shown(t).replace(/\s+/g, ' '); const f = '`'.repeat(run(t) + 1), s = /^`|`$/.test(t) ? ' ' : ''; return f + s + t + s + f; };
  const some = L => L.length > MOST ? [...L.slice(0, MOST), `… and ${L.length - MOST} more lines`] : L;
  const near = (l, s, e) => l.length <= LONG ? l : (s > AROUND ? '…' : '') + l.slice(Math.max(0, s - AROUND), e + AROUND) + (e + AROUND < l.length ? '…' : '');
  const HEAD = { edit: c => `Change ${code(c.path)}`, add: c => `New file ${code(c.path)}`, remove: c => `Remove ${code(c.path)}`, move: c => `Move ${code(c.from)} to ${code(c.path)}`, note: c => `A note on ${code(c.path)}` };
  return (await review(proposal)).map(c => {
    let t = `### ${HEAD[c.do](c)}\n`; for (const n of c.notes) t += `Why:\n${block(n.split('\n'))}`;
    if (c.no) return t + `It can't be shown as text.\n`;
    if (c.do === 'add') return t + (c.places.length ? block(some(c.places[0].after)) : 'It is empty.\n');
    if (c.do === 'remove') return t;
    for (const p of c.places) {
      t += `\n**Line ${p.line}**${p.ends ? ': only the end of the line changes, which can’t be seen.' : ''}\n`; if (p.ends) continue;
      if (p.before.length) t += `Before:\n${block(p.cut ? [near(p.before[0], p.cut.start, p.cut.before)] : some(p.before))}`;
      t += p.after.length ? `${p.before.length ? 'After' : 'This comes in here'}:\n${block(p.cut ? [near(p.after[0], p.cut.start, p.cut.after)] : some(p.after))}` : 'After: nothing, it is taken out.\n';
    }
    return t;
  }).join('\n');
}
