import { offers } from './does.js';
// What a library brings, told from its own forms: what each word means, how it looks, what one can do with it, how it is read. Nothing here knows a word by name, and what a library can't do yet is said, too.
const SORTS = [['kind', 'Kinds of boxes'], ['link', 'Relationships'], ['view', 'Questions'], ['shape', 'Ways of drawing']];
const plain = s => String(s).replace(/[_-]/g, ' '), and = L => L.length < 2 ? L.join('') : `${L.slice(0, -1).join(', ')} and ${L[L.length - 1]}`, count = (n, one, more) => `${n} ${n === 1 ? one : more}`;
/** the words that the map writes on what it finds by itself. A library may have a kind of the same name, and its boxes are others */
export const ITSELF = ['class', 'function', 'file', 'folder', 'lines'];
const LINES = { arrow: 'an arrow', line: 'a line', dashed: 'a dashed line', none: 'no line: it stands only in the card' };

/** projects: [{name, forms, use, nodes}], each project of the map that has this library on its list: use is its line there ({lib, take, leave}), nodes the boxes that count for it. The words are told as the first one has them.
    itself: how many boxes the map has under its own words, {function: 312}: those it finds in files without any library.
    → [{is, title, words: [{form, name, says, colour, boxes, rows: [[title, text, exact]]}]}], exact: the very line or file, for whoever wants it. boxes: those of the map that use the word. example: what a kind brings along to show itself, kind: its name here */
