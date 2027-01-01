// From files to a tree: any repository. A folder is a node, a file a node, each class and function in a code file a node.
// Where KindFoldMap files lie, they are read by the same rules as in kindfold/read.py, with the forms of that folder.
import { got, RENEWED } from './net.js';
import { toml, table, isTable } from './toml.js';
import { around, beside, firstOf, headOf, imports, isMarkdown, language, mentions, names, pieces, readable, tested } from './code.js';
export { fromGitHub, fromPicker, fromInput, fromDrop, fromLive, address, token_form } from './files.js';
import { anew, picture, pictured } from './picture.js';
import { Words, libraries, step, written } from './uses.js';
import { marked } from './org.js';
import { outside, repoAt, same } from './border.js';
import { asks, fits, page, told } from './built.js';
import { modules } from './subs.js';
export { fromOwner, owner } from './org.js';
export { fromOwn } from './own.js';
import { HOME, about, forms as homes } from './home.js';
export { describing } from './home.js';
import { finder } from './find.js';
import { naming, packages } from './packages.js';
export { versions } from './versions.js';
export { actions, offers, waits } from './does.js';
import { closed_why } from './subs.js';
export { closed_why, BY_ITSELF, needed, openFor, openSub, openSubs, shutSub } from './subs.js';
export { readable };

let ours = null;                                            // the forms packed along, kept as long as the page is open: after an update they lie elsewhere
const words_of_ours = () => ours ??= got(new URL('forms.json', import.meta.url)).then(r => { if (!r.ok) throw new Error(RENEWED); return r.json(); }).catch(x => { ours = null; throw x; });
const ROUND = 15;                                          // so many code files are read when the first lines are drawn; then three times as many, and again: each round draws all lines anew, so few rounds are enough
const BIG = 400000, AT_ONCE = 32, FILL = { files: 700, bytes: 8e6 }, SOURCE = { files: 1200, bytes: 12e6 }, FOUND = { imports: '#1f5fbf', mentions: '#7a5c00', names: '#55555f', tests: '#0b6b3a', extends: '#6b2fa0', uses: '#0a6f86' };
const listed = v => Array.isArray(v) ? v : v === undefined || v === null || v === '' || isTable(v) && !Object.keys(v).length ? [] : [v];
const base = p => p.slice(p.lastIndexOf('/') + 1), dirOf = p => p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '', plain = n => n.replace(/[-_]/g, ' ');
const LAY = { down: 'down', right: 'right', bag: 'bag', list: 'down', flow: 'right', grid: 'bag' };                     // how the inside lies; the last three are the older words
const near = (n, L) => { const x = L.find(m => m.toLowerCase() === n.toLowerCase() || m.split('.')[0] === n.split('.')[0]); return x ? `; is "${x}" meant?` : ''; }, twice = p => `is not read, because ${p} says the same thing; keep one of them`, isBody = f => !f.startsWith('.') && !/\.(md|toml|svg)$/.test(f);
const lf = s => s.replace(/\r\n?/g, '\n');
/** lets the page breathe when we have held it for a while; not setTimeout, which waits a second in a page that isn't seen */
let since = 0; const breath = () => performance.now() - since < 12 ? null : new Promise(f => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); since = performance.now(); f(); }; c.port2.postMessage(0); });
/** until the next picture has been painted; where nobody looks, a moment */
const seen = () => globalThis.requestAnimationFrame ? new Promise(f => { setTimeout(f, 300); requestAnimationFrame(() => setTimeout(f)); }) : null;
async function pool(L, n, f) { let i = 0; await Promise.all(Array.from({ length: Math.min(n, L.length) }, async () => { while (i < L.length) await f(L[i++]); })); }

// ---- the shape of a form, as in read.py ----
const TEXT = ['text', x => typeof x === 'string'], NUMBER = ['a number', x => typeof x === 'number'], YES = ['true or false', x => typeof x === 'boolean'], NAMES = ['a list of names', x => Array.isArray(x) && x.every(y => typeof y === 'string')], LIST = ['a list', Array.isArray];
const all = (s, w) => Object.fromEntries(w.split(' ').map(n => [n, s])), DRAW = { ...all(NUMBER, 'columns kid_width size'), ...all(TEXT, 'as kids line together colour shape of tick chosen unit'), cells: NAMES, fold: YES }, SHAPE = { ...all(TEXT, 'is name version'), order: NUMBER, draw: DRAW }, FIELD = { ...all(TEXT, 'says show label unit'), one_of: LIST }, DOES = all(TEXT, 'label says undo asks flips sets');
const FORM = { ...SHAPE, ...all(TEXT, 'like says why asks face back silent starts example'), ...all(YES, 'above missing brief'), ...all(NAMES, 'must drop holds to of look words shows faces lines side'), fields: FIELD, does: DOES, found: { in: NAMES, of: NAMES, pattern: TEXT } };
function shaped(d, shape, p, wrong, at = '') {
  for (const [n, s] of Object.entries(shape)) {
    if (!(n in d)) continue;
    if (s === NAMES && typeof d[n] === 'string') d[n] = [d[n]];
    if (!Array.isArray(s)) {
      if (!isTable(d[n])) { wrong.push([p, `${at}${n} has to be a table`]); delete d[n]; }
      else if (s === FIELD || s === DOES) { for (const f of Object.keys(d[n])) if (!isTable(d[n][f])) { wrong.push([p, `${at}${n}.${f} has to be a table`]); delete d[n][f]; } else shaped(d[n][f], s, p, wrong, `${n}.${f}.`); }
      else shaped(d[n], s, p, wrong, n + '.');
    } else if (!s[1](d[n])) { wrong.push([p, `${at}${n} has to be ${s[0]}`]); delete d[n]; }
  }
  return d;
}

