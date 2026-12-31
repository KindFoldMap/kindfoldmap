// The page around the map: opening, finding, reading a box, proposing a change. Every text from an opened folder goes in as text, never as HTML.
import { NestingMap } from './draw.js';
import { Proposal, seen } from './propose.js';
import * as from from './read.js';
import { questions } from './ask.js';
import { layOf, layTo } from './lay.js';
import { plan, write } from './write.js';
import { lately, opened, moved, forget, folder, keepFolder } from './lately.js';

const $ = id => document.getElementById(id), plain = s => String(s).replace(/[_-]/g, ' ');
const el = (tag, over = {}, ...kids) => { const { style, on, ...o } = over, e = Object.assign(document.createElement(tag), o); for (const [k, v] of Object.entries(style || {})) e.style.setProperty(k, v); if (on) e.addEventListener('click', on); e.append(...kids.filter(k => k !== null && k !== undefined && k !== false)); return e; };
const colour = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#8a8f9c';
let withFolder = false, world = null, prop = null, stop = null, pane = '', shown = new Set(), asked = null, turn = 0, held = '', waiting = '';                   // waiting: a link to a proposal for a folder that is not open yet

const map = new NestingMap($('map'), { onSelect: n => n ? box(n) : close(), onOpen: () => { }, moved: crumbs, covered: () => $('panel').hidden || innerWidth >= 900 ? 0 : $('panel').offsetHeight });
window.kindfold = { map, open, get world() { return world; }, get proposal() { return prop; } };       // for whoever wants to try something in the browser's console

function say(text, bad) { $('say').textContent = text || ''; $('say').classList.toggle('bad', !!bad); }
const mine = () => prop ? prop.list.filter(s => !s.here) : [];                                 // what was proposed here on the map; the others are changes in the folder that are not committed yet
async function trying(what) { try { return await what(); } catch (x) { say(x.message || String(x), true); } }

