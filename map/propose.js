// Changes that are proposed, not made. Nothing here writes into the opened folder or sends anything anywhere:
// a proposal leaves only as a patch, a link or a GitHub form that the person hands on themselves.
// A link comes from a stranger: it can fill a proposal, or be refused with a sentence, and nothing else.

import {HOME, beside} from './home.js';
import {told} from './review.js';
import {turned} from './lay.js';

const MOST = {packed: 60000, open: 4e6, steps: 500, path: 1000, address: 7500, tries: 1500};

export class Proposal {
  constructor(world) { this.world = world; this.steps = []; this.undone = []; }        // undone: steps taken back, the last one at the end; they can come again until something new is proposed

  get list() { return this.steps.map(s => ({...s})); }

  async edit(path, text, note = '') {
    text = whole(text);
    const before = await this.text(path);
    if (before !== text) this.put({do: 'edit', path, before, after: text, note});
    return this;
  }
  async add(path, text = '', note = '') { this.put({do: 'add', path, after: whole(text), note}); return this; }
  // bare: the hidden words about the file stay where they are, for they are told on their own
  async remove(path, note = '', bare = false) {
    const s = {do: 'remove', path, note, ...(bare && {bare})};
    if (this.now().has(path)) s.before = await this.text(path).catch(() => undefined);       // a picture can be taken away, too
    this.put(s); return this;
  }
  async move(path, to, note = '', bare = false) { this.put({do: 'move', path, to, note, ...(bare && {bare})}); return this; }
  note(path, text) { this.put({do: 'note', path, note: whole(text)}); return this; }
  undo() { this.files = null; this.undone = []; return this.steps.pop(); }                      // for good: another one comes in its place

  /** the step that back() would take back, and the one that forth() would bring again; null when there is none. What lies in the folder already (here) is not ours to undo */
  get canBack() { const s = this.steps[this.steps.length - 1]; return s && !s.here ? s : null; }
  get canForth() { return this.undone[this.undone.length - 1] ?? null; }
  back() { const s = this.canBack; if (s) { this.steps.pop(); this.files = null; this.undone.push(s); } return s; }
  async forth() {
    const s = this.canForth, rest = this.undone.slice(0, -1); if (!s) return null;
    if (!await fits(this, s)) throw new Error(`"${s.path}" was changed meanwhile, so "${said(s)}" can't come again`);
    this.put(s); this.undone = rest; return s;
  }
  /** takes one step out of the middle; the others stay. An error names the step that needs it */
  async without(i) {
    const s = this.steps[i]; if (!s || s.here) throw new Error('this lies in the folder already, so it can only be changed there');
    const p = new Proposal(this.world), was = this.steps, n = was.length;
    for (const x of was) if (x !== s) {
      try { if (!await fits(p, x)) throw 0; p.put({...x}); } catch { throw new Error(`"${said(x)}" builds on it: take that out first`); }
    }
    if (this.steps !== was || was.length !== n || was[i] !== s) throw new Error('the proposal was changed meanwhile; try it again');
    this.steps = was.filter(x => x !== s); this.files = null; this.undone = [s]; return s;
  }

  /** the text of a file as it would be after the proposal */
  async text(path) {
    const f = this.now().get(path);
    if (!f) { opened(this.world.files, path); throw new Error(`there is no file "${path}"`); }           // in a repository that is closed here it is only out of sight
    return f.text ?? this.old(f.from);
  }
  old(path) { return this.world.files.text(path).catch(x => { throw new Error(`"${path}" ${x.message}`); }); }

  /** every file as it would be: path → {from: where it lies today or null, text: only when it was changed} */
  now() {
    if (!this.files) {
      this.files = new Map(this.world.files.list.map(f => [f.path, {from: f.path}]));
      for (const s of this.steps) step(this.files, s);
    }
    return this.files;
  }
  put(s) {
    outside(this.world.files, s);
    try { step(this.now(), s); } catch (e) { this.files = null; throw e; }      // half a step may be done: begin again from the list
    if (!s.note) delete s.note;
    this.steps.push(s); this.undone = [];
  }