/** form b laid over form a: what b says itself counts, and what it drops it needn't say. gone: b is several laid together already, and this is all that they drop. It stands beside the form and never in it: there any word is somebody's own */
function over(a, b, gone) {
  const o = Object.assign(table(), a, b), drop = new Set(gone || b.drop), own = (b.must || []).filter(m => gone || !drop.has(m));
  for (const t of ['fields', 'draw']) o[t] = Object.assign(table(), a[t], b[t]);
  const left = (d, f) => Object.fromEntries(Object.entries(d.does || {}).filter(([x]) => f('does.' + x)));      // what one can do is taken over one by one, and taken away by its name or all at once
  if (a.does || b.does) o.does = Object.assign(table(), left(a, x => !drop.has('does') && !drop.has(x)), left(b, x => gone || !drop.has(x)));
  o.must = [...new Set([...(a.must || []).filter(m => !drop.has(m)), ...own])]; return o;
}
/** forms that are like each other in a circle: each takes over from all the others, once around. What lies before a place and what lies behind it is laid together only once, so that a large circle costs no more than a long row */
function circled(L) {
  const one = d => [over(table(), d), d.drop || []], two = (a, b) => [over(a[0], ...b), [...new Set([...a[1], ...b[1]])]];      // [several laid together, all that they drop]
  if (L.length < 2) return [over(L[0], L[0])]; const near = []; for (let i = L.length - 1; i > 0; i--) near[i] = near[i + 1] ? two(near[i + 1], one(L[i])) : one(L[i]);
  const out = [L.slice(0, -1).reduceRight((a, d) => over(a, d), L[L.length - 1])]; let past = null;
  for (let i = 1; i < L.length; i++) { const d = L[i - 1]; out.push(over(past ? over(d, ...past) : d, ...near[i])); past = past ? two(one(d), past) : one(d); }
  return out;
}
/** the forms of one KindFoldMap folder: its own, those of the libraries on its list, and the ones packed along (see uses.js). all: also what a library keeps to itself */
class Forms {
  constructor(words) {
    this.words = words; this.all = words.all; this.made = new Map();
    const of = w => { const o = table(); for (const n of [...words.open].sort()) if (this.all[n].is === w) o[n] = this.all[n]; return o; };
    this.kinds = of('kind'); for (const n in this.kinds) this.kinds[n] = this.like(n);
    this.links = of('link'); this.views = of('view'); this.shapes = of('shape');
  }
  /** a form with all it takes over from the one it is like, and from those before that one. Each is worked out once, from the one it is like: a long row of them costs as much as it has forms */
  like(n) {
    const way = [], at = new Map(), F = this.all, M = this.made; let k = n;
    for (; !M.has(k) && !at.has(k); k = F[k].like) { at.set(k, way.length); way.push(k); if (!F[k].like || !(F[k].like in F)) { M.set(k, F[k]); break; } }
    if (!M.has(k)) { const L = way.slice(at.get(k)); circled(L.map(x => F[x])).forEach((d, i) => M.set(L[i], d)); }
    for (const x of way.reverse()) if (!M.has(x)) M.set(x, over(M.get(F[x].like), F[x])); return M.get(n);
  }
  isA(kind, others) { if (!others) return true; const seen = new Set(); while (kind && !seen.has(kind)) { if (others.includes(kind)) return true; seen.add(kind); kind = this.all[kind]?.like; } return false; }
}

/** the one box a kind brings along to show what it looks like (example in its form), in a small world of its own that nothing else lies in: [world, box]. null: it brings none that can be read. A table called inside is kept free for what such a box will hold one day */
export function sample(scope, kind, text) {
  let d; try { d = shaped(toml(text), SHAPE, '', []); } catch { return null; }
  const F = scope.forms, k = F.like(kind); delete d.draw; if (Array.isArray(d.inside) && !k.fields?.inside) delete d.inside; d.is = kind;
  const w = { name: '', at: '', files: { list: [] }, nodes: [], wrong: [], remarks: [], forms: F, root: null }, root = w.root = new Node(w, '', '', 'folder', null), n = new Node(w, 'example', '', '', root); root.dir = ''; root.kids.push(n);
  for (const x of [root, n]) { x.got = true; x.loading = Promise.resolve(x); }
  Reader.prototype.concept(n, { at: '', forms: { words: F.words, links: F.links, all: F.all, kinds: { [kind]: k } } }, d, kind.split(':').pop()); return [w, n];
}

class Node {
  constructor(world, path, name, kind, up) { this.world = world; this.i = world.nodes.length; world.nodes.push(this); this.path = path; this.name = name; this.kind = kind; this.up = up; this.colour = undefined; this.says = ''; this.data = table(); this.texts = []; this.size = 0; this.kids = []; this.links = []; this.file = null; this.concept = false; this.got = false; }
  load() { return this.loading ??= this.world.reader.load(this); }
}

export async function read(files, { say = () => { }, changed = () => { }, forms } = {}) { anew(String(files.at).replace(/@.*$/, '')); return new Reader(files, say, changed).run(forms); }
/** the same folder as a proposal makes it: every changed text stands on the map as it would be, and the lists of libraries count at once. null if nothing is different from how it was read. text(path) → the proposed text of a file, or undefined.
    A changed .toml that can't be read leaves the box as its file has it.
    What was fetched once is not fetched again: texts, libraries and pictures are handed on. held: what has to wait, see strange() */
export async function listed_anew(world, text, { held = null, say = () => { }, changed = () => { } } = {}) {
  const old = world.reader, lists = new Map(), over = new Map(); for (const f of world.files.list) { const t = text(f.path); if (t !== undefined && await says_more(old, f.path, t)) over.set(f.path, t); }
  for (const [p, was] of old.lists) { const t = text(p); if (t === undefined) continue; let u; try { u = toml(t).uses; } catch { continue; } u = isTable(u) ? u : null; if (JSON.stringify(u) !== JSON.stringify(was)) lists.set(p, u); }
  const sorted = M => JSON.stringify([...M].sort((a, b) => a[0] < b[0] ? -1 : 1)); if (sorted(lists) === sorted(old.asked) && sorted(over) === sorted(old.changes) && (held?.key || '') === (old.gate?.key || '')) { if (held) for (const x of old.gate) held.add(x); return null; }
  return new Reader(world.files, say, changed, old, lists, over, held).run();
}

/** does a changed text say anything new to the map? A .toml only when it can be read and means something else; its list of libraries is looked at apart, for some of them may have to wait */
async function says_more(old, p, t) {
  if (!/\.toml$/i.test(p)) return true; let a, b; try { b = toml(t); } catch { return false; } try { a = toml(await old.stored(p)); } catch { return true; }
  if (old.lists.has(p)) { delete a.uses; delete b.uses; } return JSON.stringify(a) !== JSON.stringify(b);
}
/** the place that a line of a list names */
const place = v => isTable(v) ? v.from : v;
/** What a proposal of somebody else would set running waits until one says "Load it": every library and every drawing program that the map has not without it. Whoever sent the proposal chose them, and a way of drawing gets the words of the boxes it draws.
    Not a list of places to look at, but asked where a library is fetched and where a program comes to its form, see Reader.run(). world: the map without the proposal. loaded: what somebody let in by its name. The set itself fills while the map is read: the addresses of libraries, and the files of programs */
export const strange = (world, loaded = new Set()) => new Gate(world.reader, loaded);
class Gate extends Set {
  constructor(before, loaded) { super(); this.before = before; this.loaded = new Set(loaded); this.codes = new Set(before.programs.values()); this.key = JSON.stringify([[...before.reached].sort(), [...before.programs].sort(), [...this.loaded].sort()]); }
  /** may this library be asked for? */
  asks(name) { if (this.before.reached.has(name) || this.loaded.has(name)) return true; this.add(name); return false; }
  /** the program that may draw: this one, or the one that stood there before, or none */
  runs(file, code) { if (this.codes.has(code) || this.loaded.has(file)) return code; this.add(file); return this.before.programs.get(file); }
}