// ---- opening
async function open(get, hash = '', handle = null) {
  if (mine().length && !confirm(`${mine().length} proposed changes are not handed on yet. Open something else and lose them?`)) return;
  const now = ++turn; stop?.(); stop = null; say('opening …'); close();
  await trying(async () => {
    const files = await get(t => now === turn && say(t)); if (now !== turn) return; if (!files.closed) token = null;
    const w = await reading(files, now); if (now !== turn) return;
    if (waiting && Proposal.where(waiting) === files.at) hash = waiting;
    world = w; prop = await uncommitted(w, files, []); if (now !== turn) return; shown = new Set(); map.lines(null); $('proposal').hidden = true; $('lines').classList.remove('on'); $('find').value = ''; document.title = `${w.name} · KindFold`;
    await map.prepare(w); if (now !== turn) return; map.show(w); say(''); wrong(); asked = null; $('ask').classList.remove('on'); $('ask').hidden = !questions(w).length;
    const h = new URLSearchParams(hash.replace(/^#/, '')), b = h.get('b'), n = b ? w.nodes.find(n => n.path === b) : files.start ? w.nodes.find(n => n.path === files.start) : null;
    if (prop.list.length) await changed();
    if (files.watch) stop = files.watch(f => { next = next.then(() => trying(() => again(f, now))); });
    const key = files.at.replace(/@[0-9a-f]{40}$|\/tree\/.*$/, ''), fresh = key !== held_key; held_key = key;
    if (typeof files.live !== 'string' && (key.startsWith('github:') || handle && await keepFolder(key, handle))) opened({ key, name: w.name, ...(n?.path ? { box: n.path } : {}), ...(files.closed ? { closed: true } : {}) });
    if (fresh && now > 1 && !came) history.pushState(null, '', location.href); came = false;                         // the browser's Back leads to the project before
    if (h.get('p')) { await prop.fromLink(hash); waiting = ''; await changed(); proposal(); } else if (n) { map.go(n, false); map.select(n); box(n); }
    if (!h.get('p')) address(n || null);
    w.fill?.().then(({ left }) => { if (now !== turn) return; wrong(); const cut = w.wrong.find(x => x[0] === ''); say(cut ? cut[1] : left ? `${left} files are read when you come near them` : ''); const t = $('say').textContent; if (w !== world) return; if (t) setTimeout(() => $('say').textContent === t && say(''), 8000); });
  });
}
function reading(files, now) { const w = from.read(files, { say: t => now === turn && !world?.files.live && say(t), changed: n => { if (now === turn && n && map.world.nodes.includes(n)) { map.changed(n); if (map.here === n && pane === 'box') box(n, true); } } }); return w; }
// a folder that is alive: what is not committed stands on the map as proposed, and every change comes by itself
let next = Promise.resolve(), held_key = '', came = false;                               // came: with Back or Forward
async function uncommitted(w, files, own) {
  const p = new Proposal(w), order = { remove: 0, move: 1, edit: 2, add: 3 }, lost = [];
  let many = 0;
  for (const c of [...(files.changed || [])].sort((a, b) => order[a.how] - order[b.how])) {
    const path = c.to || c.path;
    try {
      if (++many > 300 && c.how !== 'remove') { p.note(path, `NOT IN THIS PATCH: ${c.how === 'add' ? 'new' : 'changed'}; more than 300 files differ, only the first are read`); continue; }
      if (c.how === 'remove') { try { await p.remove(c.path); } catch { p.put({ do: 'remove', path: c.path }); } } else if (c.how === 'move') { await p.move(c.path, c.to); await p.edit(c.to, await files.now(c.to)); }
      else if (c.how === 'edit') await p.edit(c.path, await files.now(c.path)); else await p.add(c.path, await files.now(c.path));
    } catch (x) { if (x.old) throw x; try { p.note(path, `NOT IN THIS PATCH: ${c.how === 'add' ? 'new' : 'changed'}, and it can't be shown as text: ${x.message}`); } catch { w.wrong.push([path, x.message]); } }
  }
  for (const s of p.steps) s.here = true;
  for (const s of own) try { if (s.do === 'edit' && await p.text(s.path) !== s.before) throw new Error('changed meanwhile'); p.put({ ...s }); } catch { lost.push(s); }
  p.lost = lost; if (lost.length > (prop?.lost || []).length) say('A proposal of yours no longer fits, because the file changed meanwhile. It is kept in the list.', true);
  return p;
}
async function again(files, now) {
  if (now !== turn) return; const old = world, moved = files.commit !== old.files.commit || !files.commit; let w = old;
  if (moved) { w = await reading(files, now); await w.fill?.(); } let p; try { p = await uncommitted(w, files, [...mine(), ...(prop.lost || [])]); } catch (x) { if (x.old) return; throw x; }      // it changed once more while we were reading: the next files are on their way
  if (moved) await map.prepare(w); if (now !== turn) return; const typing = pane === 'write', h = map.here; w.files = files; world = w; prop = p; if (moved) { map.swap(w); wrong(); $('ask').hidden = !questions(w).length; if (asked) { asked = questions(w).find(q => q.name === asked.name) || null; map.answers(asked && asked.on); } }
  await lay(); map.marks(prop.list); count(); if (typing) return; if (pane === 'proposal') proposal(); else if (pane === 'box' && h) { const n = map.here; n ? box(n, true) : close(); }
}
const whole = at => Proposal.where('#at=' + encodeURIComponent(at));                          // null for the copy of a branch: there the commit is not known
async function address(n) {
  if (held_key) moved(held_key, n?.path);
  if (typeof world.files.live === 'string') { history.replaceState(null, '', '#' + new URLSearchParams({ live: world.files.live, ...(n?.path ? { b: n.path } : {}) })); return; }
  // opened with a token: what is proposed on it holds private words, so it never goes into the address by itself
  if (world.files.closed) { history.replaceState(null, '', '#' + new URLSearchParams({ at: world.files.at, private: '1', ...(n?.path ? { b: n.path } : {}) })); return; }
  // each repository, and each box in it, has an address of its own; a proposal stays in it until it is empty
  if (prop.list.length && whole(world.files.at)) { try { history.replaceState(null, '', await prop.link()); held = location.hash; } catch { say('This proposal is too big for the address: a reload would lose it. Save it as a file.', true); } return; }
  const at = world.files.at; if (at.startsWith('github:') && !whole(at)) { history.replaceState(null, '', '#' + at.slice(7)); return; }
  if (!at.startsWith('github:')) { history.replaceState(null, '', location.pathname); return; }
  history.replaceState(null, '', '#' + new URLSearchParams({ at, ...(n?.path ? { b: n.path } : {}) }));
}
const repo = s => { try { from.address(s); return s.trim(); } catch { return null; } };
$('open').addEventListener('submit', e => { e.preventDefault(); const r = repo($('repo').value); if (!r) { say('Write it as owner/repository, or paste its GitHub address.', true); return; } $('found').hidden = true; $('repo').blur(); open(github(r)); });
// a private repository: GitHub gives it only to somebody with a token. The token lives in this variable alone: not stored, not in the address, gone with a reload or with the next repository
let token = null;                                                  // {for: 'owner/repo', word}
const which = r => { const a = from.address(r); return `${a.owner}/${a.repo}`.toLowerCase(); };
const github = (r, more = {}, hash = '') => async say => {
  if (token?.for !== which(r)) token = null; const word = token?.word;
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
$('private').addEventListener('click', () => key(repo($('repo').value) || '', ''));
$('folder').addEventListener('click', async () => {
  if (!window.showDirectoryPicker) { $('pick').click(); return; }
  let d; try { d = await showDirectoryPicker({ mode: 'read' }); } catch (x) { if (x.name !== 'AbortError') $('pick').click(); return; } open(say => from.fromPicker(d, { say }), '', d);
});
$('pick').addEventListener('change', () => { if ($('pick').files.length) { const L = [...$('pick').files]; open(say => from.fromInput(L, { say })); } $('pick').value = ''; });
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.items?.length) { const f = from.fromDrop(e.dataTransfer); open(() => f); } });
async function own(say) {                                  // this repository lies beside the page, so the first map asks nobody
  const r = await fetch('own.json'); if (!r.ok) throw new Error('Open a repository above, or a folder of your own computer.');
  const o = await r.json(), size = t => new Blob([t]).size;
  return { name: o.name, at: o.at, libraries: o.libraries, start: '', left: [], wrong: [], list: Object.entries(o.files).map(([path, t]) => ({ path, size: size(t) })), text: async p => { if (typeof o.files[p] !== 'string') throw new Error(`"${p}" is no text`); return o.files[p]; } };
}
function start() {
  const word = new URLSearchParams(location.hash.slice(1)).get('live'); $('open').hidden = !!word; if (word) { open(say => from.fromLive(word, { say }), location.hash); return; }
  const h = location.hash, at = Proposal.where(h), m = /^github:(.+)@(.+)$/.exec(at || '');
  if (m && new URLSearchParams(h.slice(1)).get('private')) { key(m[1], '', { branch: m[2] }, h); say(''); }
  else if (m) open(async say => { const o = await own(say).catch(() => null); return o?.at === at ? o : github(m[1], { branch: m[2] }, h)(say); }, h);
  else if (at) { waiting = location.hash; open(own).then(() => say(`This link belongs to a folder named "${at.slice(7)}". Open the same folder with "My folder", and the proposal shows on it.`)); }
  else { const r = repo(location.hash.slice(1)); r ? open(github(r)) : open(own); }
}
addEventListener('hashchange', () => { const at = Proposal.where(location.hash); if (world && at === world.files.at && location.hash.includes('p=')) trying(async () => { if (prop.list.length && location.hash !== held && !confirm(`${prop.list.length} proposed changes are not handed on yet. Put the ones from this link in their place?`)) return; await prop.fromLink(location.hash); await changed(); proposal(); }); else { came = true; start(); } });