  /** what is left when all steps are taken together: [{do, path, from, before, after}], before and after only where the text matters; no: why it can't stand in a patch */
  async changes() {
    const now = this.now(), there = new Set(this.world.files.list.map(f => f.path)), old = p => this.old(p), all = [], as = async (c, more) => { try { all.push({...c, ...await more()}); } catch (x) { all.push({...c, no: x.message}); } }, moved = new Set();
    for (const [path, f] of now) {
      if (f.from === path && f.text === undefined) continue;
      if (there.has(path)) {                                       // the same place holds another text
        await as({do: 'edit', path}, async () => ({before: await old(path), after: f.text ?? await old(f.from)}));
      } else if (f.from !== null && !now.has(f.from) && !moved.has(f.from)) {
        moved.add(f.from);
        await as({do: 'move', path, from: f.from}, async () => { const before = f.text === undefined ? undefined : await old(f.from); return before === f.text ? {} : {before, after: f.text}; });
      } else await as({do: 'add', path}, async () => ({after: f.text ?? await old(f.from)}));
    }
    for (const p of there) if (!now.has(p) && !moved.has(p)) await as({do: 'remove', path: p}, async () => ({before: await old(p)}));
    return all.filter(c => c.do !== 'edit' || c.no || c.before !== c.after).sort((a, b) => a.path < b.path ? -1 : 1);
  }

  /** one proposal for each repository that something is proposed in: [{path: where it lies in here, '' for the opened one, name, of: Proposal, with the paths as that repository knows them}] */
  split() {
    const M = new Map(), files = this.world.files;
    for (const s of this.steps) {
      const w = whose(files, s.path), k = w?.path ?? '', cut = p => p === k ? '' : p.slice(k.length + 1);
      if (!M.has(k)) M.set(k, {path: k, name: w ? w.repo?.split('/').pop() ?? k.split('/').pop() : files.name, of: w ? new Proposal({files: w.open, name: k.split('/').pop()}) : new Proposal(this.world)});
      const to = M.get(k).of; to.steps.push(!w ? {...s} : {...s, path: cut(s.path) || mainOf(w.open), ...(s.to && {to: cut(s.to)})});
    }
    return [...M.values()].sort((a, b) => a.path < b.path ? -1 : 1);
  }

  /** text for `git apply`; save it as a file, copying it by hand can lose line ends */
  async patch() {
    if (this.steps.some(s => whose(this.world.files, s.path))) { const L = this.split(); if (L.length > 1) throw new Error('these changes lie in several repositories: hand on each by itself'); return L[0].of.patch(); }
    const mode = new Map(this.world.files.list.map(f => [f.path, f.mode === '100755' ? '100755' : '100644'])), out = [];
    for (const s of this.steps) if (s.note) out.push(...`${s.path}: ${s.note}`.split(/\r\n|[\r\n]/).map(l => `# ${l}\n`));
    const all = await this.changes();
    for (const c of all) if (c.no) out.push(...`NOT IN THIS PATCH: ${c.do} ${c.from ? c.from + ' to ' : ''}${c.path} (${c.no})`.split(/\r\n|[\r\n]/).map(l => `# ${l}\n`));
    for (const c of all) if (!c.no) {
      const a = quoted('a/' + (c.from ?? c.path)), b = quoted('b/' + c.path);
      out.push(`diff --git ${a} ${b}\n`);
      if (c.do === 'add') out.push('new file mode 100644\n');
      if (c.do === 'remove') out.push(`deleted file mode ${mode.get(c.path)}\n`);
      if (c.do === 'move') out.push(`rename from ${quoted(c.from)}\nrename to ${quoted(c.path)}\n`);
      const h = hunks(c.before ?? '', c.after ?? '');
      if (h) out.push(`--- ${c.do === 'add' ? '/dev/null' : tabbed(a)}\n+++ ${c.do === 'remove' ? '/dev/null' : tabbed(b)}\n`, h);
    }
    return out.join('');
  }

  /** the same without what already lies changed in the folder (here: true): only what was proposed on the map. An error names what can't stand alone */
  async alone() {
    const p = new Proposal(this.world);
    for (const {here, ...s} of this.steps) if (!here) {
      try { if (s.before !== undefined && await p.text(s.path) !== s.before) { if (!await p.refit(s)) throw 0; } else p.put(s); } catch { throw new Error(`the change to "${s.path}" builds on something in the folder that is not committed yet`); }
    }
    return p;
  }