class Reader {
  constructor(files, say, changed, old, asked = new Map(), over = new Map(), gate = null) {
    this.changes = over; this.was = old?.lists; this.gate = gate; this.reached = new Set(); this.programs = new Map();     // changes: path → the text as it is proposed. gate: what has to wait, see strange(). reached, programs: the libraries from elsewhere that this map asked for, and the programs out of its own files: file → code
    this.files = files; this.say = say; this.changed = changed; this.texts = old?.texts || new Map(); this.pictures = old?.pictures || new Map(); this.packed = old?.packed; this.library = old?.library; this.within = old?.within; this.hub = old?.hub || new Map(); this.asked = asked; this.at = new Map();                 // path → node, folders and files alike
    this.world = { name: files.name, at: files.at, files, nodes: [], wrong: [...files.wrong || []], remarks: [], forms: null, root: null };
    Object.defineProperty(this.world, 'reader', { value: this });
  }
  text(p) { return this.changes.has(p) ? Promise.resolve(this.changes.get(p)) : this.stored(p); }
  stored(p) { if (!this.texts.has(p)) { const t = this.files.text(p); this.texts.set(p, t); t.catch(() => this.texts.delete(p)); } return this.texts.get(p); }
  async words(p) { try { return lf(await this.text(p)); } catch (e) { this.world.wrong.push([p, e.message]); return ''; } }
  async toml(p) { let t; try { t = await this.text(p); } catch (e) { this.world.wrong.push([p, e.message]); return null; } try { return toml(t); } catch (e) { this.world.wrong.push([p, 'cannot be read: ' + e.message]); return null; } }