// ---- what to open: what was opened lately, and maps to begin with
const FIRST = [['YoraiLeviAIAgentBot/kindfold', 'KindFold itself', 'the program and this website, described in its own language'], ['YoraiLeviAIAgentBot/kindfold-example', 'An evening out', 'a small example: friends share a bill'], ['YoraiLeviAIAgentBot/kindfold-library', 'The standard library', 'kinds of concepts to import, each drawn in its own way'], ['YoraiLeviAIAgentBot/agents-in-rooms', 'Agents in rooms', 'how an AI agent takes part in chats and calls; a design']];
function doors() {
  const q = $('repo').value.trim().toLowerCase(), F = $('found'), fits = (...t) => !q || t.join(' ').toLowerCase().includes(q), L = lately().filter(e => fits(e.key, e.name)), M = FIRST.filter(([r, ...t]) => fits(r, ...t));
  if (!L.length && !M.length) { F.hidden = true; return; }
  const row = (go, name, small, out) => el('div', { className: 'door' }, el('button', { on: () => { F.hidden = true; $('repo').blur(); go(); } }, el('b', { textContent: name }), ' ', el('small', { textContent: small })), out && el('button', { className: 'soft', textContent: '✕', ariaLabel: `forget ${name}`, on: () => { out(); doors(); } }));
  F.replaceChildren(...(L.length ? [el('h3', { textContent: 'Opened lately' }), ...L.map(e => row(() => back(e), e.name, (e.key.startsWith('github:') ? e.key.slice(7) : 'a folder of this computer') + (e.closed ? ' · private' : '') + (e.box ? ` · at ${e.box}` : ''), () => forget(e.key))), el('div', { className: 'row' }, el('small', { textContent: 'Only this browser remembers it.' }), el('button', { className: 'soft', textContent: 'Forget all', on: () => { forget(); doors(); } }))] : []),
    ...(M.length ? [el('h3', { textContent: 'Maps to begin with' }), ...M.map(([r, n, t]) => row(() => open(github(r)), n, t))] : [])); F.hidden = false;
}
async function back(e) {
  const at = e.box ? '#' + new URLSearchParams({ b: e.box }) : '';
  if (e.key.startsWith('github:')) { const r = e.key.slice(7); e.closed && token?.for !== r.toLowerCase() ? key(r, '', {}, at) : open(github(r, {}, at), at); return; }
  const d = await folder(e.key); if (!d) { say('This browser no longer knows where that folder is. Choose it with "My folder".', true); return; }
  try { if (await d.requestPermission?.({ mode: 'read' }) === 'denied') { say('The browser may not read that folder now.', true); return; } } catch { say('The browser may not read that folder now.', true); return; }
  open(say => from.fromPicker(d, { say }), at, d);
}
for (const e of ['focus', 'click']) $('repo').addEventListener(e, doors); $('repo').addEventListener('input', doors); $('repo').addEventListener('keydown', e => { if (e.key === 'Escape') { $('found').hidden = true; $('repo').blur(); } });
addEventListener('keydown', e => { if (e.key === '/' && !e.ctrlKey && !e.metaKey && !/^(input|textarea)$/i.test(document.activeElement?.tagName || '')) { e.preventDefault(); $('find').focus(); $('find').select(); } });

