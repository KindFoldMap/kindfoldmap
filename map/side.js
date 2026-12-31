// What the sidebar says about a box, and in which order. A kind's form decides it, wherever it comes from: side = ["why", "needs", "inside"]. Nothing here knows the name of any kind.
import { ask } from './ask.js';

const PARTS = ['kind', 'libraries', 'lay', 'links', 'fields', 'questions', 'inside', 'texts'];             // words of the language; any other word is a field, a relationship or a question
const FIRST = ['libraries', 'lay', 'links', 'fields', 'inside', 'texts', 'kind'];                          // for a box without a kind, and for a kind that says nothing about it
const OURS = ['is', 'name', 'promise', 'order', 'draw', 'uses', '_body'], plain = s => String(s).replace(/[_-]/g, ' '), empty = v => v === undefined || v === null || v === '' || Array.isArray(v) && !v.length;

/** [{part, name?, title, says?, value?, links?: [[node, says]], colour?, rest?}] for a node of the map. rest: the kind's list doesn't name it, so it stands at the end and nothing is lost in silence */
export function side(n, world) {
  const F = n.scope?.forms || world.forms, form = F?.kinds?.[n.kind] || {}, L = F?.links || {}, V = F?.views || {}, own = Array.isArray(form.side) && form.side.length > 0, out = [], done = new Set();
  const fields = Object.entries(n.data || {}).filter(([k, v]) => !OURS.includes(k) && !L[k] && !empty(v) && form.fields?.[k]?.show !== 'hidden').map(([k, value]) => ({ part: 'field', name: k, title: form.fields?.[k]?.label || plain(k), says: form.fields?.[k]?.says || '', show: form.fields?.[k]?.show, value }));
  const ties = new Map(), tie = (key, l, title, says, m, s) => { const o = ties.get(key) || { part: 'link', name: l.name, title, says, colour: l.colour, links: new Map() }; o.links.set(m, s); ties.set(key, o); };
  for (const l of n.links) tie('> ' + l.name, l, plain(l.name), L[l.name]?.says || '', l.to, l.says);
  for (const m of world.nodes) for (const l of m.links) if (l.to === n) tie('< ' + l.name, l, L[l.name]?.back || `${plain(l.name)} ←`, '', m, l.says);
  const rows = { field: new Map(fields.map(f => [f.name, f])), link: [...ties].map(([key, t]) => [key, { ...t, links: [...t.links] }]) };
  const put = (key, row, rest) => { if (!row || done.has(key)) return; done.add(key); out.push(rest ? { ...row, rest: true } : row); };
  const question = name => { const a = ask(world, name).get(n); return a && { part: 'question', name, title: V[name].asks || plain(name), yes: a.yes, value: a.text }; };
  const some = (word, rest) => {
    if (word === 'fields') for (const [k, f] of rows.field) put('f ' + k, f, rest); else if (word === 'links') for (const [k, t] of rows.link) put(k, t, rest); else if (word === 'questions') for (const v of Object.keys(V)) put('q ' + v, question(v), rest);
    else if (word === 'kind') { if (form.says || form.why) put('kind', { part: 'kind', title: plain(n.kind), value: form.says || '', why: form.why || '' }, rest); } else put(word, { part: word }, rest);
  };
  for (const w of own ? new Set(form.side) : FIRST) {                                                        // each word once: a stranger's list may be long
    if (PARTS.includes(w)) some(w); else if (rows.field.has(w)) put('f ' + w, rows.field.get(w)); else if (L[w]) for (const k of ['> ' + w, '< ' + w]) put(k, rows.link.find(x => x[0] === k)?.[1]); else if (V[w]) put('q ' + w, question(w));
  }
  if (own) for (const w of FIRST) some(w, true); return out;
}