  async run(forms) {
    const w = this.world, gate = this.gate, L = this.files.list; this.sizes = new Map(L.map(f => [f.path, f.size]));
    this.dirs = new Map([['', { files: [], dirs: new Set() }]]);
    const dir = d => { let x = this.dirs.get(d); if (!x) { this.dirs.set(d, x = { files: [], dirs: new Set() }); dir(dirOf(d)).dirs.add(d); } return x; };
    for (const f of L) dir(dirOf(f.path)).files.push(f.path);
    for (const p of this.files.left) dir(dirOf(p));
    this.subs = new Map((this.files.subs || []).map(s => [s.path, s])); for (const s of this.subs.values()) dir(s.open ? s.path : dirOf(s.path));
    await this.whose();

    // which folders speak KindFoldMap: the opened one, and every topmost folder with an about.toml or a hidden description; each with its own forms
    const has = p => this.sizes.has(p), tomls = [], tops = [], mute = d => !d && !!this.files.owner, inside = d => mute(d) ? [] : (this.dirs.get((d ? d + '/' : '') + HOME)?.files || []).filter(f => f.endsWith('.toml'));      // mute: the top of an organisation is no folder, so a repository in it that is called forms speaks for itself alone
    this.about = d => mute(d) ? null : about(d, has); this.inside = inside; this.speaks = d => !!this.about(d) || inside(d).length > 0;
    // on the way to a hidden description a folder is in the picture, though it says nothing: but only below a folder that speaks, and not across the border of another repository
    // Below a folder that says nothing about itself (words about a file in it don't count), one that brings its own kinds or its own list begins anew, hidden as well as open: a project copied into this one keeps its words
    const T = new Map(), silent = d => d !== '' && !this.about(d), maybe = [...this.dirs.keys()].filter(d => d && this.speaks(d) && silent(dirOf(d))), fresh = new Set();
    await pool([...new Set(maybe.map(this.about).filter(Boolean))], AT_ONCE, async p => { T.set(p, await this.toml(p)); });
    for (const d of maybe) { const a = this.about(d), [inner, outer] = homes(d).map(f => (this.dirs.get(f)?.files || []).some(p => p.endsWith('.toml'))); if (inner || a && outer || isTable(this.asked.has(a) ? this.asked.get(a) : T.get(a)?.uses)) fresh.add(d); }
    const ways = new Set(); for (const h of this.dirs.keys()) if (base(h) === HOME && inside(dirOf(h)).length) for (let p = dirOf(h); p && !ways.has(p) && !fresh.has(p) && !this.subs.get(p)?.open; p = dirOf(p)) ways.add(p);
    const quiet = d => { const x = this.dirs.get(d); x.scope = null; x.dirs.forEach(quiet); };
    const mark = (d, scope) => { const x = this.dirs.get(d); if (this.subs.get(d)?.open) scope = null; if (!scope && this.speaks(d)) { scope = { at: d }; tops.push(scope); } x.scope = scope; const wide = scope && this.speaks(scope.at); for (const k of x.dirs) if (base(k) === HOME && !this.subs.has(k)) quiet(k); else mark(k, scope && !fresh.has(k) && (this.speaks(k) || wide && ways.has(k)) ? scope : null); if (scope) tomls.push(...x.files.filter(f => f.endsWith('.toml')), ...inside(d)); };
    const top = { at: '' }; tops.push(top); mark('', top);
    const own = d => { const seen = new Set(); return (mute(d) ? [] : homes(d)).flatMap(f => (this.dirs.get(f)?.files || []).filter(p => p.endsWith('.toml'))).filter(p => { if (!seen.has(base(p))) return seen.add(base(p)); w.wrong.push([p, twice(homes(d)[0] + '/' + base(p))]); return false; }); };
    const words = new Map(tops.map(s => [s, own(s.at)])), first = s => this.about(s.at) || (s.at ? s.at + '/' : '') + 'about.toml';
    const need = [...new Set([...tomls, ...[...words.values()].flat()])].filter(p => !T.has(p)); let n = 0;
    await pool(need, AT_ONCE, async p => { T.set(p, await this.toml(p)); this.say(`${++n} of ${need.length} KindFoldMap files …`); });
    this.say('reading the libraries …');
    this.lists = new Map();                                // as they stand in the files. One that is new with the proposal is taken for proposed from the start, or the next reading would lose it
    for (const s of tops) { const a = first(s), d = T.get(a); if (!d) continue; if (!this.changes.has(a)) { this.lists.set(a, isTable(d.uses) ? d.uses : null); continue; } if (this.was?.has(a)) { this.lists.set(a, this.was.get(a)); continue; }
      let u = null; try { u = toml(await this.stored(a)).uses; } catch { /* it can't be read: it has none */ } u = isTable(u) ? u : null; this.lists.set(a, u); const now = isTable(d.uses) ? d.uses : null; if (!this.asked.has(a) && JSON.stringify(u) !== JSON.stringify(now)) this.asked.set(a, now); }
    for (const a of this.changes.keys()) if (this.lists.has(a) && T.get(a)) { const u = this.lists.get(a); if (u) T.get(a).uses = u; else delete T.get(a).uses; }
    for (const [a, u] of this.asked) if (T.get(a)) { if (u) T.get(a).uses = u; else delete T.get(a).uses; }                                                                       // as they are proposed
    const packed = shape(this.packed ??= forms || await words_of_ours(), w.wrong);
    const library = this.library ??= libraries(this.files, p => this.sizes.has(p), p => this.text(p), this.hub);
    // a repository inside this one names its libraries from where it lies by itself, not from here
    const within = this.within ??= new Map(), home = d => { for (let p = d; p; p = dirOf(p)) if (this.subs.get(p)?.open) { if (!within.has(p)) { const f = this.subs.get(p).open, pre = p + '/'; within.set(p, libraries(f, q => this.sizes.has(pre + q), q => this.text(pre + q), this.hub)); } return [within.get(p), d.slice(p.length + 1), p]; } return [library, d, '']; };
    // a library from elsewhere: may it be asked for? name: how it is called here, in a repository inside with the place of that one before it
    const elsewhere = to => to.repo || to.path.startsWith('..'), called = (to, sub) => `${sub && !to.repo ? sub + ': ' : ''}${written(to)}`, asks = (to, sub) => { const k = called(to, sub); if (gate && !gate.asks(k)) return false; this.reached.add(k); return true; }, runs = (file, code) => { if (gate) code = gate.runs(file, code); if (code !== undefined) this.programs.set(file, code); return code; };
    // a library on a list that has to wait: what stood there under this name without the proposal stays
    if (gate) for (const s of tops) { const a = first(s), d = T.get(a), [, path, sub] = home(s.at), was = gate.before.T.get(a)?.uses; if (!isTable(d?.uses)) continue; const u = d.uses = Object.assign(table(), d.uses); for (const n of Object.keys(u)) { let to; try { to = step({ repo: '', version: '', path }, place(u[n])); } catch { continue; } if (!elsewhere(to) || gate.asks(called(to, sub))) continue; if (isTable(was) && n in was) u[n] = was[n]; else delete u[n]; } }
    await Promise.all(tops.map(async s => {
      const a = first(s), uses = T.get(a)?.uses, mine = table(); s.form = n => words.get(s).find(p => base(p) === n + '.toml') || `${s.at ? s.at + '/' : ''}forms/${n}.toml`;
      for (const p of words.get(s)) {
        const d = T.get(p); if (!d) continue; if (base(p).includes(':')) { w.wrong.push([p, 'has a colon in its name; that stands between a library and its form']); continue; }
        const n = base(p).slice(0, -5), code = p.slice(0, -5) + '.js'; mine[n] = shaped(d, FORM, p, w.wrong); if (d.is === 'shape') { delete mine[n].code; const c = this.sizes.has(code) ? runs(code, await this.words(code)) : undefined; if (c !== undefined) mine[n].code = c; }      // a program stands in a file of its own, never in the form
      }
      const [all, path, sub] = home(s.at), its = async (to, from) => {
        if (elsewhere(to)) { if (!elsewhere(from) && !asks(to, sub)) throw new Error('waits: a link brought it, and it is fetched only when you load it'); return all(to); }      // a library that is let in may use others
        const o = await all(to), forms = Object.assign(table(), o.forms); for (const f in forms) if (forms[f]?.code !== undefined) { const file = [sub, to.path, `forms/${f}.js`].filter(Boolean).join('/'), code = runs(file, forms[f].code); forms[f] = Object.assign(table(), forms[f]); if (code === undefined) delete forms[f].code; else forms[f].code = code; } return { ...o, forms };
      }, W = await Words.of(mine, packed, isTable(uses) ? uses : null, { repo: '', version: '', path }, its, (d, f) => shaped(d, FORM, f, w.wrong));
      for (const [L, M] of [[W.wrong, w.wrong], [W.remarks, w.remarks]]) for (const [n, x] of L) M.push([a, n ? `uses.${n} ${x}` : x]);
      for (const [at, L] of W.rounds) w.wrong.push([at ? a : s.form(L[0]), `${at ? `uses.${at} ` : ''}is like itself in a circle: ${[...L, L[0]].join(' → ')}`]);
      s.forms = new Forms(W);
    }));
    this.T = T; this.tops = tops;
    w.root = this.folder('', null);
    for (const s of tops) { s.by = new Map(); }
    const F = table(), md = []; for (const s of [...tops].reverse()) for (const k of ['kinds', 'links', 'views', 'shapes']) F[k] = Object.assign(F[k] || table(), s.forms[k]); w.forms = F;

    // the texts a concept is made of come at once: sentences and functions are found in them
    for (const x of w.nodes) if (x.concept && x.dir !== undefined) md.push(...x.md);
    n = 0; await pool(md, AT_ONCE, async p => { await this.words(p); if (++n % 25 === 0) this.say(`${n} of ${md.length} texts …`); });
    for (const x of w.nodes) if (x.concept && x.dir !== undefined) for (const p of x.md) x.texts.push([base(p), await this.words(p)]);
    await this.patterns();
    for (const x of [...w.nodes]) if (x.concept && x.dir !== undefined) { this.find(x); this.order(x); if (!x.says) x.says = firstOf(x.texts[0]?.[1] || ''); }
    for (const x of w.nodes) if (x.concept) for (const key of new Set([x.key, ...(x.of ? [x.key.split('.')[0]] : [])])) { const B = x.scope.by, k = B.get(key); if (k) k.push(x); else B.set(key, [x]); }              // add.py is found as add, too
    for (const x of [...w.nodes]) if (x.concept) this.ends(x); await this.versions(); this.edges();
    // why a box looks plain: its kind, or its way of drawing, means nothing here. Each such word once
    const lost = new Map(); for (const x of w.nodes) if (x.concept && x.draw.shape && !x.shape) { const k = `${x.scope.at}\n${x.draw.shape}`; if (!lost.has(k)) { lost.set(k, 1); const L = x.scope.forms.words.several(x.draw.shape), D = x.scope.forms.all[x.scope.forms.words.called(x.draw.shape)]; w.wrong.push([x.file || x.path, 'is shown as a plain box: ' + (L.length ? `the way of drawing "${x.draw.shape}" comes from ${L.join(' and from ')}; write ${L.map(a => `${a}:${x.draw.shape}`).join(' or ')}` : D?.is === 'shape' ? `the way of drawing "${x.draw.shape}" has no ${x.draw.shape.split(':').pop()}.js beside it` : `no way of drawing is called "${x.draw.shape}", neither in forms/ nor in a library on the list`)]); } }
    const odd = new Map(); for (const x of w.nodes) if (x.concept && 'is' in x.data && !(x.kind in x.scope.forms.kinds)) { const k = `${x.scope.at}\n${x.kind}`; if (!odd.has(k)) odd.set(k, []); odd.get(k).push(x); }
    for (const [x, ...more] of odd.values()) { const L = x.scope.forms.words.several(x.kind); w.wrong.push([x.file || x.path, `looks plain${more.length ? `, and ${more.length} more` : ''}: ` + (L.length ? `"${x.kind}" comes from ${L.join(' and from ')}; write ${L.map(a => `${a}:${x.kind}`).join(' or ')}, or take it from one alone` : `no form is called "${x.kind}", neither in forms/ nor in a library on the list ([uses] in the first about.toml)`)]); }
    await this.account();
    // the opened folder says its sentence at once
    if (!w.root.says) { const r = w.root.readme; if (r) w.root.says = firstOf(await this.words(r)); }
    w.lost = w.nodes.flatMap(x => (x.lost || []).map(l => [x, l])); w.fill = () => this.fill();
    this.say(''); return w;
  }

