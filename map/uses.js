// The list of imports: [uses] in the first about.toml names libraries of forms, as code imports modules. The same rules as in kindfold/uses.py, which says more.
// A library is a folder with forms/ in it, open or hidden (home.js), whose about.toml says what it gives. Inside a library its own words hold.
import { publicFile } from './net.js';
import { HOME, about as told } from './home.js';
import { isTable, table, toml } from './toml.js';

const DEEP = 8, MANY = 60, FORMS_IN_ONE = 500, SIZE = 200000;
const ALIAS = /^[\w-]+$/, NAME = /^[\p{L}\p{N}][\p{L}\p{N}_ .-]{0,99}$/u, FIXED = /^(?:v?\d[\w.+-]*|[0-9a-f]{40})$/, dots = s => /^\.+$/.test(s), quoted = L => L.join(' and ');
const names = x => Array.isArray(x) && x.every(y => typeof y === 'string');

/** where a library lies, seen from a folder: {repo, version, path}; repo '' is the opened one, and there a path may begin with .. once: the folder beside it */
export function step(at, written) {
  if (written === '.' || written === '..' || /^\.\.?\//.test(written)) {
    const L = at.path ? at.path.split('/') : [];
    for (const x of written.split('/')) { if (x === '' || x === '.') continue; if (x !== '..' || !L.length || L[L.length - 1] === '..') L.push(x); else L.pop(); }
    if (L[0] !== '..') return { ...at, path: L.join('/') };
    if (L.length < 2 || L[1] === '..') throw new Error(`"${written}" leads further away than the folder beside this repository`);
    return at.repo ? beside(at.repo, L.join('/')) : { repo: '', version: '', path: L.join('/') };
  }
  const m = /^([\w-]+)\/([\w.-]+)((?:\/[\p{L}\p{N}_. -]+)*)(?:@([\w.+-]+))?$/u.exec(written);
  if (!m || dots(m[2]) || m[4] && dots(m[4]) || m[3].split('/').some(dots)) throw new Error('write owner/repository/folder@version, or a path that begins with ./ or ../');
  return { repo: moved(`${m[1]}/${m[2].replace(/\.git$/, '')}`), version: m[4] || '', path: m[3].slice(1) };
}
/** ../kindfold-library/ideas, on GitHub: the repository beside this one, of the same owner */
export function beside(repo, path) {
  const [, name, ...rest] = path.split('/'); if (!/^[\w.-]+$/.test(name) || dots(name)) throw new Error(`"${name}" is no name of a repository`);
  return { repo: moved(`${repo.split('/')[0]}/${name}`), version: '', path: rest.join('/') };
}
/** our own libraries lived under another owner before; the old address and the new one are the same library, not two */
export const moved = repo => repo.replace(/^YoraiLeviAIAgentBot(?=\/kindfold-(?:library|example)$)/i, 'KindFoldMap').replace(/^YoraiLeviAIAgentBot\/kindfold$/i, 'KindFoldMap/kindfoldmap');
/** a place as one line */
export const written = p => p.repo ? p.repo + (p.path && '/' + p.path) + (p.version && '@' + p.version) : p.path || '.';

function listed(uses, wrong) {
  const out = [];
  for (const [n, v] of Object.entries(uses)) {
    const d = typeof v === 'string' ? table({ from: v }) : v;
    if (!ALIAS.test(n)) wrong(n, 'the name of a library is made of letters, digits, - and _');
    else if (!isTable(d) || typeof d.from !== 'string' || ['take', 'leave'].some(k => k in d && !names(d[k])) || 'take' in d && 'leave' in d || Object.keys(d).some(k => !['from', 'take', 'leave'].includes(k)))
      wrong(n, 'is written "owner/repository/folder@version", or {from = "...", take = ["..."]}, or leave = ["..."] in place of take');
    else out.push([n, d.from, d.take || null, d.leave || []]);
  }
  return out;
}

const gives = (u, n, f) => { const { lib, take, leave } = u.uses.get(n); return f in lib.forms && (!take || take.includes(f)) && !leave.includes(f); };