  /** a proposal of its own with only some of what is left at the end: these paths, out of changes(). What can't be shown as text goes along as a note that says so */
  async only(paths, all) {
    const p = new Proposal(this.world), rank = {remove: 0, move: 1, edit: 2, add: 3}, words = c => this.steps.filter(s => s.note && [c.path, c.from].includes(s.to ?? s.path)).map(s => s.note).join('\n');
    for (const c of [...all ?? await this.changes()].filter(c => paths.has(c.path)).sort((a, b) => rank[a.do] - rank[b.do])) {
      const note = words(c); if (c.no && c.do !== 'remove') { p.note(c.path, `NOT IN THIS PATCH: ${c.do}, and it can't be shown as text: ${c.no}`); continue; }
      if (c.do === 'remove') { if (p.now().has(c.path)) p.put({do: 'remove', path: c.path, note, bare: true, ...(c.before !== undefined && {before: c.before})}); }                     // a picture can go, too; bare: hidden words have a line of their own in changes()
      else if (c.do === 'add') p.put({do: 'add', path: c.path, after: c.after, note});
      else { if (c.do === 'move' && p.now().has(c.from)) p.put({do: 'move', path: c.from, to: c.path, note, bare: true}); if (c.after !== undefined) await p.edit(c.path, c.after, c.do === 'edit' ? note : ''); }
    }
    for (const s of this.steps) if (s.do === 'note' && paths.has(s.path) && !p.steps.some(x => x.note?.includes(s.note))) p.note(s.path, s.note);
    return p;
  }

  /** the address of this page with the proposal behind the #, which browsers send to no server */
  async link(page = globalThis.location ? location.href.split('#')[0] : '', of = this.steps) {
    const steps = this.raws(of), p = await pack(JSON.stringify(steps));
    if (p.length > MOST.packed || steps.length > MOST.steps) throw new Error('this proposal is too big for a link; hand on the patch instead');
    return `${page}#at=${encodeURIComponent(this.world.files.at)}${this.world.files.closed ? '&private=1' : ''}${(this.lost || []).some(s => !s.closed && of.includes(s)) ? '&some=1' : ''}&p=${p}`;        // private: whoever opens it is asked for a token before anything is asked for. some: not all of it fits here, and the rest is taken all the same
  }
  /** the steps as a link and the browser's store hold them: what changes, and a mark of the text it was made on */
  raws(of = this.steps) {
    const steps = [];
    for (const s of of) {
      if (s.raw) { steps.push(s.raw); continue; }                      // it came with a link and didn't fit: it goes on as it came
      const t = {do: s.do, path: s.path};
      for (const k of ['to', 'note', 'bare']) if (s[k]) t[k] = s[k];
      if (s.do === 'add') t.after = s.after;
      if (s.do === 'edit') { t.was = mark(s.before); t.lines = pieces(lines(s.before), lines(s.after)).map(([i, n, x]) => [i, n, x.join('')]); if (s.flips) t.flips = s.flips; }
      if (s.do === 'remove' && s.before !== undefined) t.was = mark(s.before);
      steps.push(t);
    }
    return steps;
  }

  /** the steps that came last, each as it is here now */
  get as() { return (this.took || []).map(s => s && this.raws([s])[0]); }