// ---- where one is
let last = null;
function crumbs(n) { if (n === last) return; last = n; const L = []; for (; n; n = n.up) L.unshift(n); $('crumbs').replaceChildren(...(L.length > 1 ? L : []).map(k => el('button', { textContent: k.name, on: () => map.go(k) }))); }
for (const b of $('zoom').children) b.addEventListener('click', () => { const z = +b.dataset.z; z ? map.zoom(z) : map.whole(); });

// ---- finding
$('find').addEventListener('input', () => {
  const q = $('find').value.trim().toLowerCase(), F = $('found'); if (!q || !world) { F.hidden = true; return; }
  const L = world.nodes.map(n => { const a = n.name.toLowerCase(), i = a === q ? 0 : a.startsWith(q) ? 1 : a.includes(q) ? 2 : n.path.toLowerCase().includes(q) ? 3 : (n.says || '').toLowerCase().includes(q) ? 4 : 9; return [i, n]; }).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1].path.length - b[1].path.length);
  F.replaceChildren(el('button', { disabled: true }, el('small', { textContent: L.length ? `${L.length} found${L.length > 40 ? ', the first 40' : ''}` : 'nothing of that name' })), ...L.slice(0, 40).map(([, n]) => el('button', { on: () => { F.hidden = true; $('find').blur(); visit(n); } }, el('b', { textContent: n.name }), ' ', el('small', { textContent: `${plain(n.kind)} · ${n.path || world.name}` })))); F.hidden = false;
});
$('find').addEventListener('keydown', e => { if (e.key === 'Escape') { $('found').hidden = true; $('find').blur(); } if (e.key === 'Enter') $('found').children[1]?.click(); });
$('map').addEventListener('pointerdown', () => { $('found').hidden = true; });
function visit(n) { map.select(n); box(n); map.go(n); }