/** the forms of a folder and of everything on its list. all: by the name each has here; open: those one can write; called(): what a written name means.
    texts(place, the place of the library that names it) → Promise of {uses, forms: {name: a table, or null if it isn't there}}, or an Error that says why not */
export class Words {
  static async of(own, packed, uses, place, texts, shape) {
    const w = new Words(); w.wrong = []; w.absent = []; w.remarks = []; w.packed = packed; w.first = { at: '', forms: Object.assign(table(), packed, own), uses: new Map() };
    const libs = new Map([[written(place), w.first]]), todo = uses ? [[w.first, place, uses, 0]] : [];
    while (todo.length) {
      const [u, at, list, deep] = todo.shift(), path = n => u.at ? `${u.at}:${n}` : n, L = listed(list, (n, x) => w.wrong.push([path(n), x])), no = (a, x) => { w.wrong.push([a, x]); w.absent.push(a); };
      // asked for all at once, put in one after the other
      const got = new Map(); if (deep < DEEP) for (const [, from] of L.slice(0, MANY)) { try { const to = step(at, from), k = written(to); if (!libs.has(k) && !got.has(k)) { const p = texts(to, at); p.catch(() => { }); got.set(k, p); } } catch { } }
      for (const [n, from, take, leave] of L) {
        const a = path(n); let to; try { to = step(at, from); } catch (x) { no(a, x.message); continue; }
        const k = written(to); let lib = libs.get(k);
        if (!lib) {
          if (deep >= DEEP || libs.size > MANY) { no(a, `is one library too many: at most ${MANY}, and ${DEEP} inside each other`); continue; }
          let o; try { o = await (got.get(k) || texts(to, at)); } catch (x) { no(a, x.message); continue; }
          for (const f of Object.keys(o.forms).filter(f => f in packed).sort()) w.remarks.push([a, `has a form "${f}", and that word belongs to the language itself: it is not taken`]);
          for (const f in o.forms) if (!o.forms[f]) w.wrong.push([a, `says that it gives "${f}", and there is no forms/${f}.toml`]);
          const F = table(); for (const f in o.forms) if (o.forms[f] && !(f in packed)) {
            const d = shape(o.forms[f], `${a}: forms/${f}.toml`);
            if (d.is === 'technology') w.wrong.push([a, `has a technology, "${f}", and it is not taken: it names programs that kindfold try starts, so it has to lie in your own forms/`]); else F[f] = d;
          }
          libs.set(k, lib = { at: a, forms: F, uses: new Map() }); if (Object.keys(o.uses).length) todo.push([lib, to, o.uses, deep + 1]);
        }
        u.uses.set(n, { lib, take, leave });
        for (const f of [...(take || []), ...leave]) if (!(f in lib.forms)) w.wrong.push([a, `has no form "${f}"`]);
        if (to.repo && !deep && !FIXED.test(to.version)) w.remarks.push([a, (to.version ? `"${to.version}" may be a branch` : 'has no version') + ', so its words can change under you; a tag (@v1.0) or a whole commit stays']);
      }
    }
    const done = new Set(), circle = (u, way) => { if (way.includes(u)) { w.remarks.push([u.at || way[way.length - 1].at, 'uses, in the end, itself: a circle']); return; } if (done.has(u)) return; for (const { lib } of u.uses.values()) circle(lib, [...way, u]); done.add(u); }; circle(w.first, []);
    w.all = table(); w.source = table(); for (const u of libs.values()) for (const n in u.forms) { const k = w.name(u, n); w.all[k] = w.told(u, u.forms[n]); w.source[k] = u.at; }
    w.rounds = []; const seen = new Set();                 // [library, names]: forms that are like each other in a circle
    for (let n of Object.keys(w.all).sort()) { const way = []; while (n in w.all && !seen.has(n) && !way.includes(n)) { way.push(n); n = w.all[n].like; } if (way.includes(n)) w.rounds.push([w.source[n], way.slice(way.indexOf(n))]); way.forEach(x => seen.add(x)); }
    w.open = new Set(Object.keys(w.first.forms)); for (const [a, { lib }] of w.first.uses) for (const f in lib.forms) if (gives(w.first, a, f)) w.open.add(w.name(lib, f));
    for (const f of new Set([...w.first.uses.values()].flatMap(x => Object.keys(x.lib.forms)))) { const L = w.several(f); if (L.length) w.remarks.push([L[0], `has a form "${f}", and ${quoted(L.slice(1))} has one, too: write ${L.map(a => `${a}:${f}`).join(' or ')}, or take it from one alone`]); }
    return w;
  }
  /** [library, form] that a name means in u; null: nothing; {several}: the libraries that have it */
  where(u, n) {
    const i = n.indexOf(':'); if (i >= 0) { const a = n.slice(0, i), b = n.slice(i + 1); return u.uses.has(a) && b && gives(u, a, b) ? [u.uses.get(a).lib, b] : null; }
    if (n in u.forms) return [u, n];
    const L = [], seen = new Set(); for (const [a, { lib }] of u.uses) if (!seen.has(lib) && gives(u, a, n)) { seen.add(lib); L.push(a); }
    if (L.length > 1) return { several: L }; if (L.length) return [u.uses.get(L[0]).lib, n];
    return n in this.packed ? [this.first, n] : null;
  }
  name(u, n) { if (u === this.first) return n; const w = this.where(this.first, n); return Array.isArray(w) && w[0] === u ? n : `${u.at}:${n}`; }
  /** a form with every name in it as it is called here */
  told(u, d) {
    const at = n => { const w = this.where(u, n); return Array.isArray(w) ? w : null; }, to = n => at(n) ? this.name(...at(n)) : u === this.first ? n : `${u.at}:${n}`, only = is => n => { const w = at(n); return w && w[0].forms[w[1]].is === is ? this.name(...w) : n; };
    const o = Object.assign(table(), d); for (const k of ['like', 'back']) if (o[k] && (k === 'like' || d.is === 'view')) o[k] = to(o[k]);
    for (const k of ['holds', 'to', 'of', 'shows', 'lines']) if (o[k]) o[k] = o[k].map(to); for (const k of ['must', 'drop', 'look']) if (o[k]) o[k] = o[k].map(only('link'));
    if (o.found?.of) o.found = Object.assign(table(), o.found, { of: o.found.of.map(to) }); if (o.draw?.shape) o.draw = Object.assign(table(), o.draw, { shape: only('shape')(o.draw.shape) });
    return o;
  }
  called(n) { const w = typeof n === 'string' && this.where(this.first, n); return Array.isArray(w) ? this.name(...w) : n; }
  several(n) { return this.where(this.first, n)?.several || []; }
}