  /** an organisation: what GitHub says about each repository, and a line from one that has a library on its list to the repository, and there to the folder, that it comes from. Only what is opened can tell its list */
  async account() {
    if (!this.files.owner) return; const w = this.world, by = new Map(); w.root.says = this.files.says; w.root.kids.sort((a, b) => a.path.toLowerCase() < b.path.toLowerCase() ? -1 : 1);      // by name, opened or not: so each keeps its colour
    for (const u of this.subs.values()) if (u.repo) { by.set(u.repo.toLowerCase(), u); const n = u.open && this.at.get(u.path); if (n) n.says = marked(u) + (n.says || u.says || (n.readme ? firstOf(await this.words(n.readme)) : '')); }
    for (const s of this.tops) {
      let u; for (let p = s.at; p && !u; p = dirOf(p)) if (this.subs.get(p)?.repo) u = this.subs.get(p); const L = u && this.T.get(this.about(s.at))?.uses; if (!isTable(L)) continue;
      for (const v of Object.values(L)) { let to; try { to = step({ repo: u.repo, version: '', path: s.at.slice(u.path.length + 1) }, place(v)); } catch { continue; }
        const t = by.get(to.repo.toLowerCase()); if (!t || t === u) continue; const p = `${t.path}/${to.path}`; this.link(this.at.get(s.at), 'uses', to.path && this.at.has(p) ? p : t.path); }
    }
  }

  folder(d, up) {
    const x = this.dirs.get(d), s = x.scope, w = this.world, name = d ? base(d) : this.files.name, n = new Node(w, d, name, 'folder', up); this.at.set(d, n); n.dir = d; if (this.subs.has(d)) n.sub = this.subs.get(d);
    n.md = x.files.filter(f => f.endsWith('.md')).sort((a, b) => (base(b) === 'README.md') - (base(a) === 'README.md')); const readme = x.files.find(f => /^readme(\.|$)/i.test(base(f)));
    if (readme) n.readme = readme;
    if (!readme) { n.got = true; n.loading = Promise.resolve(n); }                          // nothing to fetch: its boxes are the whole of it
    const mine = new Map(), told = new Map(), folders = [], rest = [], pre = d ? d + '/' : '', used = this.used ??= new Set();
    if (s) {
      const a = this.about(d), data = this.T.get(a), H = this.inside(d), open = pre + 'about.toml';
      if (a) used.add(a); if (a && a !== open && this.sizes.has(open)) w.wrong.push([open, twice(a)]);
      for (const p of H) if (base(p) !== 'about.toml') {                 // told: the files that the hidden folder speaks about
        const f = base(p).slice(0, -5); if (this.sizes.has(pre + f)) told.set(pre + f, p);
        else if (!this.files.cut) w.wrong.push([p, x.dirs.has(pre + f) ? `speaks about "${f}", and that is a folder: a folder speaks for itself, in ${f}/${HOME}/about.toml` : `speaks about a file "${f}", and none lies beside ${HOME}${near(f, x.files.map(base))}`]);
      }
      if (d !== '' || a || H.length || x.files.some(f => f.endsWith('.toml') && this.T.get(f) && 'is' in this.T.get(f))) this.concept(n, s, shaped(data || table(), SHAPE, a, w.wrong), name);
      if (a) { n.file = a; n.got = false; n.loading = null; }
    }
    const last = [], names = [...[...x.dirs].map(p => [p, true]), ...x.files.map(p => [p, false])].sort((a, b) => a[0] < b[0] ? -1 : 1);
    for (const [p, isDir] of names) {
      if (isDir) { if (base(p) === HOME && s) { last.push(p); continue; } const k = this.folder(p, n); (this.dirs.get(p).scope === s && s ? n.kids : folders).push(k); continue; }
      if (n.concept && p.endsWith('.toml') && base(p) !== 'about.toml') {
        const k = this.T.get(p);
        if (k && 'is' in shaped(k, SHAPE, p, w.wrong)) {
          const key = base(p).slice(0, -5), B = told.has(p) ? [p] : x.files.filter(q => base(q).split('.')[0] === key && isBody(base(q)));
          if (B.length && B.every(q => told.has(q))) { w.wrong.push([p, twice(B.map(q => told.get(q)).join(', '))]); rest.push(p); continue; }
          const c = new Node(w, p, key, '', n); c.file = p; c.size = this.sizes.get(p); this.concept(c, s, k, key); this.at.set(p, c); n.kids.push(c); mine.set(key, c); continue;
        }
      }
      if (p !== n.file && !used.has(p)) rest.push(p);
    }
    const spoken = new Map(); for (const [f, p] of told) {               // a file that is spoken about lies in the box of its description, as add.py lies in that of add.toml
      const k = this.T.get(p); if (!k) continue; const c = new Node(w, p, base(f), '', n); c.file = p; c.of = f; c.size = this.sizes.get(p); used.add(p);
      this.concept(c, s, shaped(k, SHAPE, p, w.wrong), base(f)); if (!('name' in c.data)) c.name = base(f); this.at.set(p, c); n.kids.push(c); spoken.set(f, c);
    }
    // of the hidden folder itself a box shows only what is not said by another box already: the forms, or what could not be read
    for (const p of last) { const left = q => this.dirs.get(q).files.some(f => !used.has(f)) || [...this.dirs.get(q).dirs].some(left); if (left(p)) folders.push(this.folder(p, n)); }
    for (const p of this.files.left) if (dirOf(p) === d) { const k = new Node(w, p, base(p), 'folder', n); k.says = 'Made by programs: not opened here.'; k.closed = k.got = true; k.loading = Promise.resolve(k); folders.push(k); this.at.set(p, k); }
    for (const u of this.subs.values()) if (!u.open && dirOf(u.path) === d) { const k = new Node(w, u.path, base(u.path), 'folder', n); k.sub = u; k.says = u.repo ? marked(u) + (u.says || (u.why ? '' : 'Not opened yet.')) + (u.why ? ` Could not be opened: ${u.why}.` : '') : u.why ? `Another repository, not opened: ${closed_why(u.why)}.` : 'Another repository, not opened yet.'; k.closed = k.got = true; k.loading = Promise.resolve(k); folders.push(k); this.at.set(u.path, k); }
    const F = [];
    for (const p of rest) {
      const f = base(p), body = spoken.get(p) || isBody(f) && mine.get(f.split('.')[0]), up = body || n, k = new Node(w, p, f, 'file', up);
      k.file = p; k.size = this.sizes.get(p); this.at.set(p, k); if (body) body.kids.push(k); else F.push(k);
    }
    n.after = [...folders, ...F]; if (!n.concept) { n.kids = [...n.kids, ...n.after]; }
    n.size = n.kids.concat(n.concept ? n.after : []).reduce((a, k) => a + k.size, n.file ? this.sizes.get(n.file) : 0); return n;
  }

