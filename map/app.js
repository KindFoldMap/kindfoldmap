// The page around the map: opening, finding, reading a box, proposing a change. Every text from an opened folder goes in as text, never as HTML.
import { NestingMap } from './draw.js';
import { Proposal, seen, said, undoKey } from './propose.js';
import * as from from './read.js';
import { questions } from './ask.js';
import { layOf, layTo, uses } from './lay.js';
import { plan, write } from './write.js';
import { got } from './net.js';
import { lately, opened, moved, forget, folder, keepFolder, pins, pin, unpin, same } from './lately.js';
import { look } from './review.js';
import { commands, folders, reaches, reaching, together } from './pick.js';
import { side } from './side.js';
import { reading as asRead, sheet } from './sheet.js';
import { home } from './strands.js';
import { isMarkdown } from './code.js';

const $ = id => document.getElementById(id), plain = s => String(s).replace(/[_-]/g, ' ');
// signs that turn the writing round could make a stranger's sentence say something else, so they are written out
const straight = t => typeof t === 'string' ? t.replace(/[\u202a-\u202e\u2066-\u2069]/g, c => `⟨${c.charCodeAt(0).toString(16).toUpperCase()}⟩`) : t;
const el = (tag, over = {}, ...kids) => { const { style, on, ...o } = over; for (const k of ['textContent', 'title', 'ariaLabel']) if (k in o) o[k] = straight(o[k]); const e = Object.assign(document.createElement(tag), o); for (const [k, v] of Object.entries(style || {})) e.style.setProperty(k, v); if (on) e.addEventListener('click', on); e.append(...kids.filter(k => k !== null && k !== undefined && k !== false).map(straight)); return e; };
const colour = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#8a8f9c';
let wanted = '', ticks = new Map(), opened_rows = new Set(), world = null, prop = null, stop = null, pane = '', shown = new Set(), beyond = false, asked = null, turn = 0, held = '', waiting = '';                   // waiting: a link to a proposal for a folder that is not open yet

const map = new NestingMap($('map'), { onSelect: n => n ? box(n) : close(), onOpen: () => { }, moved: crumbs, covered: () => $('panel').hidden || innerWidth >= 900 ? 0 : $('panel').offsetHeight });
window.kindfoldmap = { map, open, get world() { return world; }, get proposal() { return prop; } };       // for whoever wants to try something in the browser's console

function say(text, bad) { $('say').textContent = straight(text || ''); $('say').classList.toggle('bad', !!bad); }
const mine = () => prop ? prop.list.filter(s => !s.here) : [];                                 // what was proposed here on the map; the others are changes in the folder that are not committed yet
async function trying(what) { try { return await what(); } catch (x) { say(x.message || String(x), true); } }