export function brings(projects, itself = {}) {
  const [{ forms, use }] = projects, W = forms.words, lib = use.lib, here = f => W.name(lib, f), taken = (u, f) => (!u.take || u.take.includes(f)) && !u.leave.includes(f);
  const from = k => W.source[k] === lib.at ? '' : W.source[k] ? `, from ${W.source[k]}` : k in W.packed ? '' : ', from this project';
  const list = L => and(L.map(plain));
  /** what a tap does, in the words of the kind itself; what this map can't do is said, too */
  const able = (k, d) => {
    const A = offers(forms, k), can = A.filter(a => !a.no); if (!A.length) return '';
    return [...can.map(a => `“${a.label}”${a.says ? `: ${a.says}` : ''}. ${a.sort === 'sets' ? 'The button stands in its card, and you write' : d.draw?.tick === a.field ? 'Tap the button in its card, or the tick itself where it is large enough for a finger; it changes' : 'The button stands in its card; it changes'} “${a.name}”.`), ...A.filter(a => a.no).map(a => `“${a.label}” can’t be done here: ${a.no}.`), can.length && 'Each is a proposal, and one tap takes it back.'].filter(Boolean).join(' ');
  };
  const TOLD = {
    kind(f, k) {
      const d = forms.like(k), own = Object.keys(d.fields || {}).filter(x => d.fields[x].show !== 'hidden'), must = d.must || [], may = own.filter(x => !must.includes(x)), S = d.draw?.shape, s = S && forms.all[S], w = d.found;
      return [['What it is', d.says || 'It doesn’t say.'], d.why && ['Why', d.why], must.length && ['It must say', list(must)], may.length && ['It can say', list(may)],
        ['How it looks', !S ? 'a box in its colour' : s?.is === 'shape' && s.code ? `drawn by “${plain(S.split(':').pop())}”${from(S)}${s.says ? `: ${s.says}` : ''}` : `a plain box: its way of drawing, “${plain(S.split(':').pop())}”, isn’t there`],
        does(k, d, s),
        ['How it gets on the map', ...(w?.pattern && /\(\?P?<name>/.test(w.pattern) ? [`The map finds it by itself in ${w.in ? and(w.in) : 'the texts'} of ${w.of ? `each ${w.of.map(x => plain(x.split(':').pop())).join(' or ')}` : 'each box that has words of its own'}. Or you write it yourself, in a small text file that holds this line.`, `${w.pattern}\nis = "${k}"`] : [`You write it yourself, in a small text file that holds this line. ${ITSELF.includes(f) ? `What the map finds by itself and calls “${f}”, too, is the map’s own: it is not of this kind.` : 'The map finds none by itself in other files yet.'}`, `is = "${k}"`])]];
    },
    link(f, k, d) { const L = d.draw?.line; return [['What it is', d.says || 'It doesn’t say.'], d.back && ['From the other end', d.back], d.to && ['It may point at', list(d.to.map(x => x.split(':').pop()))], ['How it looks', Object.hasOwn(LINES, L) ? LINES[L] : 'a line'], ['How it gets on the map', 'You write it yourself, as a line in the small text file of the box where it begins.', `${/^[\w-]+$/.test(k) ? k : `"${k}"`} = ["name-of-the-other-box"]`]]; },
    shape(f, k, d) { const by = lib_kinds(k); return [['What one sees', d.says || 'It doesn’t say.'], by.length && ['In this library it draws', list(by)], ['How it works', d.code ? 'A small program draws it. It runs locked in: it gets what the box says, and gives back a drawing.' : 'Its program isn’t there, so a box that asks for it stays plain.', `forms/${f}.js`]]; },
    view(f, k, d) { return [['It asks', d.asks || 'It doesn’t say.'], d.of && ['Whom it asks', list(d.of.map(x => x.split(':').pop()))], ['What you can do', 'Ask it: it stands under Questions, above the map, where a box can be asked.']]; },
  };
  /** what one can do with a box of a kind beyond opening it: only what is so for this kind. Else there is no such line */
  function does(k, d, s) {
    const asks = Object.keys(lib.forms).filter(v => lib.forms[v].is === 'view' && taken(use, v)).map(v => forms.all[here(v)]).filter(v => v?.asks && v.of?.length && forms.isA(k, v.of)).map(v => `“${v.asks}”`);
    const by = s?.is === 'shape' && s.code ? ['tick', 'chosen', 'of'].map(x => d.draw[x]).filter(x => typeof x === 'string' && x in (d.fields || {}) && !offers(forms, k).some(a => a.field === x && !a.no)) : [];
    const L = [able(k, d), asks.length && `Ask ${and(asks)}: it stands under Questions, above the map, when a box here has something to show for it.`, by.length && `Change what it says under ${list([...new Set(by)])}: its picture is drawn from that.`].filter(Boolean); return L.length ? ['What you can do', L.join(' ')] : null;
  }
  const lib_kinds = k => Object.keys(lib.forms).filter(f => lib.forms[f].is === 'kind' && forms.like(here(f)).draw?.shape === k);
  /** the boxes that use a word: of this kind, drawn this way, or with such a line going out */
  const boxes = (is, f, p) => { const k = p.forms.words.name(p.use.lib, f); return p.nodes.filter(n => is === 'kind' ? n.kind === k : is === 'shape' ? n.shape?.name === k : is === 'link' && n.links.some(l => !l.found && l.name === k)); };
  const used = (is, f) => {
    if (is === 'view') return null;
    const of = p => is === 'link' ? p.nodes.reduce((s, n) => s + n.links.filter(l => !l.found && l.name === p.forms.words.name(p.use.lib, f)).length, 0) : boxes(is, f, p).length;
    return ['Used here', and(projects.map(p => `${is === 'link' ? count(of(p), 'time', 'times') : count(of(p), 'box', 'boxes')} in ${p.name}`)) + (is === 'kind' && itself[f] ? `. The map’s own, found in files by itself and not of this kind: ${itself[f]} so far` : '')];
  };
  return SORTS.map(([is, title]) => ({ is, title, words: Object.keys(lib.forms).filter(f => lib.forms[f].is === is).sort().map(f => {
    const k = here(f), d = forms.all[k], not = projects.filter(p => !taken(p.use, f)).map(p => p.name);
    return { form: f, ...(is === 'kind' && { kind: k, example: lib.forms[f].example, itself: ITSELF.includes(f) }), name: plain(f), says: d.says || d.asks || '', colour: is === 'kind' ? forms.like(k).draw?.colour : d.draw?.colour, boxes: projects.flatMap(p => boxes(is, f, p)), rows: [...TOLD[is](f, k, d), ['Who says all this', 'A small text file in the library.', `forms/${f}.toml`], used(is, f), not.length && ['Left out by', and(not)]].filter(Boolean) };
  }) })).filter(s => s.words.length);
}
/** the libraries that this one has on a list of its own */
export const builds_on = use => [...use.lib.uses.keys()];