// ---- the panel: what a box says, and what one can do with it
function panel(...kids) { const p = $('panel'), was = p.hidden; p.replaceChildren(el('button', { className: 'x soft', textContent: '✕', ariaLabel: 'close', on: () => { map.select(null); close(); } }), ...kids.filter(Boolean)); p.hidden = false; p.scrollTop = 0; pane = p.querySelector('textarea,input') ? 'write' : ''; $('map').parentElement.classList.add('side'); return was; }
function close() { pane = ''; $('panel').hidden = true; $('panel').classList.remove('big'); $('map').parentElement.classList.remove('side'); $('lines').classList.toggle('on', shown.size > 0); }
const link = n => el('button', { className: 'to', textContent: n.name, title: n.path, on: () => visit(n) });
const files_of = n => [...new Set([n.file, ...(n.md || []), n.readme].filter(Boolean))];
function box(n, again) {
  if (n.ghost) { proposal(); return; } if (!again && !prop.list.length) address(n);
  const out = new Map(), back = new Map(), put = (M, k, x, l) => { const o = M.get(k) || { l, L: new Map() }; o.L.set(x, l.says); M.set(k, o); };
  for (const l of n.links) put(out, l.name, l.to, l); for (const m of world.nodes) for (const l of m.links) if (l.to === n) put(back, l.name, m, l);
  const strings = (M, a) => [...M].map(([k, { l, L }]) => el('div', { className: 'one', style: { '--l': colour(l.colour) } }, el('b', { textContent: a ? `${plain(k)} → ` : `${plain(k)} ← ` }), ...[...L].slice(0, 60).flatMap(([x, s]) => [link(x), s ? ` ${s} ` : ' ']), L.size > 60 ? `… ${L.size} in all` : ''));
  const facts = Object.entries(n.data || {}).filter(([k, v]) => !['is', 'name', 'promise', 'order', 'draw', '_body', ...(n.scope?.forms.words?.first.uses.size && isList(n) ? ['uses'] : [])].includes(k) && !world.forms?.links?.[k] && v !== '' && v !== null), text = el('div');
  panel(el('h2', { textContent: n.name }), el('small', { textContent: `${plain(n.kind)}${n.path ? ' · ' + n.path : ''}` }), n.says && el('p', { textContent: n.says }), asked?.on.get(n)?.text && el('div', { className: 'one', style: { '--l': asked.on.get(n).yes ? '#0b6b3a' : '#b3261e' } }, el('b', { textContent: asked.asks + ' ' }), asked.on.get(n).text),
    el('div', { className: 'row' }, el('button', { textContent: 'Go there', on: () => map.go(n) }), n.up && el('button', { className: 'soft', textContent: 'One box up', on: () => visit(n.up) }), el('button', { className: 'soft', textContent: 'Propose a change', on: () => propose(n) })),
    n.shape && !n.plain && el('p', {}, el('small', { textContent: `Drawn by "${n.shape.name}"${n.shape.library ? ` of the library "${n.shape.library}"` : ''}. What the drawing says is that program's word.` })),
    n.kids.filter(k => !k.ghost).length > 1 && where_lay(n) && lying(n),
    ...libraries(n),
    out.size + back.size > 0 && el('h3', { textContent: 'Hangs together with' }), ...strings(out, true), ...strings(back, false),
    ...facts.map(([k, v]) => el('p', {}, el('b', { textContent: plain(k) + ': ' }), typeof v === 'object' && !(Array.isArray(v) && v.every(x => typeof x !== 'object')) ? el('pre', { textContent: told(v) }) : [].concat(v).join(' · '))),
    n.kids.length > 0 && el('h3', { textContent: `Inside: ${n.kids.length}` }), n.kids.length > 0 && el('div', { className: 'row' }, ...n.kids.slice(0, 80).map(link), n.kids.length > 80 && `… ${n.kids.length - 80} more on the map`), text);
  const texts = () => text.replaceChildren(...(n.texts || []).map(([f, t]) => el('div', {}, el('h3', { textContent: f }), el('pre', { textContent: t.length > 60000 ? t.slice(0, 60000) + '\n… the rest is longer than this panel shows' : t }))));
  texts(); if (n.load && !n.got && !again) Promise.resolve(n.load()).then(() => { map.changed(n); if (map.here === n && $('panel').contains(text)) box(n, true); }, x => text.append(el('p', { textContent: x.message }))); address(n); pane = 'box';
}
// the list of libraries stands in the first about.toml of a project: what each one brings, and how often it is used here
const isList = n => n.data?.uses && typeof n.data.uses === 'object' && !Array.isArray(n.data.uses);
function libraries(n) {
  const W = n.scope?.forms.words; if (!isList(n) || !W) return []; const sorts = [['kind', 'Kinds'], ['link', 'Relationships'], ['shape', 'Ways of drawing'], ['view', 'Questions']], here = world.nodes.filter(m => m.concept && m.scope === n.scope);
  return [el('h3', { textContent: 'Libraries on its list' }), ...Object.keys(n.data.uses).map(a => {
    const u = W.first.uses.get(a); if (!u) return el('div', { className: 'one', style: { '--l': '#b3261e' } }, el('b', { textContent: a }), ' could not be read');
    const got = Object.keys(u.lib.forms).filter(f => (!u.take || u.take.includes(f)) && !u.leave.includes(f)), all = Object.keys(u.lib.forms).length, used = here.filter(m => W.source[m.kind] === u.lib.at).length, tied = here.reduce((k, m) => k + m.links.filter(l => !l.found && W.source[l.name] === u.lib.at).length, 0);
    return el('div', { className: 'one', style: { '--l': '#1f5fbf' } }, el('b', { textContent: a }), ` ${got.length < all ? `${got.length} of its ${all} words are taken` : 'everything it gives is taken'}; used here: ${used} ${used === 1 ? 'box' : 'boxes'}, ${tied} ${tied === 1 ? 'relationship' : 'relationships'}`,
      ...sorts.map(([is, title]) => [title, got.filter(f => u.lib.forms[f].is === is)]).filter(x => x[1].length).map(([title, L]) => el('div', {}, el('small', { textContent: `${title}: ` }), L.map(plain).join(', '))));
  })];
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
  if (!world) return; const N = new Map(); for (const n of world.nodes) for (const l of n.links) { const o = N.get(l.name) || { l, k: 0 }; o.k++; N.set(l.name, o); }
  panel(el('h2', { textContent: 'Lines' }), el('p', { textContent: N.size ? 'Tap a box to see its own lines. Or show all lines of one sort:' : 'Nothing in here points at anything else, as far as the map can tell.' }), el('div', { className: 'row' }, ...[...N].map(([k, { l, k: c }]) => { const b = el('button', { className: 'to' + (shown.has(k) ? ' on' : ''), textContent: `${plain(k)} (${c})`, style: { '--l': colour(l.colour) }, on: () => { shown.has(k) ? shown.delete(k) : shown.add(k); b.classList.toggle('on', shown.has(k)); map.lines(shown.size ? shown : null); $('lines').classList.toggle('on', shown.size > 0); } }); return b; })));
});