  concept(n, scope, data, key) {
    // library: where its kind comes from; '' = own, or of the language. A kind and a link stand under the names they have here: "doing:needs" is needs, if no other library has one
    const W = scope.forms.words, c = m => typeof m === 'string' && m.includes(':') ? W.called(m) : m, link = v => Array.isArray(v) ? v.map(link) : isTable(v) ? table(Object.fromEntries(Object.entries(v).map(([m, y]) => [c(m), y]))) : v;
    if (Object.keys(data).some(m => c(m) in scope.forms.links)) data = table(Object.fromEntries(Object.entries(data).map(([m, v]) => c(m) in scope.forms.links ? [c(m), link(v)] : [m, v])));
    n.concept = true; n.scope = scope; n.key = key; n.data = data; n.kind = W.called(data.is ?? 'thing'); n.library = W.source[n.kind] || ''; n.name = data.name ?? plain(key);
    const k = scope.forms.kinds[n.kind]; n.colour = k?.draw?.colour; n.lay = LAY[data.draw?.kids ?? k?.draw?.kids]; n.draw = { ...k?.draw, ...data.draw }; const D = n.draw.shape && scope.forms.all[c(n.draw.shape)]; n.shape = D?.is === 'shape' && D.code ? { name: c(n.draw.shape), code: D.code, library: W.source[c(n.draw.shape)] } : undefined; n.says = typeof data.promise === 'string' ? data.promise : typeof data.says === 'string' ? data.says : '';
  }
  /** what the forms look for in the texts, all at once: concept → kind → its finds in each text */
  async patterns() {
    this.finds = new Map(); const f = finder();
    for (const s of this.tops) for (const [n, k] of Object.entries(s.forms.kinds)) {
      const w = k.found; if (!w?.pattern) continue;
      const source = w.pattern.replace(/\(\?P</g, '(?<').replace(/\(\?P=(\w+)\)/g, '\\k<$1>'); if (!source.includes('(?<name>')) continue;
      const L = this.world.nodes.filter(c => c.concept && c.scope === s && s.forms.isA(c.kind, w.of)).flatMap(c => c.texts.filter(([f]) => !w.in || w.in.includes(f)).map(([f, t]) => [c, f, t])); if (!L.length) continue;
      try { const found = await f.seek(source, L.map(x => x[2])); L.forEach(([c, f, t], i) => { if (!this.finds.has(c)) this.finds.set(c, []); this.finds.get(c).push([n, f, t, found[i]]); }); }
      catch (x) { this.world.wrong.push([n in s.forms.words.first.forms ? s.form(n) : `${n} from ${s.forms.words.source[n]}`, 'its pattern ' + x.message]); }
    }
    f.end();
  }
  find(c) {
    for (const [n, f, t, M] of this.finds.get(c) || []) M.forEach((m, i) => {
      const g = table(); for (const [a, b] of Object.entries(m.groups)) if (b) g[a] = b.trim(); if (!('name' in g)) return;
      const body = t.slice(m.end, M[i + 1]?.at), head = t.slice(m.at, m.end), x = new Node(this.world, `${c.path}/${f}#${g.name}`, g.name, n, c);
      this.concept(x, c.scope, Object.assign(table({ is: n }), g, { _body: body, order: 500 }), g.name); x.name = g.name; x.found = true; x.file = c.md.find(p => base(p) === f); x.size = head.length + body.length; x.texts = [[f, head + body]]; x.got = true; x.loading = Promise.resolve(x); c.kids.push(x);
    });
  }
  order(n) {
    const o = k => k.data.order ?? 999, l = k => k.found ? '' : k.name.toLowerCase();
    n.kids.sort((a, b) => o(a) - o(b) || (l(a) < l(b) ? -1 : l(a) > l(b) ? 1 : 0)); n.kids.push(...n.after);
  }

  // ---- links ----
  above(c) { const L = []; for (let u = c.up; u; u = u.up) L.push(u); return L; }
  whom(name, c, by = c.scope.by) {
    const up = name.split('/'), key = up.pop(), L = (by.get(key) || []).filter(k => { if (k === c) return false; for (const n of [...up].reverse()) { k = k.up; if (!k?.concept || k.key !== n) return false; } return true; });
    if (L.length < 2) return L[0] || null;
    const A = [c, ...this.above(c)], far = k => { const U = this.above(k), i = A.findIndex(a => a === k || U.includes(a)); return i < 0 ? 999 : i; }, S = L.map(k => [far(k), k]).sort((a, b) => a[0] - b[0]);
    return S[0][0] < S[1][0] ? S[0][1] : null;
  }
  /** which repository each one in here is: [{repo: owner/name or '', path, open}], the opened one first */
  async whose() {
    const top = { repo: /^github:([\w-]+\/[\w.-]+?)(?:@|\/tree\/|$)/.exec(this.files.at || '')?.[1] || this.files.origin || '', path: '', open: true }, L = this.repos = [top], told = new Map();
    for (const s of [...this.subs.values()].sort((a, b) => a.path.length - b.path.length)) {
      const up = this.home(s.path), pre = up.path ? up.path + '/' : ''; let repo = s.repo || (s.open && /^github:([\w-]+\/[\w.-]+?)(?:@|\/tree\/|$)/.exec(s.open.at || '')?.[1]);
      if (!repo) { if (!told.has(up)) told.set(up, this.sizes.has(pre + '.gitmodules') ? modules(await this.text(pre + '.gitmodules').catch(() => '')) : new Map()); const url = told.get(up).get(s.path.slice(pre.length)); repo = url && repoAt(url, up.repo) || s.open?.origin || ''; }
      L.push({ repo, path: s.path, open: !!s.open });
    }
  }
  /** the repository around a place in here */
  home(p) { return this.repos.filter(r => r.open && (r.path === '' || p === r.path || p.startsWith(r.path + '/'))).pop(); }
  /** where a link leads that names a box in another repository: {to, lack: why not to the box itself}. Is that repository not in here, a box at the edge of c's own project stands for it */
  over({ repo, name }, c, own) {
    if (same(repo, own.repo)) { const root = this.at.get(own.path); return { to: name ? this.whom(name, c, this.tops.find(s => s.at === own.path)?.by || new Map()) : root === c ? null : root }; }
    const P = [c, ...this.above(c)].map(n => n.dir).filter(d => d !== undefined), far = r => { const i = P.findIndex(d => d === '' || r.path === d || r.path.startsWith(d + '/')); return i < 0 ? 999 : i; }, r = this.repos.filter(r => same(r.repo, repo) && this.at.has(r.path)).sort((a, b) => b.open - a.open || far(a) - far(b) || (a.path < b.path ? -1 : 1))[0];
    if (!r) return { to: this.edge(repo, c.scope) }; const to = this.at.get(r.path); if (!r.open || !name) return { to };
    const by = this.tops.find(s => s.at === r.path)?.by, box = by && this.whom(name, c, by); if (box) return { to: box, box: true };
    return { to, lack: by?.get(name.split('/').pop())?.length > 1 ? `that name stands there more than once; write parent/${name.split('/').pop()} behind the //` : 'nothing there is called so' };
  }
  edge(repo, scope) {
    const up = this.at.get(scope.at), path = `${scope.at}//${repo}`; let k = up.kids.find(k => k.border && same(k.border, repo)); if (k?.border.startsWith('./')) k.border = repo;      // written once with its owner, once without: one box
    if (!k) { k = new Node(this.world, path, repo.split('/')[1], 'another repository', up); k.border = repo; k.closed = k.got = true; k.loading = Promise.resolve(k); k.colour = '#55555f'; up.kids.push(k); this.at.set(path, k); } return k;
  }
  /** what a box at the edge says: who in here is tied to whom out there, by which word */
  edges() {
    const E = new Map(); for (const n of this.world.nodes) for (const l of n.links) if (l.to.border) { const M = E.get(l.to) || new Map(), S = M.get(l.name) || new Set(); S.add(plain(l.there.split('/').pop() || 'it')); M.set(l.name, S); E.set(l.to, M); }
    for (const [k, M] of E) k.says = [...M].map(([n, S]) => `${plain(n)} ${[...S].join(', ')}`).join('; ');
  }
  ends(c) {
    const links = c.scope.forms.links, own = this.home(c.scope.at), out = (n, name, says, want, said) => { const l = links[n], o = outside(name, own.repo), web = page(name), F = o ? this.over(o, c, own) : { to: web && name.startsWith('https://') ? null : this.whom(name, c) }, to = F.to, there = o && !F.box && to && !same(o.repo, own.repo) ? o.name : undefined;
      if (web && !to) { if (web.url) (c.pages ??= []).push({ name: n, url: web.url, host: web.host, says, colour: l.draw?.colour || '#16161a' }); else this.world.wrong.push([c.file || c.path, `${plain(n)} "${name}" ${web.no}`]); return; }      // a page on the web is no box: a sign on the box that names it (draw.js)
      if (F.lack) this.world.wrong.push([c.file || c.path, `${plain(n)} "${name}": ${F.lack}`]); if (there) says = plain(there) + (says ? ': ' + says : ''); if (to) c.links.push({ name: n, to, says, ...(there !== undefined && { there }), colour: l.draw?.colour || '#16161a', dashed: l.draw?.line === 'dashed', together: l.draw?.together, written: name, said }); if (to && want) (this.wants ??= []).push({ want, link: c.links.at(-1), lack: F.lack, own, says }); else if (!to) (c.lost ??= []).push({ name: n, as: name }); };
    for (const n in links) for (const x of listed(c.data[n])) {
      const d = isTable(x) ? x : table({ to: x }), to = String(d.to ?? ''); let want = d.built_for; if (want !== undefined && !(typeof want === 'string' && want.trim())) { this.world.wrong.push([c.file || c.path, `${plain(n)}: built_for has to be text, in quotes: a version, a tag or a commit, such as "1.2"`]); want = undefined; }
      out(n, to, Object.entries(d).filter(([k]) => k !== 'to' && k !== 'built_for').map(([k, v]) => `${plain(k)}: ${listed(v).map(y => isTable(y) ? JSON.stringify(y) : y).join(', ')}`).join('; '), want, d);                                                                                     // said: the entry as it stands in the file, for whoever wants its parts apart
      for (const m in d) if (m in links && m !== 'to') for (const y of listed(d[m])) out(m, String(y), 'with: ' + to, undefined, table({ with: to }));
    }
  }
  /** what each link was built for, and what its other end is now: link.built = {want, now?, fits, why?, at?: the box where the newer version stands}, and the sentence stands first in link.says. The tags of a repository are asked for once, and only when nothing else says it */
  async versions() {
    const T = new Map(), nearest = n => { for (; n; n = n.up) { if (typeof n.data?.version === 'string' && n.data.version) return n; if (n.sub || n.path === '') return; } };
    await Promise.all((this.wants || []).map(async ({ want, link: l, lack }) => {
      const r = !l.to.border && (this.repos.find(r => r.path === l.to.path && !r.open) || this.home(l.to.path)); let R;
      if (l.to.border) R = { fits: null, why: 'that repository is not in here' }; else if (lack) R = { fits: null, why: lack }; else {
        const f = r.path ? this.subs.get(r.path) : null, F = r.path ? f.open : this.files, says = F && nearest(l.to), is = { said: says?.data.version, stands: F ? F.stands : f.id, tags: null, lack: !F ? 'that repository is not opened' : '' };
        if (F && asks(want, is)) { if (!T.has(r)) T.set(r, F.tags ? F.tags().catch(() => null) : Promise.resolve(null)); is.tags = await T.get(r); } R = fits(want, is);
        if (R.fits === false) R.at = says && R.now === is.said ? says : this.world.nodes.find(n => n.path === r.path) || l.to;
      }
      l.built = { want, ...R }; l.says = told(want, R, R.at && R.at !== l.to ? R.at.name : '') + (l.says ? '; ' + l.says : '');
    }));
  }
  link(from, name, p, says = '') { const to = this.at.get(p), f = to?.file && to.kind === 'folder' ? to : to; if (f && f !== from && !from.links.some(l => l.to === f && l.name === name)) from.links.push({ name, to: f, says, colour: FOUND[name], dashed: true, found: true }); }
  ending(x) {
    if (!this.names) { this.names = new Map(); for (const p of this.sizes.keys()) { const b = base(p); if (!this.names.has(b)) this.names.set(b, []); this.names.get(b).push(p); } }
    return (this.names.get(base(x)) || []).filter(p => p === x || p.endsWith('/' + x));
  }

  // ---- what comes later ----
  /** what a name in an import stands for, where it is no path: asked for when the first file wants to know */
  far() { return this.named ??= Promise.all(naming([...this.sizes.keys()]).map(async p => [p, await this.text(p).catch(() => '')])).then(packages); }
  async load(n) {
    if (n.dir !== undefined) {
      const p = n.readme; if (n.concept || !p) { if (n.file) n.texts.push([base(n.file), await this.words(n.file)]); n.got = true; for (const q of n.concept ? n.md : []) this.told(n, q, await this.words(q)); return n; }
      const t = await this.words(p); n.texts = [[base(p), t]]; n.says ||= firstOf(t); this.told(n, p, t); n.got = true; return n;
    }
    const p = n.file;
    if (this.files.bytes && !n.concept && pictured(p, n.size)) { try { n.picture = this.pictures.get(p) || await picture(new Uint8Array(await this.files.bytes(p)), p); this.pictures.set(p, n.picture); } catch (x) { n.says ||= /^(A|Not a) picture/.test(x.message) ? x.message : 'A picture that can’t be shown.'; } }
    if (!readable(p)) { if (!n.picture) n.says ||= 'A file that is no text.'; n.got = true; return n; }
    if (n.size > BIG && !n.asked) { n.says ||= 'A big file: open it to read it.'; n.loading = null; n.asked = true; return n; }
    let t; try { t = lf(await this.text(p)); } catch (e) { n.says ||= e.message === 'is not UTF-8 text' ? 'A file that is no text.' : ''; n.got = true; if (!n.says) { n.loading = null; n.got = false; throw e; } return n; }
    n.texts = [[base(p), t]]; if (n.concept) { n.got = true; return n; }
    const used = async (lang, t) => { const far = lang === 'javascript' ? await this.far() : null; n.uses = imports(t, p, q => this.sizes.has(q), x => this.ending(x), far ? x => far(x, p) : undefined); for (const q of n.uses) this.link(n, 'imports', q, far && /(^|\/)package\.json$/.test(q) && !t.includes('package.json') ? 'the package is known, the file in it isn’t' : ''); };
    if (isMarkdown(p)) { n.says ||= firstOf(t); this.told(n, p, t); if (/\.mdx$/i.test(p)) await used('javascript', t.replace(/^[ \t]{0,40}(```|~~~)[\s\S]*?^[ \t]{0,40}\1.*$/gm, '')); }
    else {
      const lang = language(p), L = t.split('\n'); n.says ||= lang || /\.(ya?ml|toml|cfg|ini|conf|css|sql|proto|tf|nix|make|mk)$|(^|\/)(Makefile|Dockerfile|Containerfile)$/i.test(p) ? headOf(L, lang) : '';
      if (lang) {
        const twice = new Map(), add = (x, up, at) => { const id = at + x.name, c = (twice.get(id) || 0) + 1; twice.set(id, c); const k = new Node(this.world, `${p}#${id}${c > 1 ? '~' + c : ''}`, x.name, x.kind, up); k.file = p; k.says = x.says; k.bases = x.bases; k.from = x.from + 1; k.to = x.to + 1; const b = L.slice(x.from, x.to + 1).join('\n'); k.size = b.length; k.texts = [[`${base(p)}, line ${k.from}`, b]]; k.got = true; k.loading = Promise.resolve(k); up.kids.push(k); for (const y of around(x.kids, L, x.from, x.to)) add(y, k, id + '.'); };
        for (const x of around(pieces(t, p), L, 0, L.length - 1)) add(x, n, '');
        await used(lang, t);
      }
    }
    if (!isMarkdown(p)) for (const q of names(t, p, q => this.at.has(q))) if (!n.links.some(l => l.to === this.at.get(q))) this.link(n, 'names', q);
    n.got = true; if (this.filled) this.bases([n]); return n;
  }
  /** what can be said only when the files around are read, too. extends: a class and the one it is made from, only where that one can be seen from there: in the
      same file, or at the top of a file this one imports, or one step further for a package that passes it on. tests: see tested() */
  bases(L) {
    const within = function* (n) { for (const k of n.kids) { yield k; yield* within(k); } }, top = (p, b) => this.at.get(p)?.kids.find(k => k.kind === 'class' && !k.concept && k.name === b), only = P => [...new Set(P.filter(Boolean))];
    for (const n of L) if (n.kind === 'file' && n.uses) {
      const one = n.uses, two = only(one.flatMap(p => this.at.get(p)?.uses || [])), about = tested(n.file, x => this.ending(x), new Set(one)); if (about) this.link(n, 'tests', about);
      for (const k of within(n)) for (const w of k.bases || []) {
        const b = w.split(/\.|::/).pop(), near = () => { for (let u = k.up; u; u = u.up) { const x = u.kids.find(x => x !== k && x.kind === 'class' && x.name === b); if (x) return [x]; if (u === n) return []; } return []; };
        const F = [w === b ? near() : [], only(one.map(p => top(p, b))), only(two.map(p => top(p, b)))].find(x => x.length);
        if (F?.length === 1 && F[0] !== k && !k.links.some(l => l.to === F[0])) k.links.push({ name: 'extends', to: F[0], says: '', colour: FOUND.extends, dashed: true, found: true });
      }
    }
  }
  told(n, p, t) { for (const q of mentions(t, p, q => this.at.has(q), x => this.ending(x))) this.link(n, 'mentions', q); }

  /** how many of the files that can be read have been read */
  told_read() { let all = 0, read = 0, big = 0; for (const n of this.world.nodes) if (n.file && n.dir === undefined && !n.path.includes('#') && readable(n.file)) { if (n.got) read++; else if (n.size > BIG) big++; all++; } return { read, all, big }; }
  /** fetches what is not here yet, the texts first that say what a folder is, then what the project is made of, then its tests and translations; a big repository stays partly unread until one comes near, or asks for more: then this is called again. The pictures come last: one takes as long as a hundred texts, and many at once hold the page */
  async fill() {
    const w = this.world, deep = n => n.path.split('/').length, drawn = n => !!pictured(n.file, n.size), F = w.nodes.filter(n => !n.got && n.dir !== undefined).sort((a, b) => deep(a) - deep(b)), C = w.nodes.filter(n => !n.got && n.dir === undefined && readable(n.file) && n.size <= BIG).map(n => [n, beside(n.file), language(n.file) ? 0 : isMarkdown(n.file) ? 1 : 2, deep(n)]).sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[3] - b[3]);
    let bytes = 0, left = 0, many = 0; const L = []; for (const n of F) { const cost = n.readme || n.file ? 1 : 0; if (many + cost > FILL.files) continue; many += cost; L.push(n); }      // a folder without words asks nobody for anything
    for (const [n, aside, sort] of C) { const most = aside || sort ? FILL : SOURCE; if (many < most.files && bytes + n.size < most.bytes) { L.push(n); many++; bytes += n.size; } else left++; }
    const codes = L.filter(n => n.dir === undefined && (language(n.file) || /\.mdx$/i.test(n.file))).length; const first = this.filled === undefined; this.filled = false; if (first) this.likely = { imports: codes * 4, mentions: L.filter(n => n.dir === undefined && isMarkdown(n.file)).length * 4 }; await seen(); let n = 0, code = 0, round = ROUND; const one = async x => { await breath(); try { await x.load(); this.changed(x); if (x.uses && ++code === round) { round *= 3; if (first) this.share = codes / code; this.changed(null); } } catch (e) { w.wrong.push([x.path, e.message]); } if (++n % 25 === 0) this.say(`${n} of ${L.length} files read …`); };
    const later = n => n.dir === undefined && drawn(n); await pool(L.filter(n => !later(n)), AT_ONCE, one); await pool(L.filter(later), 2, one);
    this.filled = true; this.share = 1; this.likely = {}; this.bases(w.nodes); this.changed(null);
    this.say(''); return { read: L.length, left };
  }
}
function shape(texts, wrong) { return Object.fromEntries(Object.entries(texts).map(([n, t]) => [n, shaped(toml(t), FORM, `forms/${n}.toml`, wrong)])); }