/** what a library gives, out of its texts: read(path) → Promise of the text, or null if nothing lies there. none: what to say when it has no about.toml. Its forms are looked for first where its about.toml lies, hidden or open */
export async function given(read, none = 'is no library: there is no about.toml that says what it gives') {
  const get = async f => { const t = await read(f); if (t !== null && t.length > SIZE) throw new Error(`its ${f} is too big: more than ${SIZE / 1000} KB`); return t; };
  const parsed = (t, f) => { try { return toml(t); } catch (x) { throw new Error(`its ${f} cannot be read: ${x.message}`); } };
  const [hidden, open] = await Promise.all([get(`${HOME}/about.toml`), get('about.toml')]), about = hidden ?? open, places = hidden === null ? ['', `${HOME}/`] : [`${HOME}/`, '']; if (about === null) throw new Error(none);
  const form = async f => { for (const at of places) { const t = await get(`${at}forms/${f}`); if (t !== null) return t; } return null; };
  const d = parsed(about, 'about.toml'), g = d.gives; if (!names(g)) throw new Error('is no library: its about.toml doesn’t say gives = ["...", "..."], the names of its forms');
  if (g.length > FORMS_IN_ONE) throw new Error(`gives more than ${FORMS_IN_ONE} forms`);
  const forms = table(), L = [...new Set(g)]; for (const f of L) forms[f] = null; let i = 0;
  await Promise.all(Array.from({ length: Math.min(12, L.length) }, async () => {
    while (i < L.length) { const f = L[i++]; if (!NAME.test(f)) continue; const t = await form(f + '.toml'); if (t === null) continue; forms[f] = parsed(t, `forms/${f}.toml`); if (forms[f].is === 'shape') { delete forms[f].code; const c = await form(f + '.js'); if (c !== null) forms[f].code = c; } }
  }));
  return { uses: isTable(d.uses) ? d.uses : table(), forms };
}