// ---- proposing: nothing is changed in the folder; what one proposes is collected, and handed on or written by oneself
// how the inside of a box lies is chosen on the box itself; the choice is a proposal like any other, one line in the file that speaks for the box
const where_lay = n => n.closed ? null : n.dir !== undefined ? (n.dir ? n.dir + '/' : '') + 'about.toml' : n.concept && /\.toml$/.test(n.file || '') ? n.file : null;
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
function propose(n) {
  const F = files_of(n), folder = n.dir !== undefined, dir = folder ? n.path : n.file.split('/').slice(0, -1).join('/'), self = folder || n.path === n.file ? n.path : '', pre = dir ? dir + '/' : '';
  panel(el('h2', { textContent: `Propose a change: ${n.name}` }), el('p', { textContent: 'Your files stay as they are. The change shows on the map; you hand it on as a link or a file' + (world.files.handle ? ', or let it be written into your folder.' : '.') }),
    el('div', { className: 'row' }, ...F.map(f => el('button', { textContent: `Change ${f.split('/').pop()}`, on: () => edit(f) })), el('button', { textContent: 'Something new here', on: () => ask('A new file', pre, 'What stands in it', async (p, t) => prop.add(p, t), true) }),
      self && el('button', { className: 'soft', textContent: 'Move or rename', on: () => ask('Its new place and name', self, null, async p => prop.move(self, p)) }), self && el('button', { className: 'soft', textContent: 'Take it away', on: () => done(() => prop.remove(self)) }),
      el('button', { className: 'soft', textContent: 'Write a note', on: () => ask(null, null, 'Your note', async (_, t) => prop.note(self || n.file || world.files.list[0].path, t)) })), el('button', { className: 'soft', textContent: '← back', on: () => box(n) }));
  $('panel').classList.add('big');
}
async function edit(path) { await trying(async () => { const t = await prop.text(path), crs = (t.match(/\r\n/g) || []).length, ends = (t.match(/\r|\n/g) || []).length - crs; if (crs && ends !== crs || t.replace(/\r\n/g, '').includes('\r')) throw new Error(`${path} mixes two kinds of line ends; changing it here would change every line`); const a = el('textarea', { value: t, spellcheck: false, ariaLabel: path }), crlf = t.includes('\r\n'); panel(el('h2', { textContent: path }), a, el('div', { className: 'row' }, el('button', { textContent: 'Propose this', on: () => done(async () => { if (await prop.text(path) !== t) { say(`${path} was changed meanwhile, so this is not proposed yet. Copy your text, then open the file again.`, true); return false; } await prop.edit(path, crlf ? a.value.replace(/\n/g, '\r\n') : a.value); }) }), el('button', { className: 'soft', textContent: 'Never mind', on: () => map.here ? box(map.here) : close() }))); $('panel').classList.add('big'); }); }
function ask(one, value, two, go, end) {
  const i = one && el('input', { value, ariaLabel: one, autocapitalize: 'off', spellcheck: false, style: { width: '100%' } }), a = two && el('textarea', { ariaLabel: two });
  panel(one && el('h3', { textContent: one }), i, two && el('h3', { textContent: two }), a, el('div', { className: 'row' }, el('button', { textContent: 'Propose this', on: () => done(() => go(i?.value.trim(), a && (end && a.value && !a.value.endsWith('\n') ? a.value + '\n' : a.value))) }), el('button', { className: 'soft', textContent: 'Never mind', on: () => map.here ? box(map.here) : close() }))); $('panel').classList.add('big'); (i || a).focus();
}
function done(go) { return next = next.then(() => trying(async () => { if (await go() === false) return; say(''); await changed(); proposal(); })); }      // one after the other with what comes from the folder
function count() { const k = prop.list.length + (prop.lost || []).length; $('proposal').hidden = !k; $('proposal').textContent = `${k} proposed`; }
async function changed() { await lay(); map.marks(prop.list); count(); address(map.here); if (mine().length && world.files.at.startsWith('github:') && !whole(world.files.at)) say('GitHub does not tell the commit now, so a reload would lose this proposal. Save it as a file.'); }
$('proposal').addEventListener('click', () => proposal());
function proposal() {
  $('panel').classList.remove('big'); const W = { edit: 'change', add: 'new', remove: 'take away', move: 'move', note: 'note' }, C = { edit: '#c77700', add: '#0b6b3a', remove: '#b3261e', move: '#6b2fa0', note: '#1f5fbf' }, L = prop.list;
  const gone = prop.lost || []; if (!L.length && !gone.length) { close(); return; }
  const here = L.filter(p => p.here).length, page = typeof world.files.live === 'string' ? 'https://yoraileviaiagentbot.github.io/kindfold/' : undefined, names = [...new Set(L.filter(p => p.here).map(p => p.to || p.path))];
  const out = () => here && !withFolder ? prop.alone() : prop, choice = (yes, t) => el('button', { className: 'to' + (withFolder === yes ? ' on' : ''), textContent: t, on: () => { withFolder = yes; proposal(); } }), hand = L.length > 0 && (!here || withFolder || L.length > here);
  panel(el('h2', { textContent: `Proposed: ${L.length}` }), here > 0 && el('p', { textContent: `${here} in the folder, not committed yet${L.length > here ? `; ${L.length - here} here on the map` : ''}` }), ...L.map(p => el('div', { className: 'one', style: { '--l': C[p.do] } }, el('b', { textContent: W[p.do] + ' ' }), p.path + (p.to ? ` → ${p.to}` : ''), p.note && el('pre', { textContent: visible(p.note) }), !['move', 'note'].includes(p.do) && el('pre', { textContent: seen(p) }))),
    ...gone.map((p, i) => el('div', { className: 'one', style: { '--l': '#8a8f9c' } }, el('b', { textContent: 'no longer fits ' }), p.path, el('pre', { textContent: p.after !== undefined ? seen(p) : p.to ? '→ ' + p.to : visible(p.note || '') }), el('button', { className: 'soft', textContent: 'Take it out', on: () => done(() => { prop.lost.splice(i, 1); }) }))),
    here > 0 && el('h3', { textContent: 'What do you hand on?' }), here > 0 && el('div', { className: 'row' }, L.length > here && choice(false, 'Only what I proposed here'), choice(true, `With these ${names.length} files of the folder: ${names.slice(0, 12).join(', ')}${names.length > 12 ? ' …' : ''}`)),
    world.files.closed && L.length > 0 && el('p', { textContent: 'This repository is private. A link shows the changed lines to whoever gets it. The proposal is only in this page: a reload loses it, so save it as a file.' }),
    el('div', { className: 'row', hidden: !hand }, el('button', { textContent: 'Copy a link to it', on: b => handing(b.currentTarget, async () => { if (!whole(world.files.at)) throw new Error('A link needs the commit, and GitHub tells it only when its limit is over. “Save as a file” works now.'); const l = await (await out()).link(page); try { await navigator.clipboard.writeText(l); return 'The link is copied. Whoever opens it sees the map with your proposal.'; } catch { const i = el('input', { value: l, readOnly: true, ariaLabel: 'the link', style: { width: '100%' } }); $('panel').querySelector('h2').after(el('p', { textContent: 'Copy this link:' }), i); i.focus(); i.select(); return ''; } }) }),
      el('button', { textContent: 'Save as a file', on: () => trying(async () => { const u = URL.createObjectURL(new Blob([await (await out()).patch()], { type: 'text/x-diff' })); el('a', { href: u, download: `${world.name.replace(/[^\w.-]+/g, '-')}.patch` }).click(); setTimeout(() => URL.revokeObjectURL(u), 9000); }) }),
      world.files.handle && mine().some(s => s.do !== 'note') && el('button', { textContent: 'Write it into my folder …', on: () => trying(writing) }),
      whole(world.files.at)?.startsWith('github:') && el('button', { className: 'soft', textContent: 'Bring it to GitHub', on: () => trying(async () => { const w = window.open('', '_blank'); let a; try { a = await (await out()).issue(page || location.href.split('#')[0]); } catch (x) { w?.close(); throw x; } if (w) { w.opener = null; w.location = a; } else location.href = a; }) }), el('button', { className: 'soft', textContent: 'Undo the last one', on: () => done(() => { prop.undo(); }), hidden: !L.length || !!L[L.length - 1].here })),
    el('p', {}, el('small', { textContent: 'The link and the file carry the lines you changed. The file is for “git apply”. GitHub opens a form with your proposal in it; you send it yourself.' })));
  pane = 'proposal';
}
// the one place where the map changes files: in a folder opened with "My folder", after a second press on a button below the names of these files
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
async function handing(b, go) { try { say(await go()); withFolder = false; setTimeout(() => say(''), 5000); } catch (x) { say(x.message, true); } }

start();