// ---- opening
async function open(get, hash = '', handle = null) {
  if (mine().length && !confirm(`${mine().length} proposed changes are not handed on yet. Open something else and lose them?`)) return;
  const now = ++turn; stop?.(); stop = null; say('opening …'); close();
  await trying(async () => {
    let files = await get(t => now === turn && say(t)); if (now !== turn) return; if (!files.closed) token = null;
    files = await from.openSubs(files, { say }); if (now !== turn) return; let w = await reading(files, now); if (now !== turn) return;
    if (waiting && Proposal.where(waiting) === files.at) hash = waiting;
    world = w; prop = await uncommitted(w, files, []); if (now !== turn) return; world = w = await listed(w, prop, now) || w; if (now !== turn) return; shown = new Set(); beyond = false; ticks = new Map(); opened_rows = new Set(); map.lines(null); $('changes').hidden = true; $('lines').classList.remove('on'); $('find').value = ''; document.title = `${w.name} · KindFoldMap`;
    await map.prepare(w); if (now !== turn) return; map.show(w); say(''); wrong(); $('what').textContent = w.name; branch = wanted || (/\/tree\/(.+)$/.exec(files.at) ? decodeURIComponent(/\/tree\/(.+)$/.exec(files.at)[1]) : ''); wanted = ''; versioned(); asked = null; $('ask').classList.remove('on'); $('ask').hidden = !questions(w).length;
    const h = new URLSearchParams(hash.replace(/^#/, '')), b = h.get('b'), n = b ? w.nodes.find(n => n.path === b) : files.start ? w.nodes.find(n => n.path === files.start) : null;
    if (prop.list.length) await changed(!!h.get('p'));                                   // the address stays as it came until its changes are taken
    if (files.watch) stop = files.watch(f => { next = next.then(() => trying(() => again(f, now))); });
    const key = files.at.replace(/@[0-9a-f]{40}$|\/tree\/.*$/, ''), fresh = key !== held_key; held_key = key;
    if (typeof files.live !== 'string' && (key.startsWith('github:') || handle && await keepFolder(key, handle))) opened({ key, name: w.name, ...(n?.path ? { box: n.path } : {}), ...(files.closed ? { closed: true } : {}) });
    if (fresh && now > 1 && !came) history.pushState(null, '', location.href); came = false;                         // the browser's Back leads to the project before
    if (h.get('p')) await linked(hash); else if (n) { map.go(n, false); map.select(n); box(n); }
    if (!h.get('p')) address(n || null);
    (world === w ? w.fill() : Promise.resolve({})).then(({ left }) => { if (now !== turn || w !== world) return; wrong(); const cut = w.wrong.find(x => x[0] === ''); say(cut ? cut[1] : left ? `${left} files are read when you come near them` : ''); const t = $('say').textContent; if (t) setTimeout(() => $('say').textContent === t && say(''), 8000); });
  });
}
const watching = now => ({ say: t => now === turn && !world?.files.live && say(t), changed: n => { if (now === turn && n && map.world.nodes.includes(n)) { map.changed(n); if (map.here === n && pane === 'box') box(n, true); } } });
const reading = (files, now) => from.read(files, watching(now));
/** the map as the proposed lists of libraries make it, or null if they change nothing */
async function listed(w, p, now) {
  const r = await from.listed_anew(w, proposed(p), { ...watching(now), held: p.held }); if (r) p.world = r; return r;
}
const proposed = p => { const N = p.now(); return path => N.get(path)?.from === path ? N.get(path).text : undefined; };
/** a proposal that comes with a link. Whoever made the link chose its libraries: on something private, or a folder of one's own, they wait until one asks for them */
async function linked(hash) {
  await prop.fromLink(hash); told_lost(prop.lost.length); const f = world.files, all = !f.closed && f.live === undefined && f.at.startsWith('github:'); prop.held = all ? undefined : from.strange(world, proposed(prop));
  waiting = ''; await changed(); proposal();
}
/** puts a proposed list of libraries on the map at once, and the old one when the proposal is taken back; one stays where one was */
async function relist() {
  if (prop.held) { const S = from.strange(world, proposed(prop)); prop.held = new Set([...prop.held].filter(x => S.has(x) || prop.undone.length)); }       // taken back: then a tap of one's own counts at once again
  const now = turn, w = await listed(world, prop, now); if (!w || now !== turn) return; const ready = world.reader.filled; if (ready) await w.fill(); await map.prepare(w); if (now !== turn) return; swapped(w);
  if (!ready) w.fill().then(() => { if (w === world) wrong(); });                          // not everything had come yet: the rest comes while one looks
}
function swapped(w) { world = w; map.swap(w); wrong(); $('ask').hidden = !questions(w).length; if (asked) { asked = questions(w).find(q => q.name === asked.name) || null; map.answers(asked && asked.on); $('ask').classList.toggle('on', !!asked); } }
// a folder that is alive: what is not committed stands on the map as proposed, and every change comes by itself
let next = Promise.resolve(), held_key = '', came = false;                               // came: with Back or Forward
async function uncommitted(w, files, own) {
  const p = new Proposal(w), order = { remove: 0, move: 1, edit: 2, add: 3 }, lost = [];
  let many = 0; const rest = (path, c, why) => { p.note(path, why); p.steps[p.steps.length - 1].how = c.how; };      // how: it is no remark of somebody, but a change that can't be shown
  for (const c of [...(files.changed || [])].sort((a, b) => order[a.how] - order[b.how])) {
    const path = c.to || c.path;
    try {
      if (++many > 1000 && c.how !== 'remove') { rest(path, c, `NOT IN THIS PATCH: ${c.how === 'add' ? 'new' : 'changed'}; more than 1000 files differ, only the first are read`); continue; }
      if (c.how === 'remove') p.put({ do: 'remove', path: c.path, here: true, ...(files.list.some(f => f.path === c.path) && { before: await p.text(c.path).catch(() => undefined) }) }); else if (c.how === 'move') { p.put({ do: 'move', path: c.path, to: c.to, here: true }); await p.edit(c.to, await files.now(c.to)); }
      else if (c.how === 'edit') await p.edit(c.path, await files.now(c.path)); else await p.add(c.path, await files.now(c.path));
    } catch (x) { if (x.old) throw x; try { rest(path, c, `NOT IN THIS PATCH: ${c.how === 'add' ? 'new' : 'changed'}, and it can't be shown as text: ${x.message}`); } catch { w.wrong.push([path, x.message]); } }
  }
  for (const s of p.steps) s.here = true;
  for (const s of own) try { if (s.raw) { if (!await p.there(s.raw)) { await p.take(s.raw); p.came = true; } continue; } if (s.do === 'edit' && await p.text(s.path) !== s.before) throw new Error('changed meanwhile'); p.put({ ...s }); } catch { lost.push(s); }
  p.lost = lost; if (lost.length > (prop?.lost || []).length) told_lost(lost.length);
  return p;
}
function told_lost(n) { if (n) say(`${n === 1 ? 'A change' : n + ' changes'} of yours no longer ${n === 1 ? 'fits' : 'fit'}, because the file changed meanwhile. ${n === 1 ? 'It is' : 'They are'} kept in the list.`, true); }
async function again(files, now) {
  if (now !== turn) return; const old = world, anew = files.commit !== old.files.commit || !files.commit; let w = old, moved = anew;
  if (anew) { w = await reading(files, now); await w.fill?.(); } let p; try { p = await uncommitted(w, files, [...mine(), ...(prop.lost || [])]); } catch (x) { if (x.old) return; throw x; }      // it changed once more while we were reading: the next files are on their way
  p.held = p.came ? new Set([...(prop.held || []), ...from.strange(w, proposed(p))]) : prop.held; p.undone = prop.undone; const r = await listed(w, p, now); if (r) { w = r; moved = true; await w.fill(); } if (moved) await map.prepare(w); if (now !== turn) return; const typing = pane === 'write', h = map.here; w.files = files; prop = p; if (moved) swapped(w);
  await lay(); map.marks(prop.list); count(); if (typing) return; if (pane === 'proposal') proposal(); else if (pane === 'box' && h) { const n = map.here; n ? box(n, true) : close(); }
}
const whole = at => Proposal.where('#at=' + encodeURIComponent(at));                          // null for the copy of a branch: there the commit is not known
async function address(n) {
  if (held_key) moved(held_key, n?.path);
  if (typeof world.files.live === 'string') { history.replaceState(null, '', '#' + new URLSearchParams({ live: world.files.live, ...(n?.path ? { b: n.path } : {}) })); return; }
  // opened with a token: what is proposed on it holds private words, so it never goes into the address by itself
  if (world.files.closed) { history.replaceState(null, '', '#' + new URLSearchParams({ at: world.files.at, private: '1', ...(n?.path ? { b: n.path } : {}) })); return; }
  // each repository, and each box in it, has an address of its own; a proposal stays in it until it is empty
  if ((mine().length || prop.lost?.length) && whole(world.files.at)) { try { history.replaceState(null, '', await prop.link(undefined, [...prop.steps.filter(s => !s.here), ...(prop.lost || [])])); held = location.hash; } catch { say('What you made here is too big for the address of this page: a reload would lose it. Tap the green button with the changes, then “Save as a file”.', true); } return; }
  const at = world.files.at; if (world.files.owner && n?.path) { history.replaceState(null, '', '#' + new URLSearchParams({ at, b: n.path })); return; }
  if (at.startsWith('github:') && !whole(at)) { history.replaceState(null, '', '#' + at.slice(7)); return; }
  if (!at.startsWith('github:')) { history.replaceState(null, '', location.pathname); return; }
  history.replaceState(null, '', '#' + new URLSearchParams({ at, ...(n?.path ? { b: n.path } : {}) }));
}
const repo = s => { try { from.address(s); return s.trim(); } catch { return null; } }, anyone = s => from.owner(s) || repo(s);          // anyone: a repository, or the name of an account alone
$('open').addEventListener('submit', e => { e.preventDefault(); const r = anyone($('repo').value); if (!r) { say('Write it as owner/repository, or only the name of an organisation, or paste its GitHub address.', true); return; } shut(); open(github(r)); });
// a private repository: GitHub gives it only to somebody with a token. The token lives in this variable alone: not stored, not in the address, gone with a reload or with the next repository
let token = null;                                                  // {for: 'owner/repo', word}
const which = r => { const a = from.address(r); return `${a.owner}/${a.repo}`.toLowerCase(); };
const github = (r, more = {}, hash = '') => async say => {
  const all = from.owner(r); if (all) { token = null; return from.fromOwner(all, { say, open: new URLSearchParams(hash.replace(/^#/, '')).get('b') || '' }); }
  if (token?.for !== which(r)) token = null; const word = token?.word; if (!more.branch) wanted = 'latest';
  try { const f = await from.fromGitHub(r, { ...more, say, ...(word ? { token: word } : {}) }); return word ? { ...f, closed: true } : f; }
  catch (x) { if (word) token = null; if (x.private || x.used && !word) key(r, x.message, more, hash); throw x; }
};
function key(r, why, more = {}, hash = '') {
  const w = el('input', { value: r, placeholder: 'owner/repository', ariaLabel: 'private GitHub repository', spellcheck: false, autocapitalize: 'off' }), i = el('input', { type: 'password', autocomplete: 'off', placeholder: 'github_pat_…', ariaLabel: 'GitHub token' });
  const go = () => { const to = repo(w.value), word = i.value.trim(); if (!to) { say('Write it as owner/repository, or paste its GitHub address.', true); return; } if (!word) { i.focus(); return; } i.value = ''; token = { for: which(to), word }; const same = to === r; open(github(to, same ? more : {}, same ? hash : ''), same ? hash : ''); };
  for (const f of [w, i]) f.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  panel(el('h2', { textContent: 'A private repository' }), why && el('p', { textContent: why + '.' }), w,
    el('p', { textContent: 'It opens here with a GitHub token of yours. Make one that knows only this repository and may only read: under "Repository permissions", set "Contents" to "Read-only".' }),
    el('p', {}, el('a', { href: 'https://github.com/settings/personal-access-tokens/new', target: '_blank', rel: 'noopener noreferrer', textContent: 'Make a token on GitHub' })),
    i, el('div', { className: 'row' }, el('button', { textContent: 'Open with this token', on: go })),
    el('p', { textContent: 'The token and the name go only to GitHub. The token stays in this page and is gone when you reload or open something else.' }),
    el('p', { textContent: 'Without a token: "kindfold open owner/repository" on your computer uses the GitHub access you already have.' }));
}
$('private').addEventListener('click', () => { shut(); key(repo($('repo').value) || '', ''); });
$('folder').addEventListener('click', async () => {
  shut();
  if (!window.showDirectoryPicker) { $('pick').click(); return; }
  let d; try { d = await showDirectoryPicker({ mode: 'read' }); } catch (x) { if (x.name !== 'AbortError') $('pick').click(); return; } open(say => from.fromPicker(d, { say }), '', d);
});
$('pick').addEventListener('change', () => { if ($('pick').files.length) { const L = [...$('pick').files]; open(say => from.fromInput(L, { say })); } $('pick').value = ''; });
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.items?.length) { const f = from.fromDrop(e.dataTransfer); open(() => f); } });
async function own(say) { wanted = 'latest';                                  // this repository lies beside the page, so the first map asks nobody
  const r = await got('own.json', {}, 15000).catch(() => { throw new Error('The network is silent. Reload the page, or open another repository'); }); if (!r.ok) throw new Error('Open a repository, or a folder of your own computer.');
  return from.fromOwn(await r.json());
}
function start() {
  const word = new URLSearchParams(location.hash.slice(1)).get('live'); $('where').disabled = !!word; if (word) { open(say => from.fromLive(word, { say }), location.hash); return; }
  const h = location.hash, at = Proposal.where(h), m = /^github:(.+)@(.+)$/.exec(at || '');
  if (m && new URLSearchParams(h.slice(1)).get('private')) { key(m[1], '', { branch: m[2] }, h); say(''); }
  else if (m) open(async say => { const o = await own(say).catch(() => null); if (o?.at === at) return o; wanted = ''; return github(m[1], { branch: m[2] }, h)(say); }, h);
  else if (at) { waiting = location.hash; open(own).then(() => say(`This link belongs to a folder named "${at.slice(7)}". Open the same folder with "A folder of mine", and the proposal shows on it.`)); }
  else { const org = from.owner((new URLSearchParams(h.slice(1)).get('at') || h.slice(1)).replace(/^github:/, '')), r = org || repo(h.slice(1)); r ? open(github(r, {}, h), org ? h : '') : open(own); }
}
addEventListener('hashchange', () => { const at = Proposal.where(location.hash); if (world && at === world.files.at && location.hash.includes('p=')) trying(async () => { if (prop.list.length && location.hash !== held && !confirm(`${prop.list.length} proposed changes are not handed on yet. Put the ones from this link in their place?`)) return; await linked(location.hash); }); else { came = true; start(); } });

// ---- what to open: what the user pinned, and what was opened lately. Each row says which place it opens
let naming = null;                                         // the pin whose name is being written, in its own row
const place = key => key.startsWith('github:') ? 'github.com/' + key.slice(7) : 'a folder of this computer';
function doors() {
  const q = $('repo').value.trim().toLowerCase(), fits = e => !q || (e.key + ' ' + e.name).toLowerCase().includes(q), P = pins().filter(fits), kept = new Set(pins().filter(e => !e.at).map(e => e.key)), L = lately().filter(e => fits(e) && !kept.has(e.key)), was = new Map(lately().map(e => [e.key, e]));
  const row = (e, ...more) => el('div', { className: 'door' }, el('button', { on: () => { shut(); back({ ...(was.get(e.key) || e), at: e.at }); } }, el('b', { textContent: e.name }), el('small', { textContent: place(e.key) + (e.closed ? ' · private' : '') + (e.box ? ` · at ${e.box}` : '') })), ...more), small = (textContent, ariaLabel, go, className = '') => el('button', { textContent, ariaLabel, title: ariaLabel, className, on: () => { go(); doors(); } });
  $('lists').replaceChildren(...(P.length ? [el('h3', { textContent: 'Pinned' }), ...P.map(e => naming && same(naming, e) ? renaming(e) : row(e,
      e.key.includes('/') && e.key.startsWith('github:') && el('button', { className: 'state', textContent: `${e.at ? short_at(e.at) : 'latest'} ▾`, title: 'Pin it to a branch, a tag or a commit', ariaLabel: `${e.name} opens at ${e.at ? stays(e.at) : 'the latest state'}. Choose another one`, on: () => trying(() => pinned_at(e, was.get(e.key))) }),
      small('✎', `Give ${e.name} another name`, () => { naming = e; }), small('★', `Take ${e.name} off your pinned list`, () => unpin(e), 'pinned')))] : []),
    ...(L.length ? [el('h3', { textContent: 'Opened lately' }), ...L.map(e => row(e, small('☆', `Pin ${e.name}`, () => pin(e)), small('✕', `Forget ${e.name}`, () => forget(e.key))))] : []));
}
const hex = at => /^[0-9a-f]{40}$/.test(at), short_at = at => hex(at) ? short(at) : visible(at), stays = at => hex(at) ? `commit ${short(at)}` : visible(at);
/** a pin's row while its name is written: Enter or ✓ keeps it, Escape or ✕ leaves it as it was */
function renaming(e) {
  const i = el('input', { value: e.name, ariaLabel: `New name for ${e.name}`, maxLength: 80, dir: 'auto' }), end = keep => { if (naming !== e) return; naming = null; const n = i.value.trim(); if (keep && n) pin({ ...e, name: n }); doors(); };
  i.addEventListener('keydown', k => { if (k.key === 'Enter') { k.preventDefault(); end(true); } else if (k.key === 'Escape') { k.stopPropagation(); end(false); } });
  setTimeout(() => { i.focus(); i.select(); }); return el('div', { className: 'door naming' }, i, el('button', { textContent: '✓', title: 'Keep this name', ariaLabel: 'Keep this name', on: () => end(true) }), el('button', { textContent: '✕', title: 'Leave the old name', ariaLabel: 'Leave the old name', on: () => end(false) }));
}
/** which state a pin opens: tapped here, it stays there; nothing is opened */
async function pinned_at(e, was) {
  shut(); const r = e.key.slice(7); if (was?.closed && token?.for !== r.toLowerCase()) throw new Error('This repository is private: open it first, then choose the branch or commit here');
  const tail = at => at ? ` at ${short_at(at)}` : '', set = at => { pin({ ...e, name: e.at && e.name.endsWith(tail(e.at)) ? e.name.slice(0, -tail(e.at).length) + tail(at) : e.name, at }, undefined, e); close(); doors(); $('doors').hidden = false; $('where').setAttribute('aria-expanded', 'true'); };
  await choosing({ at: 'github:' + r }, { title: `Which state of ${e.name}?`, says: () => 'Your pin opens at what you tap here. A branch moves on; a commit always stays the same.', on: e.at || '', top: [['', 'latest', 'always the newest state of the main branch']], go: (id, name, sort) => set(sort === 'commit' ? id : name && id ? name : '') });
}
function shut() { $('doors').hidden = true; naming = null; $('where').setAttribute('aria-expanded', 'false'); $('repo').blur(); }
$('where').addEventListener('click', () => { if (!$('doors').hidden) { shut(); return; } $('found').hidden = true; $('repo').value = ''; doors(); $('doors').hidden = false; $('where').setAttribute('aria-expanded', 'true'); if (innerWidth >= 900) $('repo').focus(); });
$('lists').addEventListener('pointerdown', e => e.stopPropagation());

// ---- which state of it: a branch, a tag or a commit. GitHub is asked only when somebody taps here
const short = id => String(id || '').slice(0, 7);
let branch = '';                                           // the name under which this commit was chosen; without one, the commit itself stands there
function versioned() { const f = world.files, id = /@([0-9a-f]{40})$/.exec(f.at)?.[1] || f.commit || '', can = !!f.versions || f.at.startsWith('github:') && f.live === undefined && !f.owner; $('version').hidden = !can; $('version').firstChild.textContent = branch || short(id) || 'version'; }
$('version').addEventListener('click', () => trying(async () => {
  const f = world.files, r = f.at.startsWith('github:') ? f.at.slice(7).replace(/@.*$|\/tree\/.*$/, '') : null, key = 'github:' + r, at = branch === 'latest' ? '' : branch || /@([0-9a-f]{40})$/.exec(f.at)?.[1] || '', e = { key, name: world.name + (at ? ` at ${short_at(at)}` : ''), at };
  shut(); await choosing(f, { title: 'Which branch or commit?', says: V => 'You look at ' + (V.now.name ? `"${V.now.name}", commit ` : 'commit ') + short(V.now.id) + '. Tap another one to see the map as it is there.', on: null,
    more: r && el('p', {}, el('button', { className: 'soft', textContent: pins().some(p => same(p, e)) ? '★ This state is in your pinned list' : '☆ Pin this state', on: x => { const b = x.currentTarget, off = pins().some(p => same(p, e)); off ? unpin(e) : pin(e); b.textContent = off ? '☆ Pin this state' : '★ This state is in your pinned list'; } })),
    go: (id, name, sort) => { wanted = sort === 'commit' ? '' : name; if (r) open(github(r, { branch: id })); else open(() => f.version(id), '', f.handle || null); } });
}));
/** the list of branches, tags and last changes, and what a tap on one does: go(id, name, 'branch' | 'tag' | 'commit') */
async function choosing(f, { title, says, on, top = [], more, go }) {
  const now = turn; panel(el('h2', { textContent: title }), el('p', { textContent: 'asking for the branches …' })); pane = 'version'; const mine = /^github:([^@]+?)(?:@|\/tree\/|$)/.exec(f.at)?.[1], V = await from.versions(f, { token: mine && token?.for === which(mine) ? token.word : '' }); if (now !== turn) return; if (!V) { close(); say('There is no history here to choose from.', true); return; }
  const row = (id, name, small, sort) => el('button', { className: 'pick' + ((on === null ? id === V.now.id : on === (sort === 'commit' || !id ? id : name)) ? ' on' : ''), on: () => go(id, name, sort) }, el('b', { textContent: visible(name) }), small && el('small', { textContent: ' ' + visible(small) })), old = el('div', {}, el('p', { textContent: 'asking for the last changes …' }));
  panel(el('h2', { textContent: title }), el('p', { textContent: says(V) }), more, ...top.map(t => row(...t)), el('h3', { textContent: 'Branches' }), ...V.branches.map(b => row(b.id, b.name, b.name === V.first ? 'the main one' : '', 'branch')), V.tags.length > 0 && el('h3', { textContent: 'Tags' }), ...V.tags.map(t => row(t.id, t.name, '', 'tag')), V.more && el('p', { textContent: 'There are more than these.' }), el('h3', { textContent: `Last changes${V.now.name ? ` on ${V.now.name}` : ''}` }), old); pane = 'version';
  const C = await V.commits(V.now.name || V.now.id || undefined); if (pane === 'version' && old.isConnected) old.replaceChildren(...C.map(c => row(c.id, c.says, `${short(c.id)} · ${c.when.toLocaleDateString()} · ${c.who}`, 'commit')));
}
async function back(e) {
  const at = e.box ? '#' + new URLSearchParams({ b: e.box }) : '';
  if (e.key.startsWith('github:')) { const r = e.key.slice(7), more = e.at ? { branch: e.at } : {}; if (e.closed && token?.for !== r.toLowerCase()) { key(r, '', more, at); return; } if (e.at) wanted = hex(e.at) ? '' : e.at; open(github(r, more, at), at); return; }
  const d = await folder(e.key); if (!d) { say('This browser no longer knows where that folder is. Choose it with "A folder of mine".', true); return; }
  try { if (await d.requestPermission?.({ mode: 'read' }) === 'denied') { say('The browser may not read that folder now.', true); return; } } catch { say('The browser may not read that folder now.', true); return; }
  open(say => from.fromPicker(d, { say }), at, d);
}
$('repo').addEventListener('input', doors); $('doors').addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
addEventListener('keydown', e => { if (e.key === '/' && !e.ctrlKey && !e.metaKey && !/^(input|textarea)$/i.test(document.activeElement?.tagName || '')) { e.preventDefault(); $('find').focus(); $('find').select(); } });

// ---- where one is
let last = null;
/** the boxes around this place whose own title is out of sight; one that can be read on the map isn't written over it a second time */
function crumbs(n) { const L = []; for (; n; n = n.up) if (map.box(n).y < 0) L.unshift(n); if (last && L.length === last.length && L.every((k, i) => k === last[i])) return; last = L; $('crumbs').replaceChildren(...L.map(k => el('button', { textContent: k.name, on: () => map.go(k) }))); }
for (const b of $('zoom').children) b.addEventListener('click', () => { const z = +b.dataset.z; z ? map.zoom(z) : map.whole(); });

// ---- finding
$('find').addEventListener('input', () => {
  const q = $('find').value.trim().toLowerCase(), F = $('found'); if (!q || !world) { F.hidden = true; return; }
  const L = world.nodes.map(n => { const a = n.name.toLowerCase(), i = a === q ? 0 : a.startsWith(q) ? 1 : a.includes(q) ? 2 : n.path.toLowerCase().includes(q) ? 3 : (n.says || '').toLowerCase().includes(q) ? 4 : 9; return [i, n]; }).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1].path.length - b[1].path.length);
  F.replaceChildren(el('button', { disabled: true }, el('small', { textContent: L.length ? `${L.length} found${L.length > 40 ? ', the first 40' : ''}` : 'nothing of that name' })), ...L.slice(0, 40).map(([, n]) => el('button', { on: () => { F.hidden = true; $('find').blur(); visit(n); } }, el('b', { textContent: n.name }), ' ', el('small', { textContent: `${plain(n.kind)} · ${n.path || world.name}` })))); F.hidden = false;
});
$('find').addEventListener('keydown', e => { if (e.key === 'Escape') { $('found').hidden = true; $('find').blur(); } if (e.key === 'Enter') $('found').children[1]?.click(); });
$('map').addEventListener('pointerdown', () => { $('found').hidden = true; shut(); });
function visit(n) { map.select(n); box(n); map.go(n); }

// ---- the panel: what a box says, and what one can do with it
// what somebody is writing and has not applied: another box, the cross or another map takes the panel away, not the words
let penned = null; const drafts = new Map();                // penned: {path, key, t, get}   drafts: key → {t, text}
function put_by() { const w = penned; penned = null; if (!w) return; const text = w.get(); if (text === w.now) return; drafts.set(w.key, { t: w.t, text }); say(`What you wrote in ${w.path} is kept: tap Edit there to go on.`); }
function panel(...kids) { put_by(); const p = $('panel'), was = p.hidden; p.replaceChildren(el('button', { className: 'x soft', textContent: '✕', ariaLabel: 'close', on: () => { map.select(null); close(); } }), ...kids.filter(Boolean)); p.hidden = false; p.scrollTop = 0; pane = p.querySelector('textarea,input') ? 'write' : ''; $('map').parentElement.classList.add('side'); return was; }
function close() { put_by(); pane = ''; $('panel').hidden = true; $('panel').classList.remove('big'); $('map').parentElement.classList.remove('side'); $('lines').classList.toggle('on', shown.size > 0); }
// README.md, five times over, says nothing: a name that several boxes carry, or that every folder has, stands with its folder
const EVERYWHERE = /^(readme|index|about|license|changelog|contributing|makefile|dockerfile|package|__init__|main|mod)(\.\w+)?$/i;
function named(n, among = []) { if (!n.up || !EVERYWHERE.test(n.name) && !among.some(m => m !== n && m.name === n.name)) return n.name; return `${n.up.name} / ${n.name}`; }
const link = (n, among) => el('button', { className: 'to', textContent: named(n, Array.isArray(among) ? among : []), title: n.path, on: () => visit(n) });
const cut = t => t.length > 60000 ? t.slice(0, 60000) + '\n… the rest is longer than this panel shows' : t;
const files_of = n => [...new Set([n.file, ...(n.md || []), n.readme].filter(Boolean))];
function box(n, again) {
  if (n.ghost) { proposal(); return; } if (!again && !prop.list.length) address(n);
  const text = el('div');
  panel(el('h2', { textContent: n.name }), el('small', { textContent: `${plain(n.kind)}${n.path ? ' · ' + n.path : ''}` }), n.says && el('p', { textContent: n.says }), asked?.on.get(n)?.text && el('div', { className: 'one', style: { '--l': asked.on.get(n).yes ? '#0b6b3a' : '#b3261e' } }, el('b', { textContent: asked.asks + ' ' }), asked.on.get(n).text),
    el('div', { className: 'row' }, el('button', { textContent: 'Zoom to it', title: 'Fill the map with this box', on: () => map.go(n) }), n.up && el('button', { className: 'soft', textContent: `↑ ${n.up.name}`, title: 'The box around this one', ariaLabel: `Go to the box around it: ${n.up.name}`, on: () => visit(n.up) })), ...editing(n),
    ...told_side(n, text),
    n.shape && !n.plain && el('p', {}, el('small', { textContent: `Drawn by "${n.shape.name}"${n.shape.library ? ` of the library "${n.shape.library}"` : ''}. What the drawing says is that program's word.` })));
  const texts = () => text.replaceChildren(...(n.texts || []).map(([f, t]) => el('div', {}, el('h3', { textContent: f }), isMarkdown(f) ? asRead(cut(t)) : el('pre', { textContent: cut(t) }))));
  texts(); if (n.load && !n.got && !again) Promise.resolve(n.load()).then(() => { map.changed(n); if (map.here === n && $('panel').contains(text)) box(n, true); }, x => text.append(el('p', { textContent: x.message }))); address(n); pane = 'box';
}
/** the rows that the box's kind asks for (side.js), as the page shows them */
function told_side(n, text) {
  const S = side(n, world), i = S.findIndex(r => r.rest), out = [];
  const one = r => {
    if (r.part === 'libraries') return lent(n) ? [] : libraries(n); if (r.part === 'lay') return !world.files.owner && !lent(n) && n.kids.filter(k => !k.ghost).length > 1 && where_lay(n) ? [lying(n)] : []; if (r.part === 'texts') return [text];
    if (r.part === 'inside') return n.kids.length ? [el('h3', { textContent: `Inside: ${n.kids.length}` }), el('div', { className: 'row' }, ...n.kids.slice(0, 80).map(k => el('button', { className: 'to', textContent: k.name, title: k.path, on: () => visit(k) })), n.kids.length > 80 && `… ${n.kids.length - 80} more on the map`)] : [];
    if (r.part === 'link') return [el('div', { className: 'one', style: { '--l': colour(r.colour) } }, el('b', { textContent: r.title }), r.says && el('small', { textContent: r.says }), el('div', { className: 'ties' }, ...r.links.slice(0, 60).map(([x, s]) => el('div', {}, link(x, r.links.map(y => y[0])), s ? ` ${s}` : '')), r.links.length > 60 && `… ${r.links.length} in all`))];
    if (r.part === 'question') return [el('div', { className: 'one', style: { '--l': r.yes ? '#0b6b3a' : '#b3261e' } }, el('b', { textContent: r.title + ' ' }), r.value)];
    if (r.part === 'kind') return [el('p', {}, el('small', { textContent: `${/^[aeiou]/i.test(r.title) ? 'An' : 'A'} ${r.title}: ${r.value}` })), r.why && el('p', {}, el('small', { textContent: r.why }))].filter(Boolean);
    const v = r.value; if (r.show === 'count') return [el('p', {}, el('b', { textContent: r.title + ': ' }), String([].concat(v).length))];
    if (Array.isArray(v) && v.every(x => x && typeof x === 'object' && !Array.isArray(x))) { const C = [...new Set(v.flatMap(x => Object.keys(x)))]; return [el('h3', { textContent: r.title, title: r.says }), el('div', { className: 'table' }, el('table', {}, el('tr', {}, ...C.map(c => el('th', { textContent: plain(c) }))), ...v.slice(0, 200).map(x => el('tr', {}, ...C.map(c => el('td', { textContent: Array.isArray(x[c]) && x[c].every(y => typeof y !== 'object') ? x[c].join(' · ') : told(x[c] ?? '') })))))), v.length > 200 && el('p', {}, el('small', { textContent: `… ${v.length} in all` }))].filter(Boolean); }
    return [el('p', { title: r.says }, r.title && el('b', { textContent: r.title + ': ' }), typeof v === 'object' && !(Array.isArray(v) && v.every(x => typeof x !== 'object')) ? el('pre', { textContent: told(v) }) : [].concat(v).join(' · '))];
  };
  S.forEach((r, j) => { const L = one(r); if (j >= i && i >= 0 && L.length && !out.rest && L[0] !== text) { out.rest = true; out.push(el('h3', { className: 'rest', textContent: 'Also in here' })); } out.push(...L); }); return out;
}
// the list of libraries stands in the first about.toml of a project: what each one brings, and how often it is used here
const isList = n => n.data?.uses && typeof n.data.uses === 'object' && !Array.isArray(n.data.uses), may_list = n => n.concept && n.scope && n.path === (n.scope.at || '') && !n.closed, about_of = n => from.describing(n);
const LIBRARY = 'KindFoldMap/kindfold-library/', OURS = [['thinking', 'pictures, ideas, questions, choices'], ['doing', 'actions, steps, tasks, people'], ['telling', 'a day on a time scale, a talk'], ['software', 'projects, parts, classes, functions'], ['shapes', 'swimlanes, tables and other ways of drawing']];
function libraries(n) {
  const W = n.scope?.forms.words, list = isList(n) ? n.data.uses : {}; if (!may_list(n) || !W) return []; const sorts = [['kind', 'Kinds'], ['link', 'Relationships'], ['shape', 'Ways of drawing'], ['view', 'Questions']], here = world.nodes.filter(m => m.concept && m.scope === n.scope);
  const all = Object.entries(list).map(([a, v]) => {
    const from = typeof v === 'string' ? v : v?.from, off = el('button', { className: 'to', textContent: 'Take it off', ariaLabel: `Take ${a} off the list`, on: () => list_to(n.path, a, null) }), u = W.first.uses.get(a);
    if (!u) return el('div', { className: 'one', style: { '--l': '#b3261e' } }, el('b', { textContent: a }), ' could not be read. ', off);
    const every = Object.keys(u.lib.forms), got = every.filter(f => (!u.take || u.take.includes(f)) && !u.leave.includes(f)), used = here.filter(m => W.source[m.kind] === u.lib.at).length, tied = here.reduce((k, m) => k + m.links.filter(l => !l.found && W.source[l.name] === u.lib.at).length, 0);
    const pick = f => { const now = got.includes(f) ? got.filter(x => x !== f) : [...got, f]; list_to(n.path, a, now.length === every.length ? from : now.length ? u.take ? { from, take: every.filter(x => now.includes(x)) } : { from, leave: every.filter(x => !now.includes(x)) } : null); };
    return el('div', { className: 'one', style: { '--l': '#1f5fbf' } }, el('b', { textContent: a }), ` ${got.length < every.length ? `${got.length} of its ${every.length} words are taken` : 'everything it gives is taken'}; used here: ${used} ${used === 1 ? 'box' : 'boxes'}, ${tied} ${tied === 1 ? 'relationship' : 'relationships'} `, off,
      ...sorts.map(([is, title]) => [title, every.filter(f => u.lib.forms[f].is === is)]).filter(x => x[1].length).map(([title, L]) => el('div', { className: 'row', role: 'group', ariaLabel: `${title} of ${a}` }, el('small', { textContent: title }), ...L.map(f => el('button', { className: 'to' + (got.includes(f) ? ' on' : ''), textContent: plain(f), ariaPressed: String(got.includes(f)), on: () => pick(f) })))));
  });
  const field = el('input', { placeholder: 'owner/repository/folder', ariaLabel: 'Address of a library', autocapitalize: 'off', autocomplete: 'off', spellcheck: false }), put = (at, name = at.split('@')[0].split('/').pop()) => list_to(n.path, name in list ? `${name}-2` : name, at);
  const form = el('form', { className: 'row' }, field, el('button', { textContent: 'Put it on the list' })); form.addEventListener('submit', e => { e.preventDefault(); const at = field.value.trim(); if (!/^[\w.-]+\/[\w.-]+(\/[\w.-]+)*(@[\w.\/-]+)?$/.test(at)) say('Write the address of a library as owner/repository/folder.', true); else put(at); });
  const known = Object.values(list).map(v => String(typeof v === 'string' ? v : v?.from)), rest = OURS.filter(([k]) => !(k in list) && !known.some(v => v.replace(/@.*/, '').endsWith('kindfold-library/' + k)));
  return [el('h3', { textContent: 'Libraries on its list' }), all.length ? el('p', {}, el('small', { textContent: 'Tap a word to leave it out or to take it again. The map obeys at once; it is a proposal, your file stays as it is.' })) : el('p', { textContent: 'None: it knows only its own words. A library brings kinds, relationships, ways of drawing and questions.' }), ...all, el('p', {}, el('b', { textContent: 'Add one' })), form,
    rest.length > 0 && el('div', { className: 'row' }, el('small', { textContent: 'for example' }), ...rest.map(([k, s]) => el('button', { className: 'to', title: s, on: () => put(LIBRARY + k, k) }, `+ ${k}`, el('small', { textContent: ` ${s}` }))))];
}
/** one library on the list, off it, or only some of its words: a proposal in the first about.toml, and one stays on the box */
function list_to(path, name, value) {
  return next = next.then(() => trying(async () => {
    const n = world.nodes.find(n => n.path === path); if (!n) return; const p = about_of(n), i = $('panel').scrollTop; say('');
    const text = uses(await prop.text(p), name, value);
    if (prop.steps[prop.steps.length - 1]?.lists === p) prop.undo();                          // trying one after the other leaves one proposal, and none when all is as before
    if (text !== await prop.text(p)) { await prop.edit(p, text); prop.steps[prop.steps.length - 1].lists = p; } await changed(); const m = world.nodes.find(n => n.path === path); if (m) { map.select(m); box(m); $('panel').scrollTop = i; }
  }));
}
function told(v, d = 0) { const s = '  '.repeat(d); if (Array.isArray(v)) return v.map(x => typeof x === 'object' ? told(x, d) : s + x).join('\n'); if (v && typeof v === 'object') return Object.entries(v).map(([k, x]) => typeof x === 'object' ? `${s}${plain(k)}:\n${told(x, d + 1)}` : `${s}${plain(k)}: ${x}`).join('\n'); return s + v; }

// signs that nobody sees, or that turn the writing round, are written out
const visible = t => t.replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, c => `⟨${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}⟩`);

// ---- what could not be read
function wrong() { const L = world.wrong; $('wrong').hidden = !L.length; $('wrong').textContent = `${L.length} not read`; }
$('wrong').addEventListener('click', () => panel(el('h2', { textContent: 'Not read, or not as meant' }), ...world.wrong.slice(0, 200).map(([p, x]) => el('p', {}, el('b', { textContent: (p || world.name) + ' ' }), x)), world.wrong.length > 200 && `… ${world.wrong.length} in all`));

// ---- asking: the boxes that answer stay bright and carry their answer, all others fade
$('ask').addEventListener('click', () => {
  panel(el('h2', { textContent: 'Ask the map' }), asked && el('button', { className: 'soft', textContent: 'No question: show everything', on: () => { asked = null; map.answers(null); $('ask').classList.remove('on'); close(); } }),
    el('div', { className: 'row' }, ...questions(world).map(q => el('button', { className: 'to' + (asked?.name === q.name ? ' on' : ''), textContent: `${q.asks} (${q.on.size})`, on: () => {
      asked = q; $('ask').classList.add('on'); map.answers(q.on); map.whole(); const L = [...q.on], no = L.filter(([, a]) => !a.yes);
      panel(el('h2', { textContent: q.asks }), el('p', { textContent: `${L.length} boxes` + (no.length ? `, ${no.length} without an answer` : '') }), el('button', { className: 'soft', textContent: '← all questions', on: () => $('ask').click() }), ...[...no, ...L.filter(([, a]) => a.yes)].map(([n, a]) => el('div', { className: 'one', style: { '--l': a.yes ? '#0b6b3a' : '#b3261e' } }, link(n), a.text && ' ' + a.text)));
    } }))));
});

// ---- lines
$('lines').addEventListener('click', () => {
  if (!world) return; const N = new Map(); for (const n of world.nodes) for (const l of n.links) { const o = N.get(l.name) || { l, c: 0, out: 0, says: '' }; o.c++; if (home(n) !== home(l.to)) o.out++; o.says ||= n.scope?.forms.links[l.name]?.says || ''; N.set(l.name, o); }
  const rows = [], out = [...N.values()].reduce((s, o) => s + o.out, 0), show = () => { map.lines(shown.size ? shown : null, { across: beyond && shown.size > 0 }); $('lines').classList.toggle('on', shown.size > 0); for (const f of rows) f(); }, all = on => { for (const k of N.keys()) on ? shown.add(k) : shown.delete(k); show(); };
  panel(el('h2', { textContent: 'Lines' }), el('p', { textContent: N.size ? 'A line joins two boxes that have to do with each other, and its word says how. Tick a sort to see all its lines on the map. A tap on a box shows only the lines of that box.' : 'Nothing in here points at anything else, as far as the map can tell.' }),
    N.size > 1 && el('div', { className: 'row' }, el('button', { className: 'soft', textContent: 'Show all', on: () => all(true) }), el('button', { className: 'soft', textContent: 'Hide all', on: () => all(false) })),
    out > 0 && (() => { const i = el('input', { type: 'checkbox', checked: beyond, ariaLabel: 'Only between repositories' }); i.addEventListener('change', () => { beyond = i.checked; if (beyond && ![...shown].some(k => N.get(k)?.out)) for (const [k, o] of N) if (o.out) shown.add(k); show(); });
      return el('label', { className: 'line sort', style: { '--l': '#1c1c22' } }, i, el('span', {}, el('b', { textContent: 'Only between repositories' }), ` ${out}`, el('small', { textContent: 'What the repositories have to do with each other, from border to border. Tap a line: it says how, and how often.' }))); })(),
    ...[...N].sort((a, b) => b[1].c - a[1].c).map(([k, { l, c, out, says }]) => { const i = el('input', { type: 'checkbox', ariaLabel: `Lines: ${plain(k)}` }), many = el('span', {}), f = () => { i.checked = shown.has(k); many.textContent = ` ${beyond ? out : c}`; }; rows.push(f); f(); i.addEventListener('change', () => { i.checked ? shown.add(k) : shown.delete(k); show(); });
      return el('label', { className: 'line sort', style: { '--l': colour(l.colour) } }, i, el('span', {}, el('b', { textContent: plain(k) }), many, says && el('small', { textContent: visible(String(says)) }))); }));
});

// ---- proposing: nothing is changed in the folder; what one proposes is collected, and handed on or written by oneself
// how the inside of a box lies is chosen on the box itself; the choice is a proposal like any other, one line in the file that speaks for the box
const where_lay = from.describing;                             // the file that speaks for a box, or where its words would go (home.js)
const lying = n => el('div', { className: 'row', role: 'group', ariaLabel: 'How the inside lies' }, el('b', { textContent: 'Inside runs' }), ...[['down', '↓ down'], ['right', '→ right'], ['bag', 'as a bag']].map(([k, t]) => el('button', { className: 'to' + ((n.lay || 'bag') === k ? ' on' : ''), textContent: t, ariaPressed: String((n.lay || 'bag') === k), on: () => lie(n.path, k) })));
function lie(path, k) {
  return next = next.then(() => trying(async () => {
    const n = world.nodes.find(n => n.path === path); if (!n) return; const p = where_lay(n), last = prop.steps[prop.steps.length - 1];
    if (last?.lies === p) prop.undo();                                                        // trying one after the other leaves one proposal, not three
    await lay(); if ((n.lay || 'bag') !== k) { const there = prop.now().has(p); if (there) await prop.edit(p, layTo(await prop.text(p), k)); else await prop.add(p, layTo('', k)); prop.steps[prop.steps.length - 1].lies = p; }
    say(''); await changed(); if (map.here) box(map.here, true); map.go(n);
  }));
}
/** the map obeys a proposed layout at once, and the old one when the proposal is taken back */
async function lay() {
  const now = prop.now();
  for (const n of world.nodes) { const p = where_lay(n), f = p && now.get(p); if (n.layWas === undefined) { if (!f || f.text === undefined) continue; n.layWas = n.lay || ''; } n.lay = f && f.text !== undefined && layOf(f.text) || n.layWas || undefined; }
}
/** the repository opened inside this one that a box belongs to, or nothing when it is our own */
function lent(n) { while (n && !n.sub?.open) n = n.up; return n; }
// what one can do with a box stands on the box itself
function editing(n) {
  if (n.border) return [el('p', { textContent: `Another repository, ${n.border}. It isn't in this map; these lines lead into it.` }), !n.border.startsWith('./') && el('button', { textContent: 'Open that repository', on: () => open(github(n.border)) })].filter(Boolean);
  if (world.files.owner && !n.closed) {                    // a whole organisation is only looked at: a change belongs to one repository
    let u = n; while (u && !u.sub) u = u.up; if (!u) return [el('p', { textContent: 'Each box in here is a repository of its own. Tap one to open it in its place.' })];
    return [el('p', {}, el('button', { className: 'to', textContent: `Open ${u.sub.path} by itself to change it`, on: () => open(github(u.sub.repo || u.sub.open.at.slice(7), {})) }))];
  }
  if (n.closed) return [el('p', { textContent: n.sub?.why || 'What lies in here is not opened.' }), n.sub && !n.sub.open && el('button', { textContent: 'Open this repository here', on: () => trying(async () => { say('opening …'); const f = await from.openSub(world.files, n.path); await open(async () => f, '#' + new URLSearchParams({ b: n.path })); }) })].filter(Boolean);
  const inner = lent(n); if (inner) {                      // a change belongs to the repository it is made in, so nothing in here can be changed from outside
    const m = /^github:([^@]+)/.exec(inner.sub.open.at), t = n === inner ? 'This is another repository, opened inside this one. ' : `This belongs to another repository, ${inner.name}. `;
    return [m ? el('p', {}, t, el('button', { className: 'to', textContent: 'Open it by itself to change it', on: () => open(github(m[1], { branch: inner.sub.id })) }) ) : el('p', { textContent: t + 'To change it, open its folder by itself.' })];
  }
  const F = files_of(n).filter(f => prop.now && world.files.list.some(x => x.path === f) || prop.now().has(f)), folder = n.dir !== undefined, dir = folder ? n.path : (n.file || '').split('/').slice(0, -1).join('/'), self = n.of || (folder || n.path === n.file ? n.path : ''), pre = dir ? dir + '/' : '', b = (textContent, on, title) => el('button', { className: 'soft', textContent, title, on });
  return [el('div', { className: 'row edit', role: 'group', ariaLabel: 'Change it' }, ...F.slice(0, 5).map(f => b(F.length > 1 ? `✎ ${f.split('/').pop()}` : '✎ Edit', () => edit(f), `Edit ${f}`)), !n.concept && from.describing(n) && !prop.now().has(from.describing(n)) && b('✎ Say what this is', () => describe(n), 'Give it a name and a sentence; they lie in a file of their own'), folder && b('+ New file in here', () => ask('A new file', pre, 'What stands in it', async (p, t) => prop.add(p, t), true)),
    self && b('Rename or move …', () => ask('Its new place and name', self, null, async p => prop.move(self, p))), self && b('Delete', () => done(() => prop.remove(self)), 'Only on this map for now; ↶ brings it back'), b('Add a remark', () => ask(null, null, 'Your remark (it goes along with your changes and alters no file)', async (_, t) => prop.note(self || n.file || world.files.list[0].path, t)))),
    prop.list.length ? null : el('p', {}, el('small', { textContent: 'Try it: nothing is changed for real. Each change shows on the map. ↶ takes it back, and the green button lists all of them.' }))].filter(Boolean);
}
/** the first words about an ordinary file or folder: what it is called and what it is good for. They go where describing() says, and the file itself stays as it is */
function describe(n) {
  const name = el('input', { value: n.name, ariaLabel: 'Name' }), what = el('input', { placeholder: 'in one sentence, what it is good for', ariaLabel: 'What it is good for' }), K = Object.keys(n.scope?.forms?.kinds || world.forms?.kinds || {}).filter(k => !(k in (world.reader?.packed || {}))), is = el('select', { ariaLabel: 'Kind' }, el('option', { value: 'thing', textContent: 'no special kind' }), ...K.map(k => el('option', { value: k, textContent: plain(k) }))), q = v => JSON.stringify(v);
  panel(el('h2', { textContent: `What is ${n.name}?` }), el('h3', { textContent: 'Name' }), name, el('h3', { textContent: 'What it is good for' }), what, K.length > 0 && el('h3', { textContent: 'Kind' }), K.length > 0 && is,
    el('div', { className: 'row' }, el('button', { textContent: 'Apply to the map', on: () => done(async () => { if (!what.value.trim()) { say('One sentence is needed: what is it good for?', true); return false; } await prop.add(from.describing(n), `is = ${q(is.value)}\nname = ${q(name.value.trim() || n.name)}\npromise = ${q(what.value.trim())}\n`); }) }), el('button', { className: 'soft', textContent: 'Cancel', on: () => box(n) })));
  $('panel').classList.add('big'); what.focus();
}
// the keyboard of a phone lies over the page: the panel stands above it, so that the buttons and the line one writes stay in sight
if (globalThis.visualViewport) for (const w of ['resize', 'scroll']) visualViewport.addEventListener(w, () => {
  const v = visualViewport, over = v.scale > 1.05 ? 0 : Math.round(innerHeight - v.height - v.offsetTop), P = $('panel').style; if (over > 80) { P.setProperty('--keys', over + 'px'); P.setProperty('--free', Math.round(v.height - 8) + 'px'); } else { P.removeProperty('--keys'); P.removeProperty('--free'); }
});
/** a text is written where one reads it (sheet.js); "As in the file" shows the same text with all its signs, and so does every file that is neither Markdown nor .toml */
async function edit(path) {
  await trying(async () => {
    const key = world.name + ' ' + path, old = drafts.get(key), t = old ? old.t : await prop.text(path), crs = (t.match(/\r\n/g) || []).length, ends = (t.match(/\r|\n/g) || []).length - crs; if (crs && ends !== crs || t.replace(/\r\n/g, '').includes('\r')) throw new Error(`${path} mixes two kinds of line ends; changing it here would change every line`);
    const crlf = crs > 0, toml = path.endsWith('.toml'), can = (toml || isMarkdown(path)) && t.length < 200000; const file = t.replace(/\r\n/g, '\n'); let now = old ? old.text : file, get; drafts.delete(key); if (old) say('');
    const show = plain => {
      const S = plain ? null : sheet(now, { toml }), a = plain && el('textarea', { value: now, spellcheck: false, ariaLabel: path }); get = () => S ? S.text() : a.value;
      panel(el('h2', { textContent: path }), old && el('p', {}, 'What you wrote here before is still in it. ', el('button', { className: 'soft', textContent: 'Begin again from the file', on: () => { penned = null; edit(path); } })), S?.bar, S ? S.node : a, el('div', { className: 'row foot' }, el('button', { textContent: 'Apply to the map', on: () => done(async () => {
        const text = get(), whole = crlf ? text.replace(/\n/g, '\r\n') : text; if (whole === t) { say('Nothing was changed.'); return false; }
        if (await prop.text(path) !== t) { say(`${path} was changed meanwhile, so this is not proposed yet. Copy your text, then open the file again.`, true); return false; } await prop.edit(path, whole); penned = null;
      }) }), el('button', { className: 'soft', textContent: 'Cancel', title: 'Leaves the file as it is; what you wrote here goes', on: () => { penned = null; map.here ? box(map.here) : close(); } }), can && el('button', { className: 'soft', textContent: plain ? 'As one reads it' : 'As in the file', title: plain ? 'Headings, lists and bold words as they look' : 'With every sign that stands in the file', on: () => { now = get(); penned = null; show(!plain); } })));
      $('panel').classList.add('big'); pane = 'write'; penned = { path, key, t, now: file, get };
    };
    show(!can);
  });
}
function ask(one, value, two, go, end) {
  const i = one && el('input', { value, ariaLabel: one, autocapitalize: 'off', spellcheck: false, style: { width: '100%' } }), a = two && el('textarea', { ariaLabel: two });
  panel(one && el('h3', { textContent: one }), i, two && el('h3', { textContent: two }), a, el('div', { className: 'row' }, el('button', { textContent: 'Apply to the map', on: () => done(() => go(i?.value.trim(), a && (end && a.value && !a.value.endsWith('\n') ? a.value + '\n' : a.value))) }), el('button', { className: 'soft', textContent: 'Cancel', on: () => map.here ? box(map.here) : close() }))); $('panel').classList.add('big'); (i || a).focus();
}
function done(go) { return next = next.then(() => trying(async () => { if (await go() === false) return; say(''); await changed(); proposal(); })); }      // one after the other with what comes from the folder
function count() { const k = prop.size + (prop.lost || []).length; const b = prop.canBack, f = prop.canForth; $('changes').hidden = !k && !f; $('map').parentElement.classList.toggle('changed', k > 0 || !!f); $('proposal').textContent = k === 1 ? '1 change' : `${k} changes`; $('proposal').disabled = !k; $('back').disabled = !b; $('forth').disabled = !f; $('back').title = b ? 'Undo: ' + said(b) : 'Nothing to undo'; $('forth').title = f ? 'Redo: ' + said(f) : 'Nothing to redo'; }
function turnback(which) { next = next.then(() => trying(async () => { const s = which === 'back' ? prop.back() : await prop.forth(); if (!s) return; await changed(); say((which === 'back' ? 'Undone: ' : 'Done again: ') + said(s)); const t = $('say').textContent; setTimeout(() => $('say').textContent === t && say(''), 4000); if (pane === 'proposal') proposal(); else if (pane === 'box' && map.here) box(map.here, true); })); }
for (const w of ['back', 'forth']) $(w).addEventListener('click', () => turnback(w));
addEventListener('keydown', e => { const w = undoKey(e); if (w && prop) { e.preventDefault(); turnback(w); } });
async function changed(quiet) { await relist(); await lay(); map.marks(prop.list); count(); if (!quiet) address(map.here); if (mine().length && world.files.at.startsWith('github:') && !whole(world.files.at)) say('GitHub does not tell the commit now, so a reload would lose what you made here. Tap the green button with the changes, then “Save as a file”.'); }
$('proposal').addEventListener('click', () => proposal());
async function proposal() {
  const now = turn, p0 = prop, all = await prop.changes(); if (now !== turn || p0 !== prop) return;
  const L = prop.list, own = mine(), gone = prop.lost || []; if (!L.length && !gone.length) { close(); return; }
  const said_of = c => L.filter(s => s.note && [c.path, c.from].includes(s.to ?? s.path)).map(s => s.note), noted = L.filter(s => s.do === 'note' && !all.some(c => [c.path, c.from].includes(s.path))).map(s => ({ do: 'note', path: s.path, how: s.how })).filter((c, i, A) => A.findIndex(x => x.path === c.path) === i), C = [...all, ...noted];
  const by = new Map(C.map(c => [c, []])); for (const s of own) { const r = reaching(s), all = C.filter(r); for (const c of all) by.get(c).push(all); }      // each change → what the steps that reach it reach
  const isOwn = c => by.get(c)?.length > 0, ownC = C.filter(isOwn), key = together(C, isOwn), ticked = c => ticks.get(key(c)) ?? (!ownC.length || isOwn(c)), W = { edit: ['changed', '#c77700'], add: ['new', '#0b6b3a'], remove: ['taken away', '#b3261e'], move: ['moved', '#6b2fa0'], note: ['remark', '#1f5fbf'] };
  const top = $('panel').hidden || pane !== 'proposal' ? 0 : $('panel').scrollTop, page = typeof world.files.live === 'string' ? 'https://kindfoldmap.github.io/kindfoldmap/' : undefined, git = !!world.files.commit, some = () => prop.only(new Set(C.filter(ticked).map(c => c.path)), all);
  const hands = el('div', { className: 'row' }), count_of = el('p', { ariaLive: 'polite' }), boxes = [];
  const b = (textContent, on, title, soft) => el('button', { textContent, title, className: soft ? 'soft' : '', disabled: !C.some(ticked), on });
  const told_top = () => {
    const n = C.filter(ticked).length; count_of.textContent = n ? `${n} of ${C.length} ticked: these go along.` : 'Nothing is ticked. Tick what is to go along.';
    hands.replaceChildren(b('Save as a file', () => trying(async () => { const u = URL.createObjectURL(new Blob([await (await some()).patch()], { type: 'text/x-diff' })); el('a', { href: u, download: `${world.name.replace(/[^\w.-]+/g, '-')}.patch` }).click(); setTimeout(() => URL.revokeObjectURL(u), 9000); }), 'A file for "git apply"'),
      b('Copy a link', e => handing(e.currentTarget, async () => { if (!whole(world.files.at)) throw new Error('A link needs the commit, and GitHub tells it only when its limit is over. “Save as a file” works now.'); const l = await (await some()).link(page); try { await navigator.clipboard.writeText(l); return 'The link is copied. Whoever opens it sees the map with what you ticked.'; } catch { const i = el('input', { value: l, readOnly: true, ariaLabel: 'the link', style: { width: '100%' } }); hands.after(el('p', { textContent: 'Copy this link:' }), i); i.focus(); i.select(); return ''; } }), 'It shows this map with the changes to whoever opens it', true),
      ...(whole(world.files.at)?.startsWith('github:') ? [b('Suggest it on GitHub', () => trying(async () => { const w = window.open('', '_blank'); let a; try { a = await (await some()).issue(page || location.href.split('#')[0]); } catch (x) { w?.close(); throw x; } if (w) { w.opener = null; w.location = a; } else location.href = a; }), 'Opens a new issue there with before, after and the link; you read it and send it yourself', true)] : []),
      ...(world.files.handle && own.some(s => s.do !== 'note') ? [b('Write mine into my folder …', () => trying(writing), 'You see first which files change', true)] : []),
      ...(git && C.length > ownC.length ? [b('Commit or pull request …', () => committing(C.filter(c => ticked(c) && !isOwn(c)), C.filter(c => ticked(c) && isOwn(c)).length), 'What to type for a commit of just these', true)] : []));
  };
  const tick = (list, name) => { const i = el('input', { type: 'checkbox', ariaLabel: name }), show = () => { const n = list.filter(ticked).length; i.checked = n === list.length; i.indeterminate = n > 0 && n < list.length; }; i.addEventListener('change', () => { const on = i.checked; for (const c of list) ticks.set(key(c), on); for (const f of boxes) f(); told_top(); }); boxes.push(show); show(); return i; };
  const undoing = c => { const G = by.get(c), also = (G.length === 1 ? G[0].length : new Set(G.flat()).size) - 1; return el('button', { className: 'soft', textContent: '↶', title: also ? `Undo this one, and ${also} more that came with it` : 'Undo this one', ariaLabel: `Undo the change to ${c.path}`, on: () => trying(async () => { const out = []; for (let i = prop.steps.length - 1; i >= 0; i--) { const s = prop.steps[i]; if (!s.here && reaches(s, c)) { await prop.without(i); out.push(s); } } prop.undone = out; await changed(); proposal(); }) }); };
  const inside = c => { const n = world.nodes.find(n => n.file === c.path || n.path === (c.from || c.path)); return [
    ...said_of(c).map(t => el('p', { textContent: visible(String(t)) })), c.no && el('p', {}, el('small', { textContent: `It can't be shown as text: ${c.no}` })), c.do === 'move' && el('p', { textContent: `It was ${c.from}` }), ...(c.do === 'note' ? [] : look(c)).flatMap(sides),
    el('div', { className: 'row' }, isOwn(c) && c.after !== undefined && !c.no && el('button', { className: 'soft', textContent: '✎ Edit again', on: () => edit(c.path) }), n && el('button', { className: 'soft', textContent: 'Find it on the map', on: () => { map.go(n); map.select(n); } }))].filter(Boolean); };
  const row = c => {
    const body = el('div', { hidden: !opened_rows.has(c.path) }), fill = () => body.replaceChildren(...inside(c)), name = el('button', { className: 'name', ariaExpanded: String(!body.hidden), on: () => { body.hidden = !body.hidden; name.ariaExpanded = String(!body.hidden); if (body.hidden) opened_rows.delete(c.path); else { opened_rows.add(c.path); fill(); } } }, el('span', { textContent: c.path.split('/').pop() }), el('small', { textContent: W[c.how || c.do][0] + (c.no || c.how ? ', no text' : '') + (isOwn(c) ? ', by you here' : '') })); if (!body.hidden) fill();
    return el('div', { className: 'one change', style: { '--l': W[c.how || c.do][1] } }, el('div', { className: 'line' }, tick([c], `take ${c.path} along`), name, isOwn(c) && undoing(c)), body);
  };
  const part = (title, list) => list.length > 0 && el('section', {}, el('label', { className: 'line all' }, tick(list, title), el('b', { textContent: title })), ...folders(list).flatMap(([d, F]) => [list.length > 1 && (d || F.length > 1) && el('label', { className: 'line dir' }, tick(F, `everything in ${d || world.name}`), `${d || world.name}/ `, el('small', { textContent: String(F.length) })), ...F.map(row)]));
  $('panel').classList.toggle('big', C.length > 3); if (C.length === 1 && !opened_rows.size) opened_rows.add(C[0].path);
  told_top();
  panel(el('h2', { textContent: C.length === 1 ? 'One change' : `${C.length} changes` }), el('div', { className: 'hands' }, count_of, hands),
    prop.held?.size > 0 && el('div', { className: 'one', style: { '--l': '#1f5fbf' } }, el('b', { textContent: 'not loaded ' }), `This link adds ${prop.held.size === 1 ? 'a library' : 'libraries'}: ${[...prop.held].map(x => visible(String(x))).join(', ')}. What a library draws is a program, and it gets the words of your boxes. `, el('button', { textContent: 'Load it', on: () => done(() => { prop.held = undefined; }) })),
    world.files.closed && el('p', { textContent: 'This repository is private. A link shows the changed lines to whoever gets it. What you proposed is only in this page: a reload loses it, so save it as a file.' }),
    ...gone.map((p, i) => el('div', { className: 'one', style: { '--l': '#8a8f9c' } }, el('b', { textContent: 'no longer fits ' }), p.path, p.why && el('p', { textContent: visible(p.why) }), el('pre', { textContent: Array.isArray(p.raw?.lines) ? visible(p.raw.lines.map(x => typeof x?.[2] === 'string' ? x[2] : '').join('')) : p.after !== undefined ? seen(p) : p.to ? '→ ' + p.to : visible(p.note || '') }), el('button', { className: 'soft', textContent: 'Take it out', on: () => done(() => { prop.lost.splice(i, 1); }) }))),
    part(`You made these here on the map: ${ownC.length}`, ownC), part(`In your folder already, not committed: ${C.length - ownC.length}`, C.filter(c => !isOwn(c))),
    C.length > ownC.length && el('p', {}, el('small', { textContent: 'What lies in your folder already was changed there, by you or a program. This page doesn’t take it back; ↶ and ↷ are for what you make here.' })));
  pane = 'proposal'; $('panel').scrollTop = top;
}
/** what somebody types for a commit, or for a pull request, of what lies in the folder already */
function committing(list, own) {
  const { lines, odd } = commands(list), text = lines.join('\n');
  panel(el('h2', { textContent: 'Commit or pull request' }), el('p', { textContent: 'This page changes nothing in your git. Type this in a terminal, in the top folder of the repository:' }), lines.length ? el('pre', { textContent: text }) : el('p', { textContent: 'None of the ticked files can be typed safely.' }),
    el('div', { className: 'row' }, lines.length > 0 && el('button', { textContent: 'Copy it', on: () => trying(async () => { await navigator.clipboard.writeText(text); say('Copied.'); setTimeout(() => $('say').textContent === 'Copied.' && say(''), 4000); }) }), el('button', { className: 'soft', textContent: '← back', on: () => proposal() })),
    lines.length > 0 && el('p', { textContent: 'The first line empties what you had staged, so that only the ticked files go in. Your files stay as they are; a choice of single lines you staged is lost.' }),
    el('p', { textContent: 'For a pull request: before it "git switch -c a-short-name", after it "git push -u origin HEAD". GitHub then answers with the address where you open the pull request.' }),
    own > 0 && el('p', { textContent: `${own} ${own === 1 ? 'change is' : 'changes are'} only on this map so far: write ${own === 1 ? 'it' : 'them'} into your folder first, then ${own === 1 ? 'it is' : 'they are'} in this list, too.` }), odd.length > 0 && el('p', { textContent: 'Left out, because their names hold signs that a terminal could take for a command: ' + odd.slice(0, 20).map(visible).join(', ') + (odd.length > 20 ? ` … ${odd.length} in all` : '') }));
  pane = 'commit'; $('panel').classList.add('big');
}
// one place in a text: how it was, and how it would be
function sides(x) {
  const t = (L, sort) => { const s = Array.isArray(L) ? L.join('\n') : String(L ?? ''); return s && el('pre', { className: sort }, el('small', { textContent: sort === 'was' ? 'before' : 'after' }), '\n' + visible(s)); };
  return [x.line && el('small', { textContent: `line ${x.line}` }), t(x.before, 'was'), t(x.after, 'new')].filter(Boolean);
}
// the one place where the map changes files: in a folder opened with "A folder of mine", after a second press on a button below the names of these files
async function writing() {
  const files = world.files, now = turn, W = { new: ['new ', '#0b6b3a'], change: ['change ', '#c77700'], remove: ['take away ', '#b3261e'] }, P = await plan(prop); if (now !== turn) return;
  if (!P.length) { say('There is nothing in it to write.'); return; }
  const go = () => { const q = prop; return trying(async () => {
    say('writing …'); const { done: ok, left } = await write(files.handle, q, files.ignores), rest = new Set(left.map(x => x[0])); if (now !== turn) return;
    prop.steps = prop.steps.filter(s => s.here || s.do === 'note' || rest.has(s.path) || rest.has(s.to)); prop.files = null; pane = 'proposal'; if (!prop.list.length) close();
    next = next.then(() => trying(async () => again(await from.fromPicker(files.handle), now))); await next; if (now !== turn) return;
    if (left.length) throw new Error(`${ok.length} files are written, ${left.length} are not: ` + left.slice(0, 5).map(([f, y]) => `"${f}" ${y}`).join('; '));
    say(`Written into your folder: ${ok.length} ${ok.length === 1 ? 'file' : 'files'}. Nothing is committed.`); setTimeout(() => $('say').textContent.startsWith('Written') && say(''), 8000);
  }); };
  panel(el('h2', { textContent: `Write into "${files.handle.name}"` }), el('p', { textContent: `${P.length === 1 ? 'This file changes' : `These ${P.length} files change`} on your computer. Your browser asks you once more. Nothing is committed.` }),
    ...P.map(c => el('div', { className: 'one', style: { '--l': W[c.do][1] } }, el('b', { textContent: W[c.do][0] }), c.path)),
    el('div', { className: 'row' }, el('button', { textContent: P.length === 1 ? 'Write this file' : `Write these ${P.length} files`, on: go }), el('button', { className: 'soft', textContent: '← back', on: () => proposal() })));
}
async function handing(b, go) { try { say(await go()); setTimeout(() => say(''), 5000); } catch (x) { say(x.message, true); } }

start();