/** the libraries that a folder may name: those inside it are read like its other files; the rest come with the page, from "kindfold open", or straight from GitHub.
    To GitHub goes only the address of the library itself, never a token and never a word of the folder. Was the repository opened with a token, is it a folder of one's own computer, or a page made from one, then that address goes to GitHub alone; only for one opened without a token is the copy at jsDelivr asked when GitHub is silent. shared: what came from GitHub already, for all repositories of one map */
export function libraries(files, has, text, shared = new Map()) {
  const kept = new Map(), alone = files.closed ? 'this repository was opened with a token' : files.libraries || files.near ? 'this page was made from a folder and can’t tell whether that is public' : !/^github:/.test(files.at || '') ? 'this is a folder of your own computer' : '', here = /^github:([\w-]+\/[\w.-]+?)(?:@|\/tree\/|$)/.exec(files.at || '')?.[1] || files.origin;
  return place => { const k = written(place); if (!kept.has(k)) { const o = get(place, k); kept.set(k, o); o.catch(() => kept.delete(k)); } return kept.get(k); };         // what failed is tried again the next time
  async function get(place, k) {
    if (!place.repo && !place.path.startsWith('..')) { const at = place.path ? place.path + '/' : ''; if (!told(place.path, has)) throw new Error(`there is no folder ${k} with an about.toml`); return given(async f => has(at + f) ? text(at + f) : null); }
    if (files.libraries && Object.hasOwn(files.libraries, k)) return safe(files.libraries[k]);
    if (files.library) return safe(await files.library(k));
    if (!place.repo) { if (!here) throw new Error(`lies beside this folder, and a page can't look there: open the folder with "kindfold open", or write owner/repository${place.path.slice(place.path.indexOf('/', 3) < 0 ? place.path.length : place.path.indexOf('/', 3))}`); place = beside(here, place.path); }
    if (files.libraries && Object.hasOwn(files.libraries, written(place))) return safe(files.libraries[written(place)]);      // one that lies beside us comes with the page under its full name
    const { repo, version, path } = place, name = written(place); if (!shared.has(name)) { const o = hub(repo, version, path, name); shared.set(name, o); o.catch(() => shared.delete(name)); } return shared.get(name);
  }
  function hub(repo, version, path, name) {
    return given(async f => {
      const r = await publicFile(repo, version || 'HEAD', (path ? path + '/' : '') + f, undefined, !!alone);
      if (r?.ok) return new TextDecoder('utf-8', { fatal: true }).decode(await r.arrayBuffer());
      if (r?.status === 404) return null;
      if (alone && (!r || r.status === 429 || r.status >= 500)) throw new Error(`${name} isn’t here: GitHub’s file server doesn’t answer right now${r ? ` (${r.status})` : ''}. Because ${alone}, the library is asked for nowhere else. Try again later`);
      throw new Error(r ? `GitHub answered ${r.status} for ${name}` : `${name} could not be fetched`);
    }, `${name} is not on GitHub for everybody: the repository, the version or the folder has another name, or it is private`);
  }
}
/** the same tables without a prototype, so that no word in them can touch the program */
function safe(x) { return Array.isArray(x) ? x.map(safe) : x && typeof x === 'object' ? table(Object.fromEntries(Object.entries(x).map(([k, v]) => [k, safe(v)]))) : x; }
