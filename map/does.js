// What one can do with a box by a tap: its kind says it, as [does.NAME] in the form, wherever that form comes from. Nothing here knows a kind by name.
// A drawing names only the field that a mark shows. What a tap does to that field the kind alone says, and what one taps is what changes.
import { more, told } from './lay.js';
const SORTS = ['flips', 'sets'], KNOWN = ['label', 'says', 'undo', 'asks', ...SORTS], plain = s => String(s).replace(/[_-]/g, ' ');
/** what the language and its programs read in a box by themselves: a tap never changes it. The same list stands in kindfold/read.py, and a test looks for every such field that the programs ask for */
export const TAKEN = new Set('is name promise says version order draw uses gives example inside built_for to with takes calls _body'.split(' '));

/** what a kind offers, out of its form with all it takes over: [{id, label, undo, says, asks, sort: flips or sets, field, no?: why the map doesn't offer it}] */
export function offers(forms, kind) {
  const d = forms.like(kind), W = forms.words, links = Object.entries(forms.links), is_link = f => f in forms.links || forms.all[W?.called(f)]?.is === 'link';
  return Object.entries(d?.does || {}).map(([id, a]) => {
    const odd = Object.keys(a).filter(w => !KNOWN.includes(w)), S = SORTS.filter(s => a[s]), field = a[S[0]], label = a.label || plain(id)[0].toUpperCase() + plain(id).slice(1);
    const no = odd.length ? `it says ${odd.map(w => `“${plain(w)}”`).join(' and ')}, which this version of the map doesn’t know` : S.length !== 1 ? 'its form has to name one field, either with “flips” or with “sets”'
      : TAKEN.has(field) ? `“${field}” belongs to the language itself, so a tap doesn’t change it` : is_link(field) ? `“${field}” is a relationship in this project, so a tap doesn’t change it` : links.some(([, l]) => l.tries === field) ? `programs are tried by what “${field}” says, so a tap doesn’t change it` : !d.fields?.[field] ? `the kind knows no field “${field}”` : undefined;
    return { id, label, undo: a.undo || `Take back: ${label}`, says: a.says || '', asks: a.asks || '', sort: S[0], field, name: d.fields?.[field]?.label || plain(field ?? ''), ...(no && { no }) };
  });
}
/** the same for one box of the map, with on: does its field say something now? A tap never deletes what somebody wrote: where the field to be flipped says more than yes, nothing is offered but the way to mend it */
export function actions(n) {
  if (!n.concept || n.ghost || !n.scope?.forms.kinds[n.kind]?.does) return [];
  const no = n.found ? 'it was found in a text, and the map can’t write there yet' : !n.file ? 'no file speaks for this box yet' : '', A = offers(n.scope.forms, n.kind);
  return A.map(a => { const v = n.data[a.field], why = a.no || no || (a.sort === 'flips' && more(v) ? apart(n, a, A) : a.sort === 'sets' && told(v) && typeof v !== 'string' ? `“${a.field}” says ${short(v)}, which is no sentence. Change it in the file itself` : ''); return { ...a, on: told(v), ...(why && { no: why }) }; });
}
const short = v => { const s = typeof v === 'string' ? v : JSON.stringify(v) ?? String(v); return `“${s.length > 60 ? s.slice(0, 60).trimEnd() + ' …' : s}”`; };
/** which line to call what, for whoever wants to tick here. The field for a sentence is the one that the kind lets one write in, if there is just one */
function apart(n, { field }, A) {
  const S = [...new Set(A.filter(a => !a.no && a.sort === 'sets' && a.field !== field).map(a => a.field))], to = S.length === 1 ? S[0] : null, free = to && !told(n.data[to]);
  return `“${field}” says ${short(n.data[field])}, and a tap would delete that. ${free ? `In ${n.file}, call that line “${to}” instead of “${field}”` : to ? `In ${n.file}, move that into the line “${to}”` : `In ${n.file}, give that line another name`}, and add a line of its own: ${field} = true. Then a tap opens it and ticks it again`;
}

// what a link brought along may not decide what somebody's tap does. Judged by the result: kind, action, field, and the drawing that shows the field
const sign = n => JSON.stringify([n.kind, n.library, n.draw.tick, actions(n).length ? offers(n.scope.forms, n.kind) : [], ...[n, n.up].map(b => [b?.shape?.name, b?.shape?.code])]), by = new WeakMap();
/** before: the map as it would be without what came with a link; none when nothing came, or when somebody said "Load it". Would a tap on this box do something else there? Then it waits */
export function waits(n, before) {
  if (!before) return false; if (!by.has(before)) by.set(before, new Map(before.nodes.filter(b => b.concept).map(b => [b.path, b]))); const b = by.get(before).get(n.path); return !b || sign(b) !== sign(n);
}