  /** the places a link's steps speak of, so that the repositories they lie in are opened first. A damaged link names none, and fromLink() says so */
  static async places(hash) {
    const p = new URLSearchParams(String(hash).replace(/^[^#]*#/, '')).get('p') ?? ''; if (!p || !/^[\w-]+$/.test(p) || p.length > MOST.packed) return [];
    try { const L = JSON.parse(await unpack(p)); return Array.isArray(L) ? Proposal.spoken_of(L.slice(0, MOST.steps)) : []; } catch { return []; }
  }
  static spoken_of(raws) { return [...new Set(raws.flatMap(s => [s?.path, s?.to]).filter(x => typeof x === 'string'))]; }

  /** which repository or folder a link speaks of, or null */
  static where(hash) {
    const at = new URLSearchParams(String(hash).replace(/^[^#]*#/, '')).get('at') ?? '';
    return /^github:[\w-]{1,60}\/(?!\.\.?@)[\w.-]{1,100}@[0-9a-f]{40}$/.test(at) || /^folder:[^\/\\\p{C}]{1,255}$/u.test(at) ? at : null;
  }

  /** puts the proposal of a link here. What lies changed in the folder stays, and the link's changes come on top.
      A commit never changes, so there a link fits as a whole or is refused, unless it says itself that only some of it fits (some=1). A folder does change: what no longer fits goes into lost, and the rest is taken.
      So does what lies in a repository that is not open here (closed: true): it comes back when that one is opened */
  async fromLink(hash) {
    const at = Proposal.where(hash), p = new URLSearchParams(String(hash).replace(/^[^#]*#/, '')).get('p') ?? '';
    if (!at || !/^[\w-]+$/.test(p) || p.length > MOST.packed) throw new Error('this link holds no proposal that can be read');
    if (at !== this.world.files.at) throw new Error(`this proposal is for ${at}, and ${this.world.files.at} is open`);
    let steps;
    try { steps = JSON.parse(await unpack(p)); } catch { throw new Error('this link is damaged or was cut off'); }
    if (!Array.isArray(steps) || steps.length > MOST.steps) throw new Error('this link holds no proposal that can be read');
    return this.fromRaws(steps, at.startsWith('folder:') || /[#&]some=1(&|$)/.test(hash));
  }
  /** puts these steps here, in place of all that was proposed on the map. loose: what doesn't fit goes into lost, as in a folder; that holds for what is saved, too, for the repository may be a newer one */
  async fromRaws(steps, loose) {
    const fresh = new Proposal(this.world), lost = [], took = []; for (const s of this.steps) if (s.here) fresh.put({...s});
    for (const s of steps) {
      const n = fresh.steps.length, l = lost.length;
      if (!s || typeof s !== 'object' || !['note', 'add', 'move', 'edit', 'remove'].includes(s.do)) throw new Error('this link holds a change that nobody can read');
      try { if (!loose || !await fresh.there(s)) await fresh.take(s, loose); } catch (x) { if (!loose && !x.closed) throw x; good(s.path); lost.push({do: s.do, path: s.path, ...(typeof s.to === 'string' && {to: s.to}), ...(typeof s.note === 'string' && {note: s.note}), raw: s, why: x.message, ...(x.closed && {closed: true})}); }
      took.push(lost[l] ?? fresh.steps[n] ?? null);
    }
    for (const s of fresh.steps) if (!s.here) s.linked = true;      // chosen by whoever made the link, see drawn()
    this.steps = fresh.steps; this.files = null; this.undone = []; this.lost = lost; this.took = took;      // took: what became of each of them here, null where nothing was left to do
    return this;
  }

  /** one step as a link holds it, on top of the others; an error says why it can't be taken */
  async take(s, loose = this.world.files.at.startsWith('folder:')) {
    const {path, to, after, was, lines: l} = s, note = s.note ?? ''; if (typeof path === 'string') opened(this.world.files, path, s.do === 'note');
    if (s.do === 'note') return this.note(path, note);
    if (s.do === 'add') return this.add(path, after, whole(note));
    if (s.do === 'move') return this.move(path, to, whole(note), s.bare === true);
    const file = this.now().has(path), before = file ? await (s.do === 'remove' && was === undefined ? this.text(path).catch(() => undefined) : this.text(path)) : undefined;
    if (!file && s.do === 'edit') throw new Error(`there is no file "${path}"`);
    if (file && (before === undefined ? was : mark(before)) !== was) { if (loose && await this.refit(s)) return this; throw new Error(this.steps.some(x => x.here && [x.path, x.to].includes(path)) ? `"${path}" is changed in your folder, so this can't be shown on top of it. Commit or put away yours first.` : `"${path}" is not the same here as where the proposal was made`); }
    if (s.do === 'edit') { const n = this.steps.length; await this.edit(path, mended(before, l), whole(note)); if (this.steps.length > n && flips(s)) this.steps[n].flips = flips(s); return this; }
    return this.remove(path, whole(note), s.bare === true);
  }
  /** a tick (flips: [the field, whether it says yes]) means the task and not the text around it. The file is another one now: the tick is put on that, and nothing is left to do where somebody set it already. False for every other step; an error where a tap would delete what somebody wrote */
  async refit(s) {
    const f = s.do === 'edit' && flips(s); if (!f || !this.now().has(s.path)) return false; const before = await this.text(s.path), after = turned(before, ...f);
    if (after !== before) this.put({do: 'edit', path: s.path, before, after, note: s.note, flips: f}); return true;
  }
  /** did the folder itself change in just this way already? Then there is nothing left to propose */
  async there(s) {
    const now = this.now(), here = this.steps.some(x => x.here && [x.path, x.to].includes(s.path)); if (!here && s.do !== 'move') return false;
    if (s.do === 'remove') return !now.has(s.path);
    if (s.do === 'move') return this.steps.some(x => x.here && x.do === 'move' && x.path === s.path && x.to === s.to);
    if (s.do === 'add') return now.has(s.path) && await this.text(s.path).catch(() => undefined) === s.after;
    if (s.do !== 'edit' || !now.has(s.path)) return false;
    const old = await this.old(now.get(s.path).from ?? s.path).catch(() => undefined); return old !== undefined && mark(old) === s.was && mended(old, s.lines) === await this.text(s.path);
  }

  /** how many files are changed, and remarks on others: as many as the list has rows */
  get size() {
    const now = this.now(), gone = new Set(this.world.files.list.map(f => f.path)), S = new Set();
    for (const [p, f] of now) { if (f.from !== p || f.text !== undefined) { S.add(p); if (f.from !== null && !now.has(f.from)) gone.delete(f.from); } gone.delete(p); }
    const from = new Set([...S].map(p => now.get(p).from)); for (const p of gone) S.add(p);
    for (const s of this.steps) if (s.do === 'note' && !from.has(s.path)) S.add(s.path);
    return S.size;
  }

  /** the address of GitHub's form for a new issue, filled in; null when the folder is not from GitHub. The person reads and sends it. */
  async issue(page) {
    if (this.steps.some(s => whose(this.world.files, s.path))) { const L = this.split(); if (L.length > 1) throw new Error('these changes lie in several repositories: hand on each by itself'); return L[0].of.issue(page); }
    const m = /^github:([^@]+)@(.+)$/.exec(this.world.files.at);
    if (!m) return null;
    const c = await this.changes(), patch = await this.patch(), words = await told(this), n = c.length;
    const fence = '`'.repeat(Math.max(3, ...(patch.match(/`+/g) ?? []).map(x => x.length + 1)));
    const what = n === 1 ? said(c[0]) : n ? `change ${n} files` : 'a note', link = await this.link(page).catch(() => '');
    const at = body => `https://github.com/${m[1]}/issues/new?${new URLSearchParams({title: `Proposal: ${what}`.slice(0, 200), body})}`;
    const top = `${n === 1 ? 'One file changes.' : n ? `${n} files change.` : 'No file changes, there is only a note.'}\n\n`, end = `\n---\nMade for commit ${m[2]}.\n`;
    const map = link && `\n**[See it on the map](${link})**\n`, exact = patch && `\n<details><summary>The exact lines, as a patch for git apply</summary>\n\n${fence}diff\n${patch}${fence}\n</details>\n`;
    // what can be read comes first; what doesn't fit into an address goes: the exact lines before the link, the link before the words
    for (const body of [top + words + map + exact + end, top + words + map + end, top + words + exact + end, top + words + end, map && top + map + end]) if (body) { const a = at(body); if (a.length <= MOST.address) return a; }
    return at(`${top}It is too long for this form. Please attach the downloaded file here.\n${end}`);
  }
}

/** where what was made on the map is now, in words: {kept: a reload brings it back, says}. fits: the address could hold all of it; saves: this map can be saved in the browser.
    "A reload keeps it" stands only where the address holds it. Told is what this page does, for a file or a link may hold it already */
export function where_now(files, fits = true, saves = false) {
  const no = says => ({ kept: false, says: says + (saves ? ' Save keeps it in this browser.' : '') });
  if (files.closed) return no('This repository is private, so this page does not keep what you changed here: a reload or closing the tab loses it here.');
  if (typeof files.live === 'string' || !Proposal.where('#at=' + encodeURIComponent(files.at))) return no('What you changed here is only in this tab: a reload or closing the tab can lose it.');
  if (!fits) return no('What you changed here is too big for the address of this page: a reload or closing the tab can lose it.');
  const again = files.at.startsWith('folder:') && !files.near ? ', and it shows again when you open this folder again' : '';
  return { kept: true, says: `What you changed here lies in the address of this page: a reload keeps it${again}. Closing the tab can lose it${saves ? '; Save keeps it in this browser' : ''}.` };
}

/** the file that a remark on a whole repository stands with: what speaks for it, or its first one */
const mainOf = files => [`${HOME}/about.toml`, 'about.toml', 'README.md'].find(p => files.list.some(f => f.path === p)) ?? files.list[0]?.path ?? 'README.md';

/** the files that hold a text out of a link, whatever they are called. What one changes in such a file oneself belongs to it, for it stands on the other's text */
function foreign(p) {
  const T = new Set(), N = p.now(); for (const s of p.steps) {
    if (s.linked && (s.do === 'edit' || s.do === 'add')) T.add(s.path);
    if (s.do === 'move') for (const t of [...T]) for (const [a, b] of [[s.path, s.to], [beside(s.path), beside(s.to)]]) if (a && b && (t === a || t.startsWith(a + '/'))) T.add(b + t.slice(a.length));      // a text stays the link's wherever it is moved, there and back too
  }
  return new Set([...T].filter(t => N.get(t)?.from === t && N.get(t).text !== undefined));
}
/** the texts that the map is drawn with: path → the text as it is proposed, or undefined where the file has it. Not whole: without every text that a link brought; off: the files that this leaves out. In a folder or a private repository the map that somebody else's link makes is held against that one, see strange() in read.js */
export function drawn(p, whole) { const N = p.now(), off = whole ? new Set() : foreign(p); return Object.assign(path => N.get(path)?.from === path && !off.has(path) ? N.get(path).text : undefined, { off }); }

/** a step in a few words, for a button or a title */
export const said = s => ({edit: `change ${s.path}`, add: `add ${s.path}`, remove: `remove ${s.path}`, move: `move ${s.from ?? s.path} to ${s.to ?? s.path}`, note: `note on ${s.path}`})[s.do];

/** Ctrl+Z or Cmd+Z → 'back', with Shift, or Ctrl+Y → 'forth', else null. While somebody types, the key belongs to what they type */
export function undoKey(e) {
  const t = e.target; if (e.altKey || !(e.ctrlKey || e.metaKey) || t?.isContentEditable || /^(input|textarea|select)$/i.test(t?.tagName ?? '')) return null;
  const k = e.key.toLowerCase(); return k === 'z' ? e.shiftKey ? 'forth' : 'back' : k === 'y' && !e.shiftKey && !e.metaKey ? 'forth' : null;
}

const flips = s => Array.isArray(s.flips) && s.flips.length === 2 && typeof s.flips[0] === 'string' && typeof s.flips[1] === 'boolean' ? [...s.flips] : null;
/** does a step still stand on the same text as when it was made? */
async function fits(p, s) { return s.before === undefined || p.now().has(s.path) && await p.text(s.path) === s.before; }

/** the repository open inside this one that a path lies in, the innermost one, or null when the path is the opened one's own */
export function whose(files, path) { let s = null; for (const x of files.subs ?? []) if (x.open && (path === x.path || path.startsWith(x.path + '/')) && !(s && s.path.length > x.path.length)) s = x; return s; }

/** an error when a path lies in a repository that is not open here. A remark is fine: it changes nothing in there */
function opened(files, p, note) { const x = !note && (files.subs ?? []).find(x => !x.open && (p === x.path || p.startsWith(x.path + '/'))); if (x) throw Object.assign(new Error(`"${p}" lies in another repository, "${x.path}", and that one is not open here: open it on the map first`), {closed: true}); }

/** a repository inside this one keeps its own files. A step may lie in one that is open here, and then goes into a proposal of that one (split()); no step reaches from one into another */
function outside(files, s) {
  const at = [s.path, s.do === 'move' ? s.to : null].filter(p => typeof p === 'string'), W = at.map(p => whose(files, p));
  for (const [i, p] of at.entries()) {
    const w = W[i]; opened(files, p, s.do === 'note');
    if (s.do === 'note') continue;
    if (w && p === w.path) throw new Error(`"${p}" is a repository of its own, so it can't be ${s.do === 'move' ? 'moved' : s.do === 'remove' ? 'deleted' : 'changed'} like a folder`);
    if (s.do !== 'add') for (const {path} of files.subs ?? []) if (path.startsWith(p + '/')) throw new Error(`another repository lies in "${p}", so it can't be moved or removed from here`);
    const c = w && (w.open.changed || []).find(c => [c.path, c.to].includes(p.slice(w.path.length + 1))); if (c) throw new Error(`"${p}" is changed in your folder already and not committed there. Commit it first, then change it here`);
  }
  if (W.length > 1 && W[0] !== W[1]) throw new Error(`"${at[0]}" and "${at[1]}" lie in two repositories, and a file can't move from one into the other: make it anew there, and delete it here`);
}

// ---- one step on the files as they would be; whoever calls it finds out here that a step can't be taken

function step(now, s) {
  if (s.do === 'note') return void good(s.path);
  if (s.do === 'add') { free(now, s.path); now.set(s.path, {from: null, text: s.after}); return; }
  const mine = now.has(s.path) ? [s.path] : [...now.keys()].filter(p => p.startsWith(s.path + '/'));    // a folder is all that lies in it
  if (!mine.length) throw new Error(`there is no file or folder "${s.path}"`);
  if (s.do === 'edit') now.get(s.path).text = s.after;
  // the hidden words about a file go where it goes. What lies in the folder already (here) is told step by step as it is
  const words = !s.here && !s.bare && now.has(s.path) && s.do !== 'edit' ? beside(s.path) : null, along = words && now.has(words);
  if (s.do === 'remove') for (const p of along ? [...mine, words] : mine) now.delete(p);
  if (s.do === 'move') {
    const files = mine.map(p => [s.to + p.slice(s.path.length), now.get(p)]);
    if (along && !beside(s.to)) throw new Error(`"${s.path}" has hidden words, and a file called just "about" can have none: choose another name`);
    if (along) { files.push([beside(s.to), now.get(words)]); now.delete(words); }
    for (const p of mine) now.delete(p);
    for (const [p] of along ? files : [[s.to]]) free(now, p);
    for (const [p, f] of files) { good(p); now.set(p, f); }
  }
}

function good(p) {
  if (typeof p !== 'string' || !p || p.length > MOST.path || /\p{Cs}/u.test(p) || /[\p{Cc}\u2028\u2029\u200e\u200f\u202a-\u202e\u2066-\u2069\\]/u.test(p)
      || p.split('/').some(x => !x || x === '.' || x === '..' || /^\.git$/i.test(x))) throw new Error(`"${String(p).slice(0, 80)}" can't be the path of a file here`);
}
function free(now, p) {
  good(p);
  if (now.has(p)) throw new Error(`there is a file "${p}" already`);
  for (let i = p.indexOf('/'); i > 0; i = p.indexOf('/', i + 1)) if (now.has(p.slice(0, i))) throw new Error(`"${p}" can't lie there: "${p.slice(0, i)}" is a file`);
  for (const q of now.keys()) if (q.startsWith(p + '/')) throw new Error(`there is a folder "${p}" already`);
}
function whole(t) { if (typeof t !== 'string') throw new Error('a text is missing'); return t.replace(/\p{Cs}/gu, '\ufffd'); }       // half a sign; Safari has toWellFormed only since 16.4

// ---- lines and patches

export const lines = t => t.match(/[^\n]*\n|[^\n]+$/g) ?? [];

/** what turns the lines a into the lines b: [[from line, how many go, [lines that come]]] */
export function pieces(a, b) {
  let s = 0, ea = a.length, eb = b.length;
  while (s < ea && s < eb && a[s] === b[s]) s++;
  while (ea > s && eb > s && a[ea - 1] === b[eb - 1]) { ea--; eb--; }
  if (s === ea && s === eb) return [];
  const n = ea - s, m = eb - s, out = [], rows = [];
  let V = new Map([[1, 0]]), D = -1;                              // Myers 1986: the shortest way from a to b
  search: for (let d = 0; n && m && d <= Math.min(n + m, MOST.tries); d++) {
    rows.push(new Map(V));
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && V.get(k - 1) < V.get(k + 1)) ? V.get(k + 1) : V.get(k - 1) + 1, y = x - k;
      while (x < n && y < m && a[s + x] === b[s + y]) { x++; y++; }
      V.set(k, x);
      if (x >= n && y >= m) { D = d; break search; }
    }
  }
  if (D < 0) return [[s, n, b.slice(s, eb)]];                     // nothing in common, or too much changed: the middle as a whole
  const same = [];
  for (let d = D, x = n, y = m; d >= 0; d--) {
    const v = rows[d], k = x - y, pk = k === -d || (k !== d && v.get(k - 1) < v.get(k + 1)) ? k + 1 : k - 1, px = d ? v.get(pk) : 0, py = d ? px - pk : 0;
    while (x > px && y > py && a[s + x - 1] === b[s + y - 1]) same.push([--x, --y]);
    x = px; y = py;
  }
  let x = 0, y = 0;
  for (const [i, j] of [...same.reverse(), [n, m]]) {
    if (i > x || j > y) out.push([s + x, i - x, b.slice(s + y, s + j)]);
    x = i + 1; y = j + 1;
  }
  return out;
}

/** what a step changes, to be read: the lines that go (-), come (+) and stand around them; signs that can't be seen are written out, a stranger may have put them there */
export const seen = s => shown(hunks(s.before ?? '', s.after ?? ''));
export const shown = t => t.replace(/(?![\n\t])[\p{Cc}\p{Cf}]/gu, c => `⟨${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}⟩`);

function hunks(before, after) {
  const a = lines(before), P = pieces(a, lines(after)), groups = [], C = 3;
  for (const p of P) { const g = groups.at(-1), l = g?.at(-1); if (l && p[0] - (l[0] + l[1]) <= 2 * C) g.push(p); else groups.push([p]); }
  const line = (c, l) => c + (l.endsWith('\n') ? l : l + '\n\\ No newline at end of file\n'), at = (i, n) => `${n ? i + 1 : i},${n}`;
  let shift = 0, out = '';
  for (const g of groups) {
    const l = g.at(-1), from = Math.max(0, g[0][0] - C), end = Math.min(a.length, l[0] + l[1] + C);
    let body = '', i = from, more = 0;
    for (const [x, n, add] of g) {
      for (; i < x; i++) body += line(' ', a[i]);
      for (; i < x + n; i++) body += line('-', a[i]);
      for (const t of add) body += line('+', t);
      more += add.length - n;
    }
    for (; i < end; i++) body += line(' ', a[i]);
    out += `@@ -${at(from, end - from)} +${at(from + shift, end - from + more)} @@\n${body}`;
    shift += more;
  }
  return out;
}

function mended(text, l) {
  const a = lines(text), out = [];
  let i = 0;
  if (!Array.isArray(l)) throw new Error('this link holds a change that nobody can read');
  for (const p of l) {
    const [x, n, t] = Array.isArray(p) ? p : [];
    if (!Number.isInteger(x) || !Number.isInteger(n) || x < i || n < 0 || x + n > a.length || typeof t !== 'string') throw new Error('this link holds a change that nobody can read');
    out.push(...a.slice(i, x), t); i = x + n;
  }
  return out.concat(a.slice(i)).join('');
}

const quoted = p => /[\p{Cc}"\\]/u.test(p) ? `"${p.replace(/[\p{Cc}"\\]/gu, c => '\\' + (/["\\]/.test(c) ? c : c.charCodeAt(0).toString(8).padStart(3, '0')))}"` : p;
const tabbed = p => p.includes(' ') && !p.startsWith('"') ? p + '\t' : p;      // as git does: a path with a space ends at the tab

/** a short mark to see that a text is the same; it protects against mistakes, not against malice */
export function mark(t) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  return (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36) + '.' + t.length.toString(36);
}

// ---- small enough for a link

const OLD = 'this browser is too old for proposals in a link (it takes Safari 16.4, Firefox 113 or Chrome 103). A proposal can still be downloaded as a file';
async function pack(t) {
  if (typeof CompressionStream === 'undefined') throw new Error(OLD);
  const b = new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}
async function unpack(p) {
  const b = Uint8Array.from(atob(p.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
  const r = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), d = new TextDecoder('utf-8', {fatal: true, ignoreBOM: true});
  let t = '', n = 0;
  for (;;) {
    const {done, value} = await r.read();
    if (done) return t + d.decode();
    if ((n += value.length) > MOST.open) { await r.cancel(); throw new Error('too big'); }       // a small link can unfold into gigabytes
    t += d.decode(value, {stream: true});
  }
}
