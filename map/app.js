// The page around the map: opening, finding, reading a box, proposing a change. Every text from an opened folder goes in as text, never as HTML.
import { NestingMap, told as line_of } from './draw.js';
import { unread as unread_in } from './between.js';
import { hopes, Row, large as large_of } from './large.js';
import { Kept, place as saved_at, why_not } from './kept.js';
import { drawn, Proposal, seen, said, undoKey, where_now, whose } from './propose.js';
import * as from from './read.js';
import { questions } from './ask.js';
import { layOf, layTo, turned, uses, wrote } from './lay.js';
import { plan, write } from './write.js';
import { got } from './net.js';
import { seek } from './seek.js';
import { lately, opened, moved, forget, folder, keepFolder, keep_open, were_open, keep_shut, was_shut, pins, pin, unpin, same } from './lately.js';
import { look } from './review.js';
import { commands, folders, reaches, reaching, together } from './pick.js';
import { side } from './side.js';
import { reading as asRead, sheet } from './sheet.js';
import { home } from './strands.js';
import { step, written } from './uses.js';
import { DRAWN, beside, icon, page_of, tree } from './tree.js';
import { ITSELF as BY_MAP, brings, builds_on } from './brings.js';
import { isMarkdown } from './code.js';
import { toml as parsed } from './toml.js';

const $ = id => document.getElementById(id), plain = s => String(s).replace(/[_-]/g, ' ');
// signs that turn the writing round could make a stranger's sentence say something else, so they are written out
const straight = t => typeof t === 'string' ? t.replace(/[\u202a-\u202e\u2066-\u2069]/g, c => `⟨${c.charCodeAt(0).toString(16).toUpperCase()}⟩`) : t;
const el = (tag, over = {}, ...kids) => { const { style, on, ...o } = over; for (const k of ['textContent', 'title', 'ariaLabel']) if (k in o) o[k] = straight(o[k]); const e = Object.assign(document.createElement(tag), o); for (const [k, v] of Object.entries(style || {})) e.style.setProperty(k, v); if (on) e.addEventListener('click', on); e.append(...kids.filter(k => k !== null && k !== undefined && k !== false).map(straight)); return e; };
const colour = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#8a8f9c';
let wanted = '', ticks = new Map(), opened_rows = new Set(), world = null, prop = null, stop = null, pane = '', shown = new Set(), beyond = false, bright = new Set(), asked = null, turn = 0, going = 0, opened_in = 0, unfinished = false, ours = '', held = '', waiting = '';                   // going: the turn in which another map opens, 0 when none does. opened_in: the turn in which the map that stands here came. unfinished: a change on it was cut short by another one that opens. ours: what put() wrote last. waiting: a link to a proposal for a folder that is not open yet

const REST = 280; let resting = 0;                          // so long the pointer rests on a line before its card opens: whoever only passes by gets none
const covered = () => $('panel').hidden || innerWidth >= 900 ? 0 : $('panel').offsetHeight;      // so much of the map lies under a card
const map = new NestingMap($('map'), { onTap: () => { if (!spent) return false; let_go(); if (spent === 'panel') close(); return true; }, onField: (n, field) => tapped(n, field), onSelect: n => { uncard(); n ? box(n) : close(); }, onOpen: n => into(n), onNear: n => near(n), bare: () => $('panel').hidden, moved: n => { crumbs(map.here || n); ways_back(); hold_card(); }, onLine: (l, L, cable) => { if (big) told_parts(); const f = followed; followed = null; if (l) cable ? bundle(L, true) : card(l, L, true); else { uncard(); if (f && pane === 'box' && map.here) box(map.here, true); } }, onOver: (l, L, cable) => { clearTimeout(resting); if (kept) return; uncard(); if (l) resting = setTimeout(() => { if (!kept) cable ? bundle(L, false) : card(l, L, false); }, REST); }, onLaid: () => told_parts(), onJump: () => { if (row_above.jump(world.files.at, summed(), map.H, covered())) told_parts(); }, covered });
window.kindfoldmap = { map, open, get world() { return world; }, get proposal() { return prop; } };       // for whoever wants to try something in the browser's console

/** a notice has a line of its own above the map and lies over nothing. That line takes room, so it comes only with what the person did or with what went wrong, and it stays until they tap it or there is something new to say: never by itself a moment later */
function say(text, bad) { $('say').textContent = straight(text || ''); $('say').classList.toggle('bad', !!bad); fit_map(); }
/** the lines above the map have changed: it is measured at once, or it would stand there squeezed for a moment */
const fit_map = () => { if (map.c.clientHeight !== Math.round(map.H)) map.size(); };
let kept_here = new Kept(null), fits = true;                                              // what is saved of this map in this browser; fits: the address holds all that was made here
const made = () => [...prop.steps.filter(s => !s.here), ...(prop.lost || [])], unsaved = () => kept_here.can ? kept_here.differs(prop.raws(made())) : made().length > 0;
const mine = () => prop ? prop.list.filter(s => !s.here) : [];                                 // what was proposed here on the map; the others are changes in the folder that are not committed yet
async function trying(what) { try { return await what(); } catch (x) { say(x.message || String(x), true); } }

// ---- opening
async function open(get, hash = '', handle = null) {
  if (mine().length && unsaved() && !confirm(`${mine().length === 1 ? 'One change is' : mine().length + ' changes are'} ${kept_here.can ? 'not saved' : 'not handed on'} yet. Open something else and lose ${mine().length === 1 ? 'it' : 'them'}?`)) return;
  const now = going = ++turn; stop?.(); stop = null; say('opening …'); close();
  await trying(async () => {
    let files = await get(t => now === turn && say(t)); if (now !== turn) return; if (!files.closed) token = null;
    const closed_here = files.owner ? [] : was_shut(key_of(files)), few = files => files.near ? Infinity : Math.max(0, from.BY_ITSELF - (files.subs || []).filter(s => s.open).length);
    if (waiting && Proposal.where(waiting) === files.at) hash = waiting;
    const kept = new Kept(saved_at(files, location.origin + location.pathname.replace(/index\.html$/, '')), { fit: as_here }), brought = /[#&]p=/.test(hash), without = /[#&]without=saved/.test(hash); await kept.find(); if (now !== turn) return; const back = brought || without && kept.knows([]) ? null : kept.rec;
    if (brought || back) files = await from.openFor(files, back ? Proposal.spoken_of(back.steps) : await Proposal.places(hash), few(files), closed_here); if (now !== turn) return;     // what a link or a saved change speaks of comes first
    files = await from.openSubs(files, { say, only: files.owner ? were_open(files.owner) : null, shut: closed_here, most: few(files) }); if (now !== turn) return; let w = await reading(files, now); if (now !== turn) return;
    const p = await uncommitted(w, files, []); if (back) { p.loaded = new Set(); await p.fromRaws(back.steps, true); } if (now !== turn) return; world = w; prop = p; opened_in = now; going = 0; unfinished = false; afresh(); kept_here = kept; fits = true; if (back) kept.begin(prop.raws(made()), prop.as); else if (!brought) { await kept.here([]); if (now !== turn) return; kept.came([]); } world = w = await listed(w, prop, now) || w; if (now !== turn) return; bright = new Set(); looks.on = []; stood = new Set(); nets = new Set(); big = null; row_above = new Row(); kept_as = undefined; ticks = new Map(); opened_rows = new Set(); uncard(); unmenu(); $('changes').hidden = true; $('find').value = ''; document.title = `${w.name} · KindFoldMap`;
    await map.prepare(w); if (now !== turn) return; asked = null; $('welcome').hidden = !(get === own && !waiting && ITSELF.test(files.at)); told_parts(); say(w.wrong.find(x => x[0] === '')?.[1]); map.show(w); relines(); wrong(); $('what').textContent = w.name; branch = wanted || (/\/tree\/(.+)$/.exec(files.at) ? decodeURIComponent(/\/tree\/(.+)$/.exec(files.at)[1]) : ''); wanted = ''; versioned(); list.show(w); shelved();
    const h = new URLSearchParams(hash.replace(/^#/, '')), b = h.get('b'), n = b ? w.nodes.find(n => n.path === b) : files.start ? w.nodes.find(n => n.path === files.start) : null;
    if (made().length || prop.list.length || unsaved()) { await changed(!!h.get('p')); if (back) told_lost(prop.lost); }                                   // the address stays as it came until its changes are taken
    if (files.watch) stop = files.watch(f => { in_turn(async () => again(await as_left(f), now)); });
    const key = key_of(files), fresh = key !== held_key; held_key = key;
    if (typeof files.live !== 'string' && (key.startsWith('github:') || handle && await keepFolder(key, handle))) opened({ key, name: w.name, ...(n?.path ? { box: n.path } : {}), ...(files.closed ? { closed: true } : {}) });
    if (fresh && now > 1 && !came) history.pushState(null, '', location.href); came = false;                         // the browser's Back leads to the project before
    if (h.get('p')) { await linked(hash); if (now !== turn) return; } else if (n) { map.go(n, false); map.select(n); if (innerWidth >= 900 || n.ghost || had_card) box(n); else if (!$('side').hidden) list.here(n); }      // on a phone its card would cover half of what one came to see: a tap brings it, and a reload brings back the one that was open
    had_card = false;
    if (!h.get('p')) address(n || null);
    if (h.get('brings') && !h.get('p')) what_brings(near_list(n, h.get('brings')), h.get('brings'));           // a link that opens the map with what a library brings; where no list on this map names it, all its libraries stand there
    (world === w ? map.strands.laid(4000).then(() => w.fill()) : Promise.resolve({})).then(() => { if (now === turn && w === world) { read_through(); wrong(); } });
  });
  await remains(now);
}
/** another map didn't open: the one before it stays, and a change that was cut short on it is made up for */
async function remains(now) { if (going !== now) return; going = 0; if (!unfinished) return; unfinished = false; to_tell = null; await in_turn(async () => { await address(map.here); await redraw(); }, true); }
let progress = '';                                          // how far the reading is, as long as one waits for a map: it goes on in the line that says “opening”, and opens none itself. Once the map is there, the row above it, the lines and the search say so
const w_of = now => now === turn && world && map.world === world;      // the map shows what is being read
const watching = now => ({ say: t => { const s = $('say').textContent; if (t && s && now === turn && !world?.files.live && (s === progress || /^opening /.test(s))) { say(t); progress = $('say').textContent; } }, changed: n => { if (now === turn && !n) { map.changed(null); if (w_of(now)) read_through(); } else if (now === turn && map.world.nodes.includes(n)) { map.changed(n); if (map.here === n && pane === 'box') box(n, true); } } });
const reading = (files, now) => from.read(files, watching(now));
/** the map as what is proposed makes it: changed texts, names, links and lists of libraries; null if it is no different */
async function listed(w, p, now) {
  const safe = drawn(p, false), last = p.bare?.files === w.files ? p.bare : w, bare = p.bare = safe.off.size ? await from.listed_anew(last, safe) || last : null, held = bare && !anybodys(w.files) && from.strange(bare, p.loaded);      // bare: the map without anything that the link brought. What a tap does is held against it, too, see waits() in does.js
  const r = await from.listed_anew(w, drawn(p, true), { ...watching(now), ...(held && { held }) }); p.held = held?.size ? held : undefined; p.before = p.free ? undefined : bare || undefined; if (r) p.world = r; return r;
}
/** a repository that everybody can read, as far as the page can tell: a page made from a folder (near) calls itself by its name on GitHub, too, and may hold a private one. On something private, or a folder of one's own, the libraries and the drawing programs that a link brings wait for "Load it": see strange() in read.js */
const anybodys = f => !f.closed && !f.near && f.live === undefined && f.at.startsWith('github:'), key_of = f => f.at.replace(/@[0-9a-f]{40}$|\/tree\/.*$/, '');
/** how saved steps look on the files of this map, without putting them on it */
async function as_here(steps) { const p = await uncommitted(world, world.files, []); p.loaded = new Set(); await p.fromRaws(steps, true); return p.as; }
async function linked(hash) {
  const now = turn; prop.loaded = new Set(); prop.free = false; try { await prop.fromLink(hash); } catch (x) { if (now === turn && !kept_here.read) { kept_here.came(prop.raws(made()), true); count(); } throw x; } if (now !== turn) return; told_lost(prop.lost);       // refused: the map stands as it was, and what is saved is still told
  await kept_here.find(); if (now !== turn) return; const L = made(), R = prop.raws(L); await kept_here.here(R); if (now !== turn) return; for (const [i, s] of L.entries()) s.stranger = kept_here.can && !kept_here.mine(R[i]); kept_here.came(R);       // stranger: it came by a link that isn't this tab's own, so a Save shows it first
  waiting = ''; afresh(); if (await changed() === false) return; proposal();
}
/** puts what is proposed on the map at once, and what was there when it is taken back; one stays where one was */
let relists = 0;                                            // of two at once the one that began later counts
async function relist() {
  const now = turn, nth = ++relists, w = await listed(world, prop, now); if (!w || now !== turn || nth !== relists) return; const ready = world.reader.filled; if (ready) await w.fill(); await map.prepare(w); if (now !== turn || nth !== relists) return; swapped(w);
  if (!ready) w.fill().then(() => { if (w === world) { read_through(); wrong(); } });                          // not everything had come yet: the rest comes while one looks
}
function swapped(w) { world = w; uncard(); map.swap(w); relines(); wrong(); if (asked) asked = questions(w).find(q => q.name === asked.name) || null; light(); list.show(w); shelved(); if (pane === 'books') books(); else if (pane === 'brings') what_brings(...told_of, true); }
// a folder that is alive: what is not committed stands on the map as proposed, and every change comes by itself
let had_card = !!history.state?.card;                       // the page was loaded again, by somebody or by the browser itself, with a card open; a link opened fresh has no such mark
for (const k of ['pagehide', 'visibilitychange']) addEventListener(k, () => { if (world && !going) history.replaceState({ card: pane === 'box' && !$('panel').hidden }, ''); });
let next = Promise.resolve(), held_key = '', came = false;                               // came: with Back or Forward
/** one after the other: whatever changes the proposal waits here for its turn, what comes from the folder too, and finds the map as the one before it left it. quick: it needs the proposal alone, so it doesn't wait until the map is made anew */
const in_turn = (what, quick) => next = next.then(async () => { if (!quick) { await making; afresh(); } return trying(what); });
// quick taps: each changes the proposal and the address in its turn, and the map is made anew beside them, once for several.
// making: it is being made anew. behind: something changed since that began. hurry: how many taps aren't in the address yet. flipped: what ticks said that the map may not show yet, field and file → yes or no. rough: something else than a tick was taken back, so the next tick waits for the map. to_tell: the line about the last one, for when the map shows it; it is given a question, whether it is still the last. saving: how many taps on Save aren't answered yet
// due: on a large map the making anew holds the page for seconds, and a tap or a Save in that time would wait. So there it begins only when nobody has tapped for a second. By the clock and not by hurry: one in the row may be waiting for the map itself
let due = 0; const wait_a_bit = () => { if (world.nodes.length > 1500) due = performance.now() + 1000; };
let making = null, behind = false, hurry = 0, saving = 0, rough = false, to_tell = null; const flipped = new Map(), afresh = () => { flipped.clear(); rough = false; to_tell = null; };
map.flips = flipped;                                        // a tick is painted as it was tapped, before the map is made anew
/** what: changes the proposal, → what to tell once the map shows it, or nothing when nothing was done */
function quickly(what) {
  const at = opened_in; hurry++; wait_a_bit();
  return in_turn(async () => { try {
    if (at !== opened_in) return; let t; try { t = await what(); } catch (x) { to_tell = null; throw x; } if (!t || at !== opened_in) return;
    say(going ? 'Another map is opening. What you change here now stays only if that one doesn’t open.' : ''); count(); await address(map.here); if (at !== opened_in) return; to_tell = t; map.draw(); redraw();
  } finally { hurry--; wait_a_bit(); } }, true);
}
function redraw() {
  behind = true; return making ??= (async () => { try { while (behind) { for (let t; (t = due - performance.now()) > 0;) await new Promise(r => setTimeout(r, t)); behind = false; await trying(async () => {
    if (await on_map() === false || behind) return; if (!hurry) { flipped.clear(); rough = false; } while (to_tell && !behind) { const t = to_tell; await t(() => to_tell === t); if (to_tell === t) to_tell = null; }
    if (pane === 'box' && map.here) box(map.here, true); else if (pane === 'proposal') proposal();
  }); } } finally { making = null; to_tell = null; } })();
}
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
  for (const s of own) try { if (s.raw) { if (!await p.there(s.raw)) { const n = p.steps.length; await p.take(s.raw); p.came = true; for (const x of p.steps.slice(n)) { x.linked = true; x.stranger = s.stranger; } } continue; } if (s.do === 'edit' && await p.text(s.path) !== s.before) { if (!await p.refit(s)) throw new Error('changed meanwhile'); } else p.put({ ...s }); } catch (x) { lost.push({ ...s, why: x.closed ? x.message : s.why, closed: !!x.closed }); }
  p.lost = lost; if (lost.length > (prop?.lost || []).length) told_lost(lost);
  return p;
}
function told_lost(lost) {
  const w = lost.filter(s => s.closed).length, n = lost.length - w; if (w && !n) say(`${w === 1 ? 'One change lies' : w + ' changes lie'} in a repository that is closed here. ${w === 1 ? 'It waits' : 'They wait'} in the list, and ${w === 1 ? 'comes' : 'come'} back when you open it.`);
  if (n) say(`${n === 1 ? 'A change' : n + ' changes'} made on the map no longer ${n === 1 ? 'fits the file as it is here' : 'fit the files as they are here'}. ${n === 1 ? 'It is' : 'They are'} kept in the list.`, true);
}
/** which repositories inside are open, and why the others are not: in a folder that is followed this can change while its commit stays */
const which_open = f => JSON.stringify((f.subs || []).map(s => [s.path, s.id, !!s.open, s.why]));
/** soon: somebody waits for it, so what is near comes at once and the rest while one looks */
async function again(files, now, soon = false) {
  if (now !== turn) return; const old = world, anew = files.commit !== old.files.commit || !files.commit || which_open(files) !== which_open(old.files); let w = old, moved = anew;
  if (anew) { w = await reading(files, now); if (!soon) await w.fill?.(); } let p; try { p = await uncommitted(w, files, [...mine(), ...(prop.lost || [])]); } catch (x) { if (x.old) return; throw x; }      // it changed once more while we were reading: the next files are on their way
  p.undone = prop.undone; p.loaded = prop.loaded; p.free = prop.free && !p.came; const r = await listed(w, p, now); if (r) { w = r; moved = true; if (!soon) await w.fill(); } if (moved) await map.prepare(w); if (now !== turn) return; const typing = pane === 'write', h = map.here; w.files = files; prop = p; if (moved) swapped(w); if (soon) w.fill().then(() => { if (w === world) { read_through(); wrong(); } });
  await lay(); map.marks(prop.list); count(); if (typing) return; if (pane === 'proposal') proposal(); else if (pane === 'box' && h) { const n = map.here; n ? box(n, true) : close(); }
}
const whole = at => Proposal.where('#at=' + encodeURIComponent(at));                          // null for the copy of a branch: there the commit is not known
const put = to => { if (to !== location.href && to !== location.hash) history.replaceState(null, '', to); ours = location.hash; };      // only what is new: Safari refuses an address that is written too often
let packs = 0;                                              // a link that took longer to pack than the one after it is not written any more
async function address(n) {
  const nth = ++packs;
  if (going) { unfinished = true; return; }               // another map is opening, and the address is its own already. It can also be changed while a link is packed, before the page hears of it: see was
  if (held_key) moved(held_key, n?.path);
  if (typeof world.files.live === 'string') { put('#' + new URLSearchParams({ live: world.files.live, ...(n?.path ? { b: n.path } : {}) })); return; }
  // opened with a token: what is proposed on it holds private words, so it never goes into the address by itself
  if (world.files.closed) { put('#' + new URLSearchParams({ at: world.files.at, private: '1', ...(n?.path ? { b: n.path } : {}) })); return; }
  // each repository, and each box in it, has an address of its own; a proposal stays in it until it is empty
  if ((mine().length || prop.lost?.length) && whole(world.files.at)) { const now = turn, was = location.hash; try { const l = await prop.link(undefined, made()); if (now !== turn || location.hash !== was && location.hash !== ours) return; if (nth !== packs) return fits; put(l); held = location.hash; fits = true; return true; } catch { if (now !== turn) return; if (nth !== packs) return fits; fits = false; if (unsaved()) say(`What you made here is too big for the address of this page: a reload would lose it. ${kept_here.can ? 'Save keeps it in this browser.' : 'Tap the green button with the changes, then “Download as a file”.'}`, true); } return; }
  if (whole(world.files.at) && unsaved() && !kept_here.apart) { put('#' + new URLSearchParams({ at: world.files.at, ...(n?.path ? { b: n.path } : {}), without: 'saved' })); return; }          // all is taken back, and what is saved isn't yet: a reload leaves it so
  const at = world.files.at; if (world.files.owner && n?.path) { history.replaceState(null, '', '#' + new URLSearchParams({ at, b: n.path })); return; }
  if (at.startsWith('github:') && !whole(at)) { history.replaceState(null, '', '#' + at.slice(7)); return; }
  if (!at.startsWith('github:')) { history.replaceState(null, '', location.pathname); return; }
  history.replaceState(null, '', '#' + new URLSearchParams({ at, ...(n?.path ? { b: n.path } : {}) }));
}
const repo = s => { try { from.address(s); return s.trim(); } catch { return null; } }, anyone = s => from.owner(s) || repo(s);          // anyone: a repository, or the name of an account alone
function enter(written) { const r = anyone(written); if (!r) { say('Write it as owner/repository, or only the name of an organisation, or paste its GitHub address.', true); return; } shut(); open(github(r)); }
$('open').addEventListener('submit', e => { e.preventDefault(); enter($('repo').value); });
/** the door: on our own first page, and only there, a row above the map says what this is for and opens somebody's own repository. It lies over nothing, and goes when something is opened */
const ITSELF = /^(github:KindFoldMap\/kindfoldmap@|folder:kindfold$)/i;
$('enter').addEventListener('submit', e => { e.preventDefault(); enter($('yours').value); }); $('known').addEventListener('click', e => { if (e.target.value) enter(e.target.value); });
// a private repository: GitHub gives it only to somebody with a token. The token lives in this variable alone: not stored, not in the address, gone with a reload or with the next repository
let token = null;                                                  // {for: 'owner/repo', word}
const which = r => { const a = from.address(r); return `${a.owner}/${a.repo}`.toLowerCase(); };
const github = (r, more = {}, hash = '') => async say => {
  const all = from.owner(r); if (all) { token = null; return from.fromOwner(all, { say, open: (b => b.includes('/') || !were_open(all) || were_open(all).includes(b) ? b : '')(new URLSearchParams(hash.replace(/^#/, '')).get('b') || '') }); }       // a link into a repository opens it; one that was closed here stays closed when one only stood on its box
  if (token?.for !== which(r)) token = null; const word = token?.word; if (!more.branch) wanted = 'latest';
  try { const f = await from.fromGitHub(r, { ...more, say, ...(word ? { token: word } : {}) }); return word ? { ...f, closed: true } : f; }
  catch (x) { if (word) token = null; if (x.private || x.used && !word) { key(r, x.message, more, hash); throw new Error(x.message.split('. ')[0]); } throw x; }      // the whole reason stands in the panel; the notice above the map says it in short
};
function key(r, why, more = {}, hash = '') {
  const w = el('input', { value: r, placeholder: 'owner/repository', ariaLabel: 'private GitHub repository', spellcheck: false, autocapitalize: 'off' }), i = el('input', { type: 'password', autocomplete: 'off', placeholder: 'github_pat_…', ariaLabel: 'GitHub token' });
  const go = () => { const to = repo(w.value), word = i.value.trim(); if (!to) { say('Write it as owner/repository, or paste its GitHub address.', true); return; } if (!word) { i.focus(); return; } i.value = ''; token = { for: which(to), word }; const same = to === r; open(github(to, same ? more : {}, same ? hash : ''), same ? hash : ''); };
  for (const f of [w, i]) f.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  const form = el('a', { target: '_blank', rel: 'noopener noreferrer' }), steps = el('ol'), told = () => {          // what is left to do on GitHub's form, for the repository that stands in the field
    const to = repo(w.value), { owner, repo: name } = to ? from.address(to) : {}; form.href = from.token_form(owner); form.textContent = owner ? `Make a token for ${owner} on GitHub` : 'Make a token on GitHub';
    steps.replaceChildren(...[`“Resource owner” must be ${owner || 'the account that the repository belongs to'}. If GitHub can’t find it or doesn’t offer it, the organization doesn’t allow such tokens, or you aren’t a member, only invited to the repository. Then only the way over your computer is left, below.`, `“Repository access”: choose “Only select repositories”, then ${name || 'the repository'}, and also the private ones inside it${owner ? ` that belong to ${owner}` : ' of the same owner'}.`, '“Generate token”, copy it, and paste it here.'].map(textContent => el('li', { textContent })));
  }; w.addEventListener('input', told); told();
  panel(el('h2', { textContent: 'A private repository' }), why && el('p', { textContent: why + '.' }), w,
    el('p', { textContent: 'It opens here with a GitHub token of yours that may only read. On GitHub’s form that is filled in already; three things are left to you:' }),
    el('p', {}, form), steps,
    i, el('div', { className: 'row' }, el('button', { textContent: 'Open with this token', on: go })),
    el('p', { textContent: 'Such a token reaches the repositories of one owner. Private ones inside that belong to somebody else stay closed here.' }),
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
  const r = await got('own.json', { cache: 'no-cache' }, 15000).catch(() => { throw new Error('The network is silent. Reload the page, or open another repository'); }); if (!r.ok) throw new Error('Open a repository, or a folder of your own computer.');
  return from.fromOwn(await r.json());
}
function start() {
  const word = new URLSearchParams(location.hash.slice(1)).get('live'); $('where').disabled = !!word; if (word) { open(say => from.fromLive(word, { say }), location.hash); return; }
  const h = location.hash, at = Proposal.where(h), m = /^github:(.+)@(.+)$/.exec(at || '');
  if (m && new URLSearchParams(h.slice(1)).get('private')) { key(m[1], '', { branch: m[2] }, h); say(''); }
  else if (m) open(async say => { const o = await own(say).catch(() => null); if (o?.at === at) return o; wanted = ''; return github(m[1], { branch: m[2] }, h)(say); }, h);
  else if (at) { waiting = location.hash; open(own).then(() => world?.files.at !== at && say(`This link belongs to a folder named "${at.slice(7)}". Open the same folder with "A folder of mine", and the proposal shows on it.`)); }      // on a page made from that very folder it shows already
  else { const org = from.owner((new URLSearchParams(h.slice(1)).get('at') || h.slice(1)).replace(/^github:/, '')), r = org || repo(h.slice(1).replace(/&brings=.*$/, '')), card = /[#&]brings=/.test(h); r ? open(github(r, {}, h), org || card ? h : '') : open(own, card ? h : ''); }        // #brings=NAME alone: on the map that lies beside this page
}
/** other repositories inside are open now, or closed: the same map goes on, with all that was made on it */
async function other(files) {
  const now = turn; stop?.(); stop = null; await again(files, now, true); if (now !== turn) return false; if (files.watch) stop = files.watch(f => { in_turn(async () => again(await as_left(f), now)); }); return true;
}
const as_left = f => f.near && !f.owner ? from.openSubs(f, { shut: was_shut(key_of(f)) }) : f;
addEventListener('hashchange', () => { const at = Proposal.where(location.hash); if (world && at === world.files.at && location.hash.includes('p=')) trying(async () => { if (prop.list.length && unsaved() && location.hash !== held && !confirm(`${prop.list.length} proposed changes are not ${kept_here.can ? 'saved' : 'handed on'} yet. Put the ones from this link in their place?`)) return; const h = location.hash, f = await from.openFor(world.files, await Proposal.places(h), from.BY_ITSELF); if (f !== world.files) { prop.steps = prop.steps.filter(s => s.here); prop.files = null; prop.lost = []; prop.undone = []; if (!await other(f)) return; } await linked(h); }); else { came = true; start(); } });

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
let last = null, unread = '';
/** the boxes around this place whose own title is out of sight; one that can be read on the map isn't written over it a second time */
/** the path to the box one means, or to the one that fills the map: a tap on a name goes there, a tap on the arrow behind it lists what lies in it */
function crumbs(n) {
  const L = []; for (; n; n = n.up) L.unshift(n); if (last && L.length === last.length && L.every((k, i) => k === last[i])) return; last = L;
  const more = k => { const K = k.kids.filter(x => !x.ghost); return K.length > 0 && el('button', { className: 'twist', title: `What lies in ${k.name}`, ariaLabel: `What lies in ${k.name}`, on: e => menu(e.currentTarget, el('h3', { textContent: k.name }), ...K.slice(0, 300).map(x => el('button', { className: 'pick' + (L.includes(x) ? ' on' : ''), on: () => { unmenu(); visit(x); } }, el('span', { className: 'dot', style: { '--l': colour(x.ink) } }), x.name)), K.length > 300 && `… ${K.length} in all`) }, icon(DRAWN.twist, 14)); };
  $('crumbs').replaceChildren(...L.flatMap((k, i) => [el('button', { className: 'step' + (i === L.length - 1 ? ' last' : ''), textContent: k.name, on: () => visit(k) }), more(k)]).filter(Boolean)); fit_path();
}
/** what doesn't fit goes at the front, by whole names: "…" stands for them and lists them. The last name is cut at its end, if at all */
function fit_path() {
  const c = $('crumbs'), S = [...c.querySelectorAll('.step')], L = last || []; c.querySelector('.before')?.remove(); for (const x of c.children) x.hidden = false; if (c.scrollWidth <= c.clientWidth || S.length < 2) return;
  let n = 0; const b = el('button', { className: 'before', textContent: '…', title: 'The boxes around these', ariaLabel: 'The boxes around these', on: e => menu(e.currentTarget, ...L.slice(0, n).map(k => el('button', { className: 'pick', on: () => { unmenu(); visit(k); } }, el('span', { className: 'dot', style: { '--l': colour(k.ink) } }), k.name))) }); c.prepend(b);
  while (n < S.length - 1 && c.scrollWidth > c.clientWidth) { const t = S[n++], a = t.nextElementSibling; t.hidden = true; if (a?.classList.contains('twist')) a.hidden = true; }
}
addEventListener('resize', fit_path);
for (const [id, d, go] of [['was', 'back', () => map.back()], ['then', 'forth', () => map.forth()]]) { $(id).append(icon(DRAWN[d], 22)); $(id).addEventListener('click', () => { let_go(); if (go()) { const n = world.nodes.find(n => n.path === map.chosen); followed = null; if (map.chosen !== null && n && map.alone) near(n, map.select(n)); else if (map.chosen !== null && n) { map.select(n); box(n); } else { map.select(null); close(); if (!$('side').hidden) list.here(null); address(null); } } }); }       // the map, the list and the panel always mean the same box
function ways_back() { const P = map.places, i = P.findIndex(p => p.now); $('was').disabled = i < 1; $('then').disabled = i < 0 || i + 1 >= P.length; }
for (const [d, title, go, wide] of [['out', 'Out to the box around it', () => { const n = map.here || map.around(); if (n.up) visit(n.up); }], ['fill', 'Fill the map with this box', () => { const n = map.here || map.around(); into(n); map.go(n); }], ['minus', 'Farther', () => map.zoom(.625), 1], ['plus', 'Closer', () => map.zoom(1.6), 1], ['whole', 'The whole map', () => map.whole()]]) $('zoom').append(el('button', { className: 'soft tool' + (wide ? ' wide' : ''), title, ariaLabel: title, on: go }, icon(DRAWN[d])));

// ---- finding
function finding() {
  const q = $('find').value.trim().toLowerCase(), F = $('found'); if (!q || !world) { F.hidden = true; return; }
  const { hits: L, exact, some } = seek(world.nodes, $('find').value), { read = 0, all = 0, big = 0 } = world.reader?.told_read() || {}, busy = !world.reader?.filled || more_now === world, num = n => n.toLocaleString('en');
  const told = read < all && el('p', { className: 'read' }, el('span', { textContent: `${busy ? 'Still reading: ' : ''}${num(read)} of ${num(all)} files read. ${exact ? 'The others are found by their file name only.' : 'What stands inside the others can’t be found yet.'}${big ? ` ${num(big)} ${big === 1 ? 'is' : 'are'} too big to be read along; tap the file itself to read it.` : ''}` }), !busy && read + big < all && el('button', { className: 'soft', textContent: 'Read more', on: read_more }));
  const R = prop.list.filter(s => s.note && String(s.note).toLowerCase().includes(q)).map(s => [world.nodes.find(n => n.path === s.path) || world.nodes.find(n => files_of(n).includes(s.path)) || world.root, s]);
  F.replaceChildren(el('p', { className: 'read', textContent: some ? 'No box has all these words. These have some of them:' : L.length + R.length ? `${num(L.length + R.length)} found${L.length > 40 ? ', the first 40' : ''}` : 'Nothing of that name' + (read < all ? ' so far' : '') }), ...[!exact && told].filter(Boolean), ...R.slice(0, 20).map(([n, s]) => el('button', { on: () => { F.hidden = true; $('find').blur(); visit(n); } }, el('b', { textContent: visible(String(s.note)).slice(0, 90) }), ' ', el('small', { textContent: `your remark on ${n.name}` }))), ...L.slice(0, 40).map(n => el('button', { on: () => { F.hidden = true; $('find').blur(); visit(n); } }, el('b', { textContent: n.name }), ' ', el('small', { textContent: `${plain(n.kind)} · ${n.path || world.name}` }))), ...[exact && told].filter(Boolean)); F.hidden = false;
}
let more_now = null;                                       // the map whose further files are being read now
/** the next part of a big repository, when somebody asks for it; the list stays open and fills up */
function read_more() { const w = more_now = world; finding(); w.fill().catch(() => { }).then(() => { if (more_now === w) more_now = null; if (w === world) { read_through(); wrong(); if (!$('found').hidden) finding(); } }); }
$('find').addEventListener('input', finding);
$('find').addEventListener('keydown', e => { if (e.key === 'Escape') { $('found').hidden = true; $('find').blur(); } if (e.key === 'Enter') $('found').querySelector(':scope > button')?.click(); });
$('map').addEventListener('pointerdown', () => { $('found').hidden = true; shut(); unmenu(); });
/** hold: the line one follows there; it stays lifted until one lets go */
let followed = null;
/** whoever goes into a large part wants to see what is in it */
function into(n) { if (big?.list.some(p => lies_in(n, p.n))) only_large(false); }
/** a finger tapped what it couldn't read: the map goes there, and no card covers it */
function near(n) { into(n); uncard(); close(); if (!$('side').hidden) list.here(n); if (!prop.list.length) address(n); if (map.c.clientWidth !== Math.round(map.W)) map.size(); }
function visit(n, hold = null) { into(n); uncard(); followed = hold; map.left = map.here?.path ?? null; map.bare = $('panel').hidden; map.select(n, hold); box(n); if (map.c.clientWidth !== Math.round(map.W)) map.size(); map.go(n); }      // the panel has just taken a part of the map: one flies to the middle of what is left

// ---- the folders as a list beside the map
const list = tree({ el, colour, pick: n => { if (innerWidth < 900) aside(false); const f = $('panel').classList.contains('desk') && !n.closed && !n.border && to_write(n); if (f) { list.here(n); edit(f); } else visit(n); }, changed: n => map.pins.get(n), door: n => {
  if (!n.sub) return null; const on = !!n.sub.open; return el('button', { className: 'to door', textContent: on ? 'Close' : 'Open', ariaLabel: `${on ? 'Close' : 'Open'} the repository ${n.name}`, on: e => { e.stopPropagation(); door(n, !on); } });
} });
const shelf = el('button', { id: 'shelf', className: 'soft', title: 'Which libraries of words this map imports, and which project uses which', on: () => { if (innerWidth < 900) aside(false); books(); } }); $('side').append(list.node, shelf); $('list').append(icon(DRAWN.tree));
function aside(on, keep = true) { $('side').hidden = !on; $('map').parentElement.classList.toggle('list', on); $('list').classList.toggle('on', on); $('list').setAttribute('aria-expanded', String(on)); if (on) list.here(map.here); if (keep && innerWidth >= 900) try { localStorage.setItem('kindfold list', on ? '1' : '0'); } catch { } }
$('list').addEventListener('click', () => aside($('side').hidden)); { let was = null; try { was = localStorage.getItem('kindfold list'); } catch { } aside(innerWidth >= 1100 && was !== '0' || innerWidth >= 900 && was === '1', false); }
/** opens a repository inside this one in its place, or closes it again. An organisation keeps in mind which ones were open */
/** what is open and what is closed stays so for the next visit */
function left(f) { if (f.owner) keep_open(f.owner, f.subs.filter(s => s.open).map(s => s.path)); else { const k = key_of(f), at = p => f.subs.find(s => s.path === p); keep_shut(k, [...new Set([...was_shut(k), ...f.subs.filter(s => s.shut).map(s => s.path)])].filter(p => !at(p)?.open)); } }
function stand(path) { const n = world.nodes.find(n => n.path === path); if (n) { map.go(n); map.select(n); box(n); } address(n || null); }
function door(n, on) { return trying(async () => {
  say(on ? 'opening …' : ''); let f = on ? await from.openSub(world.files, n.path) : from.shutSub(world.files, n.path); if (on && !f.owner) f = await from.openSubs(f, { under: n.path, shut: was_shut(key_of(f)).filter(p => p !== n.path) }); if (!f.subs?.some(s => s.path === n.path)) return; left(f); if (!await other(f)) return; say(''); stand(n.path); if (on) wrong(); if (prop.lost?.length) told_lost(prop.lost);
}); }

const on_github = n => page_of(n, world);

// ---- the panel: what a box says, and what one can do with it
// what somebody is writing and has not applied: another box, the cross or another map takes the panel away, not the words
let penned = null; const drafts = new Map();                // penned: {path, key, t, get}   drafts: key → {t, text}
function put_by() { const w = penned; penned = null; if (!w) return; const text = w.get(); if (text === w.now) return; drafts.set(w.key, { t: w.t, text }); say(`What you wrote in ${w.path} is kept: tap Edit there to go on.`); }
function panel(...kids) { put_by(); const p = $('panel'), was = p.hidden; p.classList.remove('big', 'desk'); p.replaceChildren(el('button', { className: 'x soft', textContent: '✕', ariaLabel: 'close', on: () => { while (map.release() === 'line'); close(); } }), ...kids.filter(Boolean)); p.hidden = false; p.scrollTop = 0; pane = p.querySelector('textarea,input') ? 'write' : ''; $('map').parentElement.classList.add('side'); return was; }
// a finger that opens the panel is still on the glass where the panel comes up: the click it ends with is meant for the map, not for a name in the panel
let touched = -1e4; $('map').addEventListener('pointerup', () => { touched = performance.now(); }, true);
$('panel').addEventListener('click', e => { if (performance.now() - touched < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
function close() { put_by(); pane = ''; $('panel').hidden = true; $('panel').classList.remove('big', 'desk'); $('map').parentElement.classList.remove('side'); }
// README.md, five times over, says nothing: a name that several boxes carry, or that every folder has, stands with its folder
const EVERYWHERE = /^(readme|index|about|license|changelog|contributing|makefile|dockerfile|package|__init__|main|mod)(\.\w+)?$/i;
function named(n, among = []) { if (!n.up || !EVERYWHERE.test(n.name) && !among.some(m => m !== n && m.name === n.name)) return n.name; return `${n.up.name} / ${n.name}`; }
const link = (n, among, hold) => el('button', { className: 'to', textContent: named(n, Array.isArray(among) ? among : []), title: n.path, on: () => visit(n, hold) });
const cut = t => t.length > 60000 ? t.slice(0, 60000) + '\n… the rest is longer than this panel shows' : t;
const files_of = n => [...new Set([n.file, ...(n.md || []), n.readme].filter(Boolean))];
function box(n, again) {
  if (n.ghost) { proposal(); return; } if (!again && !prop.list.length) address(n);
  const text = el('div'), can = can_do(n), first = can[0]?.classList.contains('row') ? [can.shift()] : [];      // the buttons stand right below the name: on a phone held sideways the card is so low that they would lie half below its edge, and there the ticks of the map are too small for a finger
  const hub = on_github(n); if (!$('side').hidden) list.here(n);
  panel(el('h2', { textContent: n.name }), el('small', { textContent: `${plain(n.kind)}${n.path ? ' · ' + n.path : ''}` }), ...first, n.says && el('p', { textContent: n.says }), asked?.on.get(n)?.text && el('div', { className: 'one', style: { '--l': asked.on.get(n).yes ? '#0b6b3a' : '#b3261e' } }, el('b', { textContent: asked.asks + ' ' }), asked.on.get(n).text),
    ...following(n), ...can, hub && el('p', {}, el('a', { className: 'out', href: hub, target: '_blank', rel: 'noopener noreferrer' }, 'See it on GitHub ', icon(DRAWN.away, 14))), ...done_here(n), ...editing(n),
    n.pages?.length > 0 && el('div', { className: 'one', style: { '--l': '#1f5fbf' } }, el('b', { textContent: 'On the web' }), ...n.pages.map(w => el('div', {}, el('small', { textContent: plain(w.name) + ' ' }), el('a', { className: 'out', href: w.url, target: '_blank', rel: 'noopener noreferrer' }, w.url + ' ', icon(DRAWN.away, 13)), w.says && el('small', { textContent: ' ' + visible(String(w.says)) })))),
    ...callers(n), ...told_side(n, text),
    n.shape && !n.plain && el('p', {}, el('small', { textContent: `Drawn by "${n.shape.name}"${n.shape.library ? ` of the library "${n.shape.library}"` : ''}. What the drawing says is that program's word.` })));
  const texts = () => text.replaceChildren(...(n.texts || []).map(([f, t]) => el('div', {}, el('h3', { textContent: f }), isMarkdown(f) ? asRead(cut(t)) : el('pre', { textContent: cut(t) }))));
  texts(); if (n.load && !n.got && !again) Promise.resolve(n.load()).then(() => { map.changed(n); if (map.here === n && $('panel').contains(text)) box(n, true); }, x => text.append(el('p', { textContent: x.message }))); address(n); pane = 'box';
}
// ---- what one can do with a box: its kind says it (does.js). Each is a proposal like any other, and changes one field of one file
/** a tap on a tick of the map: true when that changes something. Else the tap means the box, and its card says why */
function tapped(n, field) { const a = from.waits(n, prop.before) ? null : from.actions(n).find(a => a.sort === 'flips' && a.field === field); if (!a || a.no) return false; act(n.path, a.id); return true; }
function act(path, id) { return quickly(async () => { if (rough) { const at = opened_in; await making; if (at !== opened_in) return; flipped.clear(); rough = false; } const was = await change(path, id); return was && (still => told_change(path, id, was, still)); }); }
/** looked up anew at the moment of the tap, for the map may have changed since it was painted. → what the field said before, or nothing when nothing was done */
async function change(path, id, text) {
  const n = world.nodes.find(n => n.path === path), a = n && !from.waits(n, prop.before) && from.actions(n).find(a => a.id === id); if (!a || a.no) { if (a) throw new Error(`“${a.label}”: ${a.no}`); return null; }
  const own = prop, { file } = n, { field } = a, was = { value: n.data[field] }, now = await own.text(file);
  if (a.sort === 'sets') {
    const key = `${id} ${file}`, out = (was.value || '') === (text || '') ? now : wrote(now, field, text); if (out === now) return null;
    if (own.steps[own.steps.length - 1]?.does === key) own.undo(); if (await own.text(file) !== out) { if (own !== prop) return null; await own.edit(file, out); own.steps[own.steps.length - 1].does = key; } return was;      // written once more right away: one change, or none when it is as it was
  }
  const key = `${field} ${file}`, yes = !(flipped.get(key) ?? a.on), taps = own.steps.filter(s => !s.here && s.path === file && s.flips?.[0] === field).reverse(), out = turned(now, field, yes, [...taps.map(s => s.before), ...await world.files.text(file).then(t => [t], () => [])]); if (out === now) return null;
  if (taps.length) { const { steps, undone } = own; try { await own.without(steps.indexOf(taps[0])); if (await own.text(file) === out) { if (own !== prop) return null; flipped.set(key, yes); return was; } } catch { /* something else builds on it */ } Object.assign(own, { steps, undone, files: null }); }      // the tap before is taken back, and no change is left of both
  if (own !== prop) return null; await own.edit(file, out); own.steps[own.steps.length - 1].flips = [field, yes]; if (own !== prop) return null; flipped.set(key, yes); return was;      // own: another map may open while a file is read, with the same paths in it
}
/** the line above the map names the true box, its place, and what its file would say now: whatever a drawing wrote beside the tick. Once, and again when it changes: who sees that, and how it can be lost */
let kept_as;
async function told_change(path, id, was, still = () => true) {
  const n = world.nodes.find(n => n.path === path), a = n && from.actions(n).find(a => a.id === id); if (!a) return; const q = v => { const s = v === true ? 'yes' : v === false ? 'no' : typeof v === 'object' ? told(v) : String(v); return `“${s.length > 90 ? s.slice(0, 90) + ' …' : s}”`; }, v = n.data[a.field];
  const keeps = !!await address(map.here); if (!still()) return; const more = mine().length > 0 && keeps !== kept_as; if (more) kept_as = keeps;
  say(visible(`“${n.name}”${n.up ? `, in ${n.up.name}` : ''}: ${a.name} ${a.on || v === false ? `is ${q(v)} now.` : `says nothing now.${typeof was.value === 'string' && was.value ? ` It said ${q(was.value)}.` : ''}`}${!more ? '' : kept_here.can ? ` Only you see this, and ${keeps ? '' : 'a reload or '}closing the tab can lose it. Save keeps it in this browser; the green button is for showing it to others.` : ` Only you see this until you hand it on: the green button. ${!keeps ? 'This page doesn’t keep it: a reload or closing the tab loses it, unless you download it as a file there.' : 'After a reload, open this folder again and it is there; closing the tab can lose it.'}`}`));
}
function can_do(n) {
  const A = from.actions(n); if (!A.length) return [];
  if (from.waits(n, prop.before)) return [el('div', { className: 'one', style: { '--l': '#1f5fbf' } }, el('b', { textContent: 'not loaded ' }), 'What a tap does here is changed by what is proposed. ', el('button', { textContent: 'Load it', on: () => done(() => { prop.free = true; }, n) }))];
  let was; const write = a => ask(a.asks || a.label, typeof n.data[a.field] === 'string' ? n.data[a.field] : '', null, async t => { was = await change(n.path, a.id, t); if (!was) { box(n, true); return false; } }, false, n, () => told_change(n.path, a.id, was)), can = A.filter(a => !a.no);
  return [can.length > 0 && el('div', { className: 'row', role: 'group', ariaLabel: 'What you can do' }, ...can.map(a => el('button', { textContent: visible(a.sort === 'flips' && a.on ? a.undo : a.label), title: visible(a.says), on: () => a.sort === 'flips' ? act(n.path, a.id) : write(a) }))), ...A.filter(a => a.no).map(a => el('p', {}, el('small', { textContent: visible(`“${a.sort === 'flips' && a.on ? a.undo : a.label}” can’t be done here: ${a.no}.`) })))].filter(Boolean);
}
/** a class or a function in ordinary code: the files that import its file are known, its callers aren't, and the card says so */
function callers(n) { const f = !n.concept && ['class', 'function'].includes(n.kind) && n.path.includes('#') && world.nodes.find(x => x.path === n.file); return f ? [el('p', { className: 'few' }, el('small', { textContent: 'The map can’t tell what uses this, only which files import its file: ' }), link(f))] : []; }
/** what somebody proposed or remarked on this box: it stands at the top of the box, with its words and the way back */
function done_here(n) {
  const at = new Set([n.path, n.file, ...files_of(n)].filter(Boolean)), S = prop.steps.filter(s => !s.here && (at.has(s.path) || at.has(s.to))); if (!S.length) return [];
  const back = s => el('button', { className: 'to', textContent: 'Take it back', on: () => done_with(s) }), where = !unsaved() ? 'It is saved in this browser, and nowhere else, until you hand it on.' : !where_now(world.files, fits).kept ? 'Only in this tab until you hand it on.' : 'It lies in the address of this page, and nowhere else, until you hand it on.';
  return [el('div', { className: 'mine' }, ...S.flatMap(s => [s.do === 'remove' && el('p', {}, el('b', { textContent: 'To be deleted. ' }), 'The file stays until somebody takes this over. ', back(s)), s.do !== 'note' && s.do !== 'remove' && el('p', {}, el('b', { textContent: { edit: 'Changed here on the map. ', add: 'New, made here on the map. ', move: 'Moved here on the map. ' }[s.do] || '' }), el('button', { className: 'to', textContent: 'Before and after', on: () => proposal() })), s.note && el('p', {}, el('b', { textContent: 'Remark: ' }), visible(String(s.note)), ' ', s.do === 'note' && back(s))].filter(Boolean)), el('p', {}, el('small', { textContent: where + ' ' }), el('button', { className: 'to', textContent: 'Hand on …', on: () => proposal() })))];
}
function done_with(s) { return in_turn(async () => { const at = map.here?.path; prop.steps = prop.steps.filter(x => x !== s); prop.files = null; if (await changed() === false) return; const n = world.nodes.find(n => n.path === at); if (n) { map.select(n); box(n, true); } }); }
/** the lines that one drawn line stands for: of its sort, from a box in the one end to a box in the other */
const lies_in = (n, box) => { for (; n; n = n.up) if (n === box) return true; return false; };
function meant_by(l) { const L = []; for (const n of world.nodes) if (lies_in(n, l.from)) for (const k of n.links) if (k.name === l.link.name && lies_in(k.to, l.to) && !lies_in(k.to, n) && !lies_in(n, k.to)) L.push([n, k]); return L; }
/** what one line says, part by part: why, and what goes across. A name of another relationship in it (a contract, say) is a box one can go to */
function told_line(n, k) {
  const d = k.said || {}, F = n.scope?.forms.links, own = F?.[k.name]?.fields || {}, rows = [], why = typeof d.says === 'string' && d.says ? d.says : k.found ? 'Found in the text of the file; nobody wrote down why.' : ''; if (k.built) rows.push(['version', [visible(k.says.split('; ')[0]), k.built.at && k.built.at !== k.to && [' ', link(k.built.at)]].flat().filter(Boolean)]);
  for (const [m, v] of Object.entries(d)) { if (['to', 'says', 'built_for', 'with'].includes(m)) continue; const L = [].concat(v).map(y => { const to = F && m in F && n.links.find(x => x.name === m && x.written === String(y)); return to ? [link(to.to), to.to.says && el('small', { textContent: ' ' + visible(String(to.to.says)) })] : [visible(typeof y === 'object' ? told(y) : String(y))]; }); rows.push([own[m]?.label || plain(m), L.flatMap((x, i) => i ? [el('br'), ...x] : x).filter(Boolean)]); }
  if (typeof d.with === 'string') rows.push(['together with', [visible(d.with)]]); return { why, rows };
}
/** one of the lines that a drawn line stands for. named: with the boxes it runs between */
function part([n, k], named) {
  const { why, rows } = told_line(n, k); return el('div', { className: 'one', style: { '--l': colour(k.colour) } }, named && el('div', {}, link(n, [k.to]), ' → ', link(k.to, [n])), why ? el('p', { className: 'why', textContent: visible(why) }) : el('p', {}, k.to.says && el('span', {}, el('b', { textContent: `${k.to.name}: ` }), visible(k.to.says), el('br')), 'The files don’t say why. ', n.concept && n.file && !n.closed && el('button', { className: 'to', textContent: 'Write it down', on: () => edit(n.file) })), ...rows.map(([t, V]) => el('div', { className: 'part' }, el('small', { textContent: t }), el('div', {}, ...V))));
}
/** at the end of a line one has followed: the line first, one by one if it is several, and the way to its other end */
function following(n) {
  const l = followed; if (!l || ![l.from, l.to].some(x => x.path === n.path)) { followed = null; return []; }
  const L = meant_by(l), all = L.length ? L : [[l.from, l.link]], far = l.from.path === n.path ? l.to : l.from;
  return [el('h3', { textContent: all.length === 1 ? 'The line you follow' : `The ${all.length} lines you follow` }), ...all.slice(0, 40).map(x => part(x, true)), all.length > 40 && el('p', { textContent: `… ${all.length} in all` }), el('div', { className: 'row' }, el('button', { className: 'to', textContent: `To its other end: ${far.name}`, on: () => visit(far, l) }), el('button', { className: 'to', textContent: 'Let it go', on: () => map.release() }))].filter(Boolean);
}
/** what a line says, in a card at the pointer: that is where one looks. It opens when the pointer rests on a line, and stays when one taps the line; then it goes along with its place on the map */
let kept = null, over = null;                                   // kept: the line whose card stays   over: {l, x, y}: whose card is there, and where on the map
/** the card goes, whether or not the map still holds its line: lines that come anew, a picture that was read or a step back let go of it, too */
function let_go() { uncard(); if (map.strands.thread) map.release(); }
/** a finger on the map while something lies open over it means: away with that, and nothing else. Asked before any of them closes */
let spent = false; addEventListener('pointerdown', e => { spent = e.target !== $('map') ? false : kept || !$('menu').hidden || !$('doors').hidden || !$('found').hidden ? 'card' : !$('panel').hidden && pane !== 'box' && innerWidth < 900 && 'panel'; }, true);      // what a box says is different: with it open, a tap on the next box means that one
function uncard() { clearTimeout(resting); kept = null; over = null; $('card').hidden = true; }
/** the places a card can take: below the pointer, above, beside it, or in a corner of the map */
function spots(x, y, w, h) { const X = a => Math.max(6, Math.min(map.W - w - 6, a)), Y = b => Math.max(map.above + 6, Math.min(map.H - h - 6, b)), m = innerWidth < 900 ? w / 2 : 24; return [[x - m, y + 18], [x - m, y - h - 16], [x + 20, y - h / 2], [x - w - 20, y - h / 2], [0, 0], [map.W, 0], [0, map.H], [map.W, map.H]].map(([a, b]) => [X(a), Y(b)]); }
/** the one that hides least of the two ends of the line, never what one points at, and is near */
function best(S, x, y, w, h, l) {
  const R = [l.from, l.to].map(n => { const r = map.box(n), a = Math.max(0, r.x), b = Math.max(map.above, r.y); return [a, b, Math.min(map.W, r.x + r.w) - a, Math.min(map.H, r.y + r.h) - b]; }).filter(r => r[2] > 0 && r[3] > 0 && r[2] * r[3] < map.W * map.H * .5), lap = (a, b, c, d) => Math.max(0, Math.min(a + b, c + d) - Math.max(a, c));
  const cost = S.map(([a, b]) => (x > a - 4 && x < a + w + 4 && y > b - 4 && y < b + h + 4 ? 9 : 0) + R.reduce((s, r) => s + lap(a, w, r[0], r[2]) * lap(b, h, r[1], r[3]) / (r[2] * r[3]), 0) + Math.hypot(Math.max(a - x, 0, x - a - w), Math.max(b - y, 0, y - b - h)) / 1000); return cost.indexOf(Math.min(...cost));
}
function hold_card() {
  if (!over || $('card').hidden) return; const c = $('card'), { x: X, y: Y, s } = map.cam, x = X + over.x * s, y = Y + over.y * s, off = x < 0 || y < map.above || x > map.W || y > map.H; c.style.visibility = off ? 'hidden' : ''; if (off) return;
  const S = spots(x, y, c.offsetWidth, c.offsetHeight); over.side ??= best(S, x, y, c.offsetWidth, c.offsetHeight, over.l); const [a, b] = S[over.side]; c.style.left = `${$('map').offsetLeft + a}px`; c.style.top = `${b}px`;
}
/** why a line is there; where nobody wrote it, what its far end is, under the name of that end, so that it isn't taken for a reason */
const reason = (why, k) => why ? visible(why) : k.to.says ? `${k.to.name}: ${visible(k.to.says)}` : '';
const files = (n, what = 'file') => `${n.toLocaleString('en')} ${what}${n === 1 ? '' : 's'}`, of_net = o => (o.left.files ? 'at least ' : '') + [o.files && files(o.files), o.tests && files(o.tests, 'test')].filter(Boolean).join(' and '), large = s => s[0].toUpperCase() + s.slice(1);
/** a line from folder to folder: how many files it stands for, how many run the other way, and what of it nobody has read yet */
function told_net(l) {
  if (l.large) return told_large(l);
  const o = l.net, u = o.left, back = map.strands.shown.find(p => p.net && p.a === l.to && p.b === l.from && p.sort === l.link.name), left = [u.files && files(u.files), u.tests && files(u.tests, 'test'), u.rest && `${u.rest.toLocaleString('en')} translations, examples or others’ code`].filter(Boolean), word = plain(l.link.name);
  return [`${large(of_net(o))} in “${l.from.name}”.`, back ? `The other way: ${of_net(back.net)} in “${l.to.name}”.` : 'None found the other way.', left.length > 0 && `Not read yet in “${l.from.name}”: ${left.join(', ')}.`, `Only “${word}” is counted here. The two can be tied in other ways, too.`].filter(Boolean);
}
/** the same between two large parts: how many of all the files there, and how many the other way */
const verb = (n, sort) => (sort === 'mentions' ? 'mention' : 'use') + (n === 1 ? 's' : '');
const told_large = l => { const other = L => L?.find(t => t.a.n === l.to && t.b.n === l.from), back = other(big?.ties), only = other(big?.tested), word = plain(l.link.name), o = l.large, u = unread_in(world.nodes)(l.from), left = [u.files && files(u.files), u.tests && files(u.tests, 'test')].filter(Boolean); return [`${o.files.toLocaleString('en')} of the ${files(o.all)} in “${l.from.name}” ${verb(o.files, l.link.name)} “${l.to.name}”.`, back ? `The other way: ${back.files.toLocaleString('en')} of the ${files(back.a.all)} in “${l.to.name}”.` : only ? `The other way only tests: ${files(only.tests, 'test')} in “${l.to.name}”.` : 'None found the other way.', o.tests > 0 && `And ${files(o.tests, 'test')}, which ${o.tests === 1 ? 'isn’t' : 'aren’t'} in the number on the map.`, left.length > 0 && `Not read yet in “${l.from.name}”: ${left.join(', ')}.`, `Only “${word}” is counted here. The two can be tied in other ways, too.`].filter(Boolean); };
function card(l, L, stays, here = false) {
  const sort = plain(l.link.name), form = l.from.scope?.forms.links[l.link.name], all = l.sum || l.count > 1 ? meant_by(l) : [], one = all.length === 1 ? all[0] : all.length ? null : [l.from, l.link], same = x => x.from === l.from && x.to === l.to && x.link.name === l.link.name, more = L.filter(x => !same(x)), at = (stays ? map.tapped : map.pointed) || { x: map.W / 2, y: map.H / 2 }, name = (n, m) => stays ? link(n, [m], l) : el('b', { textContent: named(n, [m]) });
  const c = $('card'), head = el('div', { className: 'ends' }, name(l.from, l.to), el('span', { className: 'verb', textContent: ` ${sort} ` }), name(l.to, l.from)), part_of = ([n, k]) => { const { why, rows } = told_line(n, k); return [el('p', { className: 'why', textContent: reason(why, k) || 'The files don’t say why.' }), ...rows.slice(0, 3).map(([t, V]) => el('div', { className: 'part' }, el('small', { textContent: t }), el('div', {}, ...V.map(v => v?.tagName === 'BUTTON' ? v.textContent : v))))]; };
  const net = (l.net || l.large) && told_net(l);
  if (!stays) c.replaceChildren(...[head, ...(net ? net.slice(0, 2).map(t => el('p', { textContent: t })) : one ? part_of(one) : [el('p', { textContent: `${all.length} lines run here, drawn as one:` }), ...all.slice(0, 4).map(([n, k]) => el('p', { className: 'few' }, el('b', { textContent: `${n.name} → ${k.to.name}` }), el('span', { textContent: ` ${reason(told_line(n, k).why, k)}` })))]), el('small', { textContent: one || net ? 'Click it, and this stays.' : `Click it for all ${all.length}.` })].filter(Boolean));
  else {
    // whoever points at the far end, or at something in it, is touched when it changes
    const on = new Map(); for (const n of world.nodes) if (!lies_in(n, l.to)) for (const k of n.links) if (!k.found && lies_in(k.to, l.to)) { const u = on.get(n) || new Set(); u.add(plain(k.name)); on.set(n, u); } const T = [...on];
    c.replaceChildren(...[el('button', { className: 'x soft', textContent: '✕', ariaLabel: 'let go of the line', on: let_go }), head, form?.says && el('p', {}, el('small', { textContent: `“${sort}”: ${visible(String(form.says))}` })),
      ...(net || []).map(t => el('p', { textContent: t })),
      one ? part(one, one[0] !== l.from || one[1].to !== l.to) : el('h3', { textContent: `${all.length} lines run here, drawn as one` }), ...(one ? [] : all.slice(0, 40).map(x => net && x[1].found ? el('div', { className: 'one', style: { '--l': colour(x[1].colour) } }, link(x[0], [x[1].to]), ' → ', link(x[1].to, [x[0]])) : part(x, true))), !one && all.length > 40 && el('p', { textContent: `… ${all.length} in all` }),
      T.length > 0 && el('details', {}, el('summary', { textContent: `If “${l.to.name}” changes: look at ${T.length === 1 ? 'one box' : T.length + ' boxes'}` }), el('div', { className: 'ties' }, ...T.slice(0, 30).map(([n, S]) => el('div', {}, link(n, T.map(x => x[0])), el('small', { textContent: ' ' + [...S].join(', ') }))), T.length > 30 && `… ${T.length} in all`)),
      more.length > 0 && el('details', {}, el('summary', { textContent: `Close beside it: ${more.length === 1 ? 'one more line' : more.length + ' more lines'}` }), ...more.slice(0, 40).map(x => el('div', { className: 'one', style: { '--l': colour(x.link.colour) } }, el('button', { className: 'to', textContent: `${x.from.name} ${plain(x.link.name)} ${x.to.name}${x.net ? `: ${of_net(x.net)}` : x.count > 1 ? ` ×${x.count}` : ''}`, on: () => card(x, L, true, true) }))), more.length > 40 && el('p', { textContent: `… ${more.length} in all` }))].filter(Boolean));
  }
  put_card(l, at, stays, here);
}
function put_card(l, at, stays, here) { const c = $('card'); c.classList.toggle('stays', stays); c.style.setProperty('--l', colour(l.link.colour)); if (!here || !over) over = { l, x: (at.x - map.cam.x) / map.cam.s, y: (at.y - map.cam.y) / map.cam.s }; kept = stays ? l : null; c.hidden = false; c.scrollTop = 0; over.side = null; hold_card(); }
/** several lines in one cable: all of them, in the order of what they say, each with its reason; a tap on one shows it alone */
function bundle(L, stays) {
  const at = (stays ? map.tapped : map.pointed) || { x: map.W / 2, y: map.H / 2 }, by = new Map(); for (const x of L) { const k = plain(x.link.name); if (!by.has(k)) by.set(k, []); by.get(k).push(x); }
  const G = [...by].sort((a, b) => b[1].length - a[1].length), why = x => x.net ? of_net(x.net) : reason(told_line(x.from, x.link).why, { to: x.to }), row = x => { const t = [el('b', { textContent: `${x.from.name} → ${x.to.name}` }), why(x) && el('span', { textContent: ` ${why(x)}` })]; return stays ? el('button', { className: 'pick', on: () => { map.strands.only(x); card(x, L, true, true); } }, el('span', {}, ...t.filter(Boolean))) : el('p', { className: 'few' }, ...t.filter(Boolean)); };
  $('card').replaceChildren(...[stays && el('button', { className: 'x soft', textContent: '✕', ariaLabel: 'let go of the lines', on: let_go }), el('div', { className: 'ends' }, el('b', { textContent: `${L.length} lines run here together` })),
    ...(stays ? G.flatMap(([k, X]) => [el('h3', { textContent: `${k}: ${X.length}` }), ...X.slice(0, 60).map(row), X.length > 60 && `… ${X.length} in all`]) : [el('p', { textContent: G.slice(0, 4).map(([k, X]) => `${k} ×${X.length}`).join(', ') + (G.length > 4 ? ' …' : '') }), ...L.slice(0, 3).map(row), el('small', { textContent: `Click for all ${L.length}, one by one.` })])].filter(Boolean)); put_card(L[0], at, stays, false);
}
/** the rows that the box's kind asks for (side.js), as the page shows them */
function told_side(n, text) {
  const S = side(n, world), i = S.findIndex(r => r.rest), out = [];
  const one = r => {
    if (r.part === 'libraries') return libraries(n); if (r.part === 'lay') return (!world.files.owner || lent(n)) && n.kids.filter(k => !k.ghost).length > 1 && where_lay(n) ? [lying(n)] : []; if (r.part === 'texts') return [text];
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
    return el('div', { className: 'one', style: { '--l': '#1f5fbf' } }, el('b', { textContent: a }), ` ${got.length < every.length ? `${got.length} of its ${every.length} words are taken` : 'everything it gives is taken'}; used here: ${used} ${used === 1 ? 'box' : 'boxes'}, ${tied} ${tied === 1 ? 'relationship' : 'relationships'} `, off, ' ', what_it(n, a),
      ...sorts.map(([is, title]) => [title, every.filter(f => u.lib.forms[f].is === is)]).filter(x => x[1].length).map(([title, L]) => el('div', { className: 'row', role: 'group', ariaLabel: `${title} of ${a}` }, el('small', { textContent: title }), ...L.map(f => el('button', { className: 'to' + (got.includes(f) ? ' on' : ''), textContent: plain(f), ariaPressed: String(got.includes(f)), on: () => pick(f) })))));
  });
  const field = el('input', { placeholder: 'owner/repository/folder', ariaLabel: 'Address of a library', autocapitalize: 'off', autocomplete: 'off', spellcheck: false }), put = (at, name = at.split('@')[0].split('/').pop()) => list_to(n.path, name in list ? `${name}-2` : name, at);
  const form = el('form', { className: 'row' }, field, el('button', { textContent: 'Put it on the list' })); form.addEventListener('submit', e => { e.preventDefault(); const at = field.value.trim(); if (!/^[\w.-]+\/[\w.-]+(\/[\w.-]+)*(@[\w.\/-]+)?$/.test(at)) say('Write the address of a library as owner/repository/folder.', true); else put(at); });
  const known = Object.values(list).map(v => String(typeof v === 'string' ? v : v?.from)), rest = OURS.filter(([k]) => !(k in list) && !known.some(v => v.replace(/@.*/, '').endsWith('kindfold-library/' + k)));
  return [el('h3', { textContent: 'Libraries on its list' }), el('button', { className: 'to', textContent: 'All libraries on this map', on: () => books() }), all.length ? el('p', {}, el('small', { textContent: 'Tap a word to leave it out or to take it again. The map obeys at once; it is a proposal, your file stays as it is.' })) : el('p', { textContent: 'None: it knows only its own words. A library brings kinds, relationships, ways of drawing and questions.' }), ...all, el('p', {}, el('b', { textContent: 'Add one' })), form,
    rest.length > 0 && el('div', { className: 'row' }, el('small', { textContent: 'for example' }), ...rest.map(([k, s]) => el('button', { className: 'to', title: s, on: () => put(LIBRARY + k, k) }, `+ ${k}`, el('small', { textContent: ` ${s}` }))))];
}
/** every list of libraries on this map: [project, its list]. A project is a folder with an about.toml of its own at the top: the opened one, and each repository open inside it */
const lists_here = () => world.nodes.filter(may_list).map(n => [n, isList(n) ? n.data.uses : {}]);
/** where a library lies: with its owner and repository where they are known, so that one library is one, however each list writes it */
function lies_at(v, n) { const k = String(typeof v === 'string' ? v : v?.from ?? ''), own = /^https:\/\/github\.com\/([\w-]+\/[\w.-]+)/.exec(on_github(n) || '')?.[1] || ''; try { return written(step({ repo: own, version: '', path: '' }, k)); } catch { return k; } }
function shelved() { const N = new Set(lists_here().flatMap(([n, L]) => Object.values(L).map(v => lies_at(v, n)))).size; shelf.replaceChildren(icon(DRAWN.books, 18), el('span', { textContent: N ? ` Libraries: ${N}` : ' Libraries: none yet' })); }
/** what is imported, by library: from where, and which project takes how much of it. A tap on a project leads to its own list, where one changes it */
function books() {
  const L = lists_here(), M = new Map(); for (const [n, list] of L) for (const [a, v] of Object.entries(list)) { const k = lies_at(v, n); if (!M.has(k)) M.set(k, []); M.get(k).push([n, a]); }
  const page = k => { const m = !k.startsWith('.') && /^([\w-]+\/[\w.-]+)((?:\/[^@]+)?)(?:@(.+))?$/.exec(k); return m && `https://github.com/${m[1]}${m[2] || m[3] ? `/tree/${m[3] || 'HEAD'}${m[2]}` : ''}`; };
  const taken = (n, a) => { const u = n.scope.forms.words?.first.uses.get(a); if (!u) return 'could not be read'; const all = Object.keys(u.lib.forms), got = all.filter(f => (!u.take || u.take.includes(f)) && !u.leave.includes(f)).length, at = n.scope.forms.words.source, c = world.nodes.filter(m => m.concept && m.scope === n.scope && at[m.kind] === u.lib.at).length; return `${got < all.length ? `${got} of ${all.length} words, ` : ''}${c} ${c === 1 ? 'box' : 'boxes'}`; }, words = (n, a) => { const u = n.scope.forms.words?.first.uses.get(a); return u ? `${Object.keys(u.lib.forms).length} words ` : ''; };
  panel(el('h2', { textContent: 'Libraries' }), el('p', { textContent: 'A library lends words to a map: kinds of boxes, relationships, ways of drawing, questions. Each project has a list of its own, in its about.toml.' }),
    ...[...M].sort((a, b) => b[1].length - a[1].length).map(([k, U]) => { const at = page(k); return el('div', { className: 'one', style: { '--l': '#1f5fbf' } }, el('b', { textContent: U[0][1] }), el('small', { textContent: ` ${words(...U[0])}from ${k} ` }), at && el('a', { className: 'out', href: at, target: '_blank', rel: 'noopener noreferrer', ariaLabel: `${k} on GitHub` }, 'GitHub ', icon(DRAWN.away, 13)), ' ', U.filter(x => lent_by(...x)).slice(0, 1).map(x => what_it(...x))[0], ...U.map(([n, a]) => el('div', { className: 'takes' }, el('button', { textContent: n.name, title: 'Go to its list and change it', on: () => shelf_of(n) }), el('small', { textContent: ` ${taken(n, a)}` })))); }),
    !M.size && el('p', { textContent: 'Nothing is imported here so far.' }),
    L.length > 0 && el('h3', { textContent: 'Add or change' }), L.length > 0 && el('p', {}, el('small', { textContent: 'Choose the project whose list it is.' })), L.length > 0 && el('div', { className: 'row' }, ...L.map(([n]) => el('button', { className: 'to', textContent: n.name, on: () => shelf_of(n) }))),
    !L.length && el('p', { textContent: 'A list needs a project that says what it is. Give this one a name and a sentence first: then libraries can be put on its list.' }), !L.length && !world.files.owner && el('button', { textContent: 'Say what this is', on: () => describe(world.root) }));
  pane = 'books';
}
const lent_by = (n, a) => n.scope?.forms.words?.first.uses.get(a), what_it = (n, a) => el('button', { className: 'to', textContent: 'What it brings', ariaLabel: `What ${a} brings`, on: () => what_brings(n.path, a) });
/** whose list names a library: the project around this box, or the next one around that; else the first on the map that has it. → its path */
function near_list(n, a) { const L = lists_here().map(x => x[0]).filter(m => lent_by(m, a)); for (let x = n || world.root; x; x = x.up) if (L.includes(x)) return x.path; return L[0]?.path ?? ''; }
/** one library: each of its words, what it means, how it looks, what one can do with it. Told as the project at this path has it; counted in every project here that uses it.
    again: the folder has changed while one reads. Then what one reads stays where it is, and a picture that is still true stays as it was made, large or small */
const AT_ONCE = 24, IN_ALL = 1500, LONG = 8000;             // so many pictures are painted at one tap, in so many milliseconds; the others wait for a tap of their own. A longer example is not drawn
let told_of = [], pictures = new Map(), wanted_too = new Set(); const unfolded = new Set();
function what_brings(path, a, again) {
  const L = lists_here(), n = L.map(x => x[0]).find(n => n.path === path), use = n && lent_by(n, a); if (!use) { books(); return; }
  if (!again) { pictures = new Map(); wanted_too = new Set(); }
  // where one reads just now: the first thing that begins in sight, else the one that fills it. And how far somebody has moved along a large picture, and what the keyboard stands on. Looked up before anything is built: a picture that stays is taken out of the old card for it
  const P = $('panel'), top = again ? P.scrollTop : 0, edge = P.getBoundingClientRect(), marks = top ? [...P.querySelectorAll('[data-at]')].map(e => [e.dataset.at, e.getBoundingClientRect()]).filter(([, r]) => r.height && r.bottom > edge.top && r.top < edge.bottom) : [], [mark, stood_at] = marks.find(([, r]) => r.top >= edge.top) || marks.pop() || [], along = [...P.querySelectorAll('.along')].map(e => [e, e.scrollLeft]), on_key = again && P.contains(document.activeElement) ? document.activeElement : null, its = on_key?.matches('summary') && on_key.parentElement.dataset.at;
  const k = lies_at(n.data.uses[a], n), same = [[n, a], ...L.flatMap(([m, l]) => m === n ? [] : Object.entries(l).filter(([b, v]) => lent_by(m, b) && lies_at(v, m) === k).slice(0, 1).map(([b]) => [m, b]))], on = builds_on(use);
  const itself = {}; for (const x of world.nodes) if (!x.concept && BY_MAP.includes(x.kind)) itself[x.kind] = (itself[x.kind] || 0) + 1;
  const all = brings(same.map(([m, b]) => ({ name: m.name, forms: m.scope.forms, use: lent_by(m, b), nodes: world.nodes.filter(x => x.concept && x.scope === m.scope) })), itself);
  const some = s => { s = String(s); return visible(s.length > 1000 ? s.slice(0, 1000) + ' …' : s); }, at = (key, e) => { e.dataset.at = key; return e; };
  const fold = (key, o, head, ...kids) => { const d = at(`fold ${key}`, el('details', { ...o, open: unfolded.has(key) }, el('summary', {}, ...head), ...kids)); d.addEventListener('toggle', () => { d.open ? unfolded.add(key) : unfolded.delete(key); }); return d; };
  const wide = Math.max(120, (P.hidden ? innerWidth >= 900 ? 400 : innerWidth : P.clientWidth) - 64), high = wide < 420 ? 120 : 180;
  // the example that the library itself brings for a kind, else the smallest box of the map that is of it: both painted by the map itself. Where there is neither, that is said, and nothing is made up
  // The card stands at once. An example with a way of drawing of its own comes a moment later: its room is there from the start, and stays as high as it is while one sees it, so nothing one reads moves
  const example = w => { try { const x = from.sample(n.scope, w.kind, w.example); return x && [map.apart(x[0]), x[1]]; } catch (e) { console.warn(e); return null; } }, canvas = label => { const c = el('canvas', { ariaLabel: label }); c.setAttribute('role', 'img'); return c; }, note = t => el('p', {}, el('small', { textContent: t }));
  /** a picture with writing too small to read, or one that is cut off below, gets large with a tap, and small again with the next; one moves along it with a finger */
  const drawn = (m, b) => {
    const c = canvas(`${b.name}, an example`); if (!m.snap(b, c, wide, high)) return null; const now = parseFloat(c.style.width), all = b.bw * 14 / (13 * b.z), cut = c.cut; if (all < now * 1.15 && !cut) return c;
    const small = cut ? 'It goes on below: tap it to see all of it' : 'Tap it to read it', hint = el('small', { textContent: small }), e = el('button', { className: 'shot', ariaLabel: `${b.name}, an example. Make it large`, ariaPressed: 'false', on: () => { const big = e.ariaPressed !== 'true'; e.ariaPressed = String(big); m.snap(b, c, big ? 2000 : wide, big ? 1400 : high, big, 2000); hint.textContent = !big ? small : c.cut ? 'It is longer still: this is its upper part. Tap it to make it small again' : 'Tap it to make it small again'; const r = e.closest('.room'); if (r) r.style.height = 'auto'; } }, c); return el('div', {}, el('div', { className: 'along' }, e), hint);
  };
  const later = (m, b) => { const room = el('div', { className: 'room', style: { height: `${high + 24}px` } }, el('small', { textContent: 'being drawn …' })), no = () => room.replaceChildren(el('small', { textContent: visible((m.world.wrong[0]?.[1] || 'its way of drawing gave no answer').replace(/^is shown as a plain box, because /, 'No picture: ').replace(/^its/, 'No picture: its')) }));
    m.prepare(m.world).then(() => { m.lay(); const c = !b.plain && drawn(m, b); if (!c) no(); else { room.replaceChildren(c); room.classList.add('there'); } if (room.isConnected && room.getBoundingClientRect().top > P.getBoundingClientRect().bottom) room.style.height = 'auto'; }).catch(e => { console.warn(e); no(); }); return room; };      // below the edge nobody sees it yet: there it takes only the room it needs
  const begun = performance.now(); let many = 0, shown_one = false;
  /** the library's own example: the picture that stands there already, as long as nothing in it is different now */
  const brought = (key, w) => {
    if (w.example.length > LONG) return note('The library’s example of this kind is too long to be drawn here.'); const d = n.scope.forms.like(w.kind), sign = JSON.stringify([w.example, d, n.scope.forms.all[d.draw?.shape]?.code, wide]), was = pictures.get(key); if (was?.sign === sign) { shown_one = true; return was.e; }
    const x = example(w); if (!x) return null; const [m, b] = x, c = b.shape ? later(m, b) : drawn(m, b); if (!c) return null; shown_one = true; const e = el('div', { className: 'shot' }, c); pictures.set(key, { sign, e }); return e;
  };
  const found = w => { const b = w.boxes.filter(b => b.bw).sort((x, y) => x.bw * x.bh - y.bw * y.bh)[0], c = b && canvas(`${b.name}, as it stands on the map`), made = b && map.snap(b, c, wide, 180);
    if (made === null) return el('p', {}, el('small', { textContent: 'On your map, and too large to be painted here: ' }), link(b, w.boxes)); if (!made) return bare && !w.itself ? null : note(w.itself ? 'Nobody has written such a box here so far, and the library brings no example of it that the map can show. What the map finds by itself under the same word is not of this kind.' : 'No box here is of this kind, and the library brings no example of it that the map can show.');
    return el('button', { className: 'shot', title: b.path, on: () => visit(b) }, c, el('small', { textContent: `from your map${c.cut ? ', its upper part' : ''}: ${visible(named(b, w.boxes))}` })); };
  const shot = (key, w) => {
    if (!pictures.has(key) && !wanted_too.has(key) && (w.example || w.boxes.length) && (many >= AT_ONCE || performance.now() - begun > IN_ALL)) { const room = el('div', { className: 'shot' }, el('button', { className: 'to', textContent: 'Show its picture', ariaLabel: `Show the picture of ${w.name}`, on: () => { wanted_too.add(key); room.replaceWith(shot(key, w) || note('There is no picture of it.')); } })); return room; }
    many++; return w.example && brought(key, w) || found(w);
  };
  const kinds = all.find(s => s.is === 'kind')?.words || [], bare = kinds.length > 0 && !kinds.some(w => w.example);          // bare: a library from before there were examples. Said once, not at each kind
  const told_row = w => [...w.rows.filter(x => x[1] !== w.says).map(([t, s, exact]) => at(`${w.form} ${t}`, el('div', { className: 'part' }, el('small', { textContent: t }), el('div', {}, some(s), exact && el('code', { textContent: some(exact) }))))),
    w.boxes.length > 0 && el('div', { className: 'row' }, el('small', { textContent: 'See it on the map:' }), ...w.boxes.slice(0, 12).map(b => link(b, w.boxes)), w.boxes.length > 12 && ` … ${w.boxes.length - 12} more`)];
  const head = w => [el('b', { textContent: w.name }), w.says && el('small', { textContent: ` ${some(w.says)}` })], word = (w, kind) => { const key = `${k} ${w.form}`; return at(key, el('div', { className: 'one', style: { '--l': colour(w.colour) } }, ...(kind ? [el('div', { className: 'name' }, ...head(w)), shot(key, w), fold(key, {}, [el('small', { textContent: 'More about it' })], ...told_row(w))] : [fold(key, {}, head(w), ...told_row(w))]))); };
  const parts = all.flatMap(s => { const title = `${s.title}: ${s.words.length}`, W = s.words.map(w => word(w, s.is === 'kind')); return s.is === 'shape' && all.length > 1 ? [fold(`${k} /shape`, { className: 'group' }, [el('b', { textContent: title })], ...W)] : [el('h3', {}, title, s.is === 'kind' && shown_one && el('small', { textContent: ' · examples from the library' })), ...W]; });
  panel(el('h2', { textContent: a }), el('small', { className: 'from', textContent: k, title: k }), !all.length && el('p', { textContent: 'It gives no words.' }), bare && el('p', { className: 'bare' }, el('small', { textContent: 'This version of the library brings no pictures of its own. Where your map has such a box, you see that one.' })), ...parts,
    all.length > 0 && el('p', { textContent: 'A library is a folder of words that any project can use. Each word is a kind of box, a relationship, a way of drawing or a question.' }), kinds.length > 0 && el('p', { textContent: 'The card of a box opens with a tap, whatever its kind; on a phone, a box too small to read comes closer first, and a line under your finger opens with the next tap. What else one can do with a box stands under “More about it”.' }), on.length > 0 && el('p', { textContent: `This one uses words of other libraries itself: ${on.join(', ')}.` }),
    el('div', { className: 'row' }, el('button', { className: 'to', textContent: `Change what ${n.name} takes`, on: () => shelf_of(n) }), el('button', { className: 'to', textContent: 'All libraries on this map', on: () => books() })));
  told_of = [path, a]; pane = 'brings'; P.scrollTop = top; for (const [e, x] of along) if (e.isConnected) e.scrollLeft = x;
  const still = key => [...P.querySelectorAll('[data-at]')].find(e => e.dataset.at === key), now = mark && still(mark); if (now) P.scrollTop += now.getBoundingClientRect().top - stood_at.top;
  if (on_key) (on_key.isConnected ? on_key : its && still(its)?.querySelector('summary'))?.focus({ preventScroll: true });
}
/** the box of a project, opened at its list */
function shelf_of(n) { visit(n); const h = [...$('panel').querySelectorAll('h3')].find(h => h.textContent === 'Libraries on its list'); if (h) $('panel').scrollTop = h.offsetTop - 50; }
/** one library on the list, off it, or only some of its words: a proposal in the first about.toml, and one stays on the box */
function list_to(path, name, value) {
  return in_turn(async () => {
    const n = world.nodes.find(n => n.path === path); if (!n) return; const p = about_of(n), i = $('panel').scrollTop; say('');
    const text = uses(await prop.text(p), name, value);
    if (prop.steps[prop.steps.length - 1]?.lists === p) prop.undo();                          // trying one after the other leaves one proposal, and none when all is as before
    if (text !== await prop.text(p)) { await prop.edit(p, text); prop.steps[prop.steps.length - 1].lists = p; } if (await changed() === false) return; const m = world.nodes.find(n => n.path === path); if (m) { map.select(m); box(m); $('panel').scrollTop = i; }
  });
}
function told(v, d = 0) { const s = '  '.repeat(d); if (Array.isArray(v)) return v.map(x => typeof x === 'object' ? told(x, d) : s + x).join('\n'); if (v && typeof v === 'object') return Object.entries(v).map(([k, x]) => typeof x === 'object' ? `${s}${plain(k)}:\n${told(x, d + 1)}` : `${s}${plain(k)}: ${x}`).join('\n'); return s + v; }

// signs that nobody sees, or that turn the writing round, are written out
const visible = t => t.replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, c => `⟨${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}⟩`);

// ---- what could not be read
function wrong() { const L = world.wrong; $('wrong').hidden = !L.length; $('wrong').textContent = `${L.length} not read`; }
$('say').addEventListener('click', () => say(''));                // read, and out of the way
$('wrong').addEventListener('click', () => panel(el('h2', { textContent: 'Not read, or not as meant' }), ...world.wrong.slice(0, 200).map(([p, x]) => el('p', {}, el('b', { textContent: (p || world.name) + ' ' }), x)), world.wrong.length > 200 && `… ${world.wrong.length} in all`));

// ---- what one sees: which lines, which boxes stand out, and a question to all of them. Three buttons above the map; each says what is on, and opens right below itself
/** a list below a button. A tap beside it, Escape or the button itself closes it */
let menu_of = null;
function unmenu() { $('menu').hidden = true; menu_of?.setAttribute('aria-expanded', 'false'); menu_of = null; if (lit) { lit = null; light(); } }
function menu(b, ...kids) {
  const m = $('menu'), again = menu_of === b && !m.hidden; unmenu(); if (again) return; $('found').hidden = true; m.replaceChildren(...kids.filter(Boolean)); m.hidden = false; menu_of = b; b.setAttribute('aria-expanded', 'true');
  const r = b.getBoundingClientRect(), p = $('map').parentElement.getBoundingClientRect(); m.style.left = `${Math.max(4, Math.min(p.width - m.offsetWidth - 4, r.left - p.left))}px`; m.scrollTop = 0;
}
addEventListener('pointerdown', e => { if (!$('menu').hidden && !$('menu').contains(e.target) && !menu_of?.contains(e.target)) unmenu(); }, true);
// which lines one wants is a habit of the person, not of the map: the browser keeps it. off: the sorts one has switched off; none: no line at all
const LOOKS = 'kindfold lines', FOUND = 'found in texts'; let looks = { none: false, off: [], beyond: false }; try { const o = JSON.parse(localStorage.getItem(LOOKS)); if (o && Array.isArray(o.off)) looks = { none: !!o.none, off: o.off.filter(x => typeof x === 'string').slice(0, 200), beyond: !!o.beyond }; } catch { }
/** every sort of line on this map: how many there are, and how many run from one repository into another */
function sorts() { const N = new Map(); for (const n of world.nodes) for (const l of n.links) { const o = N.get(l.name) || { l, c: 0, out: 0, says: '', written: 0 }; o.c++; if (!l.found) o.written++; if (home(n) !== home(l.to)) o.out++; o.says ||= n.scope?.forms.links[l.name]?.says || ''; N.set(l.name, o); } return N; }
const MANY = 1500;                                             // so many lines of one sort are a grey cloud, and slow: they wait until one asks for them
let stood = new Set();                                        // the sorts that have been drawn on this map: what stands there doesn't go because more of it is found
const waits = ([k, o]) => Math.max((o.c - o.written) * (world.reader?.share || 1) + o.written, world.reader?.likely?.[k] || 0) > MANY && !stood.has(k) && !(looks.on || []).includes(k) && !looks.off.includes(k);      // while the files come in, as many as it looks like becoming, and a code file imports about four others, as a page mentions four (likely): else the lines would stand there and then go
/** the texts are read, and some sorts of lines stand only in them: they join the others, and the button says it */
let known = '';
let nets = new Set();                                         // the sorts that are drawn from folder to folder (between.js): one line stands for all of them. Once it is clear that there will be too many they stay so, and no line goes again
const too_many = ([k, o]) => o.c > MANY || (world.reader?.share || 1) > 1 && o.c * world.reader.share > MANY * 1.5, netted = x => { const [k] = x, y = !stood.has(k) && !(looks.on || []).includes(k) && !looks.off.includes(k); if (y && too_many(x)) nets.add(k); return y && nets.has(k); };
const kinds_in = N => [...N].map(x => x[0] + (netted(x) ? ' net' : waits(x) ? ' waits' : '')).sort().join('\n');
function read_through() { if (sum) sum.got = undefined; if (kinds_in(sorts()) !== known) relines(); else on_now(); }
function relines(change) {
  const N = sorts(); if (change) { change(looks, N); try { localStorage.setItem(LOOKS, JSON.stringify(looks)); } catch { } }
  if (change && big) big = null; if (sum) sum.got = undefined; if (big) big = large_of(world.root); map.parts(big); known = kinds_in(N); beyond = looks.beyond && [...N.values()].some(o => o.out); shown = new Set(looks.none ? [] : [...N].filter(x => !looks.off.includes(x[0]) && !netted(x) && !waits(x)).map(x => x[0]));
  for (const k of shown) if (N.get(k).c) stood.add(k);
  const net = looks.none || beyond ? [] : [...N].filter(netted).map(x => x[0]);
  map.lines(shown.size ? shown : null, { across: beyond && shown.size > 0, net: net.length ? net : null }); on_now(N); return N;
}
const ink_of = () => { const M = new Map(); for (const n of world.nodes) { const o = M.get(n.kind) || { n, c: 0 }; o.c++; M.set(n.kind, o); } return M; };
/** the boxes that stand out: the answers to a question, or those of the chosen kinds. lit: the kind one points at in the list, before one has chosen it */
let lit = null;
function light() { const K = lit ? new Set([lit]) : bright, on = !lit && asked ? asked.on : K.size ? new Map(world.nodes.filter(n => K.has(n.kind)).map(n => [n, { yes: true, text: '' }])) : null; map.answers(on); if (on && !lit && big) only_large(false); else if (!lit) on_now(); }
/** only the large parts, and what hangs on what (large.js): chosen for this map alone, and taken back with one tap. What is asked or highlighted lies inside them, so the two don't go together */
let big = null;
let sum = null;      // what was found on this map, {w, got, hope}: reckoned once, and again when more is read
const summed = () => { const got = !world.reader || world.reader.filled; if (sum?.w !== world) sum = { w: world, got: undefined, hope: hopes(world.root) }; if (got && sum.got === undefined) sum.got = large_of(world.root); return sum; }, can_large = () => summed().got || null;
function only_large(on) { uncard(); if (on) { bright.clear(); asked = null; light(); } big = on ? can_large() : null; if (big && $('parts').hidden) { $('parts').hidden = false; map.room($('parts').offsetHeight); } map.parts(big); on_now(); }      // the row takes its place first, then the arrows are laid for what is left
/** the row above the map. It is there from the start wherever there could be something to show, as high as it stays: first it says how far the reading is, then it is the button, then it says how a line is read: the one that is lifted, else the thickest that is drawn.
    Where the files are read and nothing was found, it goes, and the list under Lines says why. It lies in front of a strip that the map leaves free, so no box and no list moves when it does; and it doesn't come back by itself: where a picture is found only later, it comes when somebody next goes into a box or to the whole map, or asks for the picture under Lines. Once that was shown, it stays */
let telling = 0, row_above = new Row();
function told_parts() {
  const e = $('parts'), { got, hope } = summed(); clearTimeout(telling); e.hidden = !row_above.stands(world.files.at, summed(), big); const high = e.hidden ? 0 : e.offsetHeight; if (high !== map.above) map.lid(high); if (e.hidden) return; const left = unread_in(world.nodes)(world.root).files, num = n => n.toLocaleString('en');
  if (got === undefined) { e.replaceChildren(el('span', { textContent: hope ? `What hangs on what: ${num(Math.max(0, hope - left))} of ${files(hope)} read` : 'What hangs on what: still reading' })); telling = setTimeout(told_parts, 500); return; }
  if (!big) { e.replaceChildren(el('button', { className: 'soft', id: 'hangs', textContent: 'See what hangs on what', on: () => only_large(true) })); return; }
  const small = innerWidth < 600, L = map.large.L, l = map.strands.thread && map.large.lifted?.line, t = l || L[0];
  e.replaceChildren(el('span', {}, el('b', { textContent: t ? `${files(t.files)} in ${t.a.name} ${verb(t.files, big.sort)} ${t.b.name}` : 'No room here for an arrow' }), el('small', {}, `${small ? '' : plain(big.sort) + ', '}no tests${!small && left ? `, ${num(left)} unread` : ''} · `, el('button', { className: 'to', textContent: `${L.length} of ${big.ties.length} ${small ? '' : 'lines '}drawn`, on: () => lines_menu($('looks').querySelector('button')) }))), el('button', { className: 'soft', textContent: small ? 'All again' : 'Everything again', on: () => only_large(false) }));
}
/** the three buttons say what is on; the cross beside one takes it off */
let awaited = false;
function on_now(N = sorts()) {
  if (!world) return; told_parts(); map.large?.lay(); const by = looks.none || beyond ? [] : [...N].filter(netted).map(x => plain(x[0])), all = [...N].filter(([, o]) => o.c).length, few = [...shown].map(plain), busy = !!world.reader && !world.reader.filled, drawn = map.world !== world || map.strands.all_stand, some = shown.size + by.length > 0, none = some && !map.strands.all_of.L.length, text = (!all || none || !some && !looks.none) && busy ? 'Lines: reading …' : !all ? 'Lines: none here' : none && !drawn ? 'Lines: drawing …' : !shown.size && !by.length ? looks.none || ![...N].some(waits) ? 'Lines: off' : 'Lines: too many for all' : (few.length + by.length === all ? 'Lines: all' : few.length + by.length < 3 ? `Lines: ${[...few, ...by].join(', ')}` : `Lines: ${few.length + by.length} of ${all}`) + (by.length ? `, ${few.length + by.length === 1 ? '' : by.length === 1 ? by[0] + ' ' : 'some '}bundled` : '') + (few.length + by.length < 3 && [...N].some(x => waits(x) && !netted(x)) ? `, ${[...N].filter(x => waits(x) && !netted(x)).length} left off` : '') + (beyond ? ', between repositories' : '') + (busy || !drawn && some ? ', so far' : '');
  if (!drawn && !awaited) { awaited = true; map.strands.laid(20000).then(() => { awaited = false; on_now(); }); }      // the button speaks of lines only when they stand
  const one = (label, on, go, off) => el('span', { className: 'look' + (on ? ' on' : '') }, el('button', { className: 'soft', ariaExpanded: 'false', on: e => go(e.currentTarget) }, el('span', { textContent: label })), off && el('button', { className: 'soft off', textContent: '✕', ariaLabel: `Take off: ${label}`, on: off })), was = menu_of && [...$('looks').querySelectorAll('.look')].findIndex(x => x.contains(menu_of));
  const Q = questions(world); $('looks').replaceChildren(...[big ? one('Lines: large parts', true, lines_menu, () => { unmenu(); only_large(false); }) : one(text, all && (shown.size + by.length < all || beyond), lines_menu), one(bright.size && !asked ? `Highlight: ${[...bright].slice(0, 2).map(plain).join(', ')}${bright.size > 2 ? ' …' : ''}` : 'Highlight', !asked && bright.size > 0, kinds_menu, !asked && bright.size > 0 && (() => { bright.clear(); light(); unmenu(); })), Q.length > 0 && one(asked ? asked.asks : 'Questions', !!asked, ask_menu, asked && (() => { asked = null; light(); unmenu(); }))].filter(Boolean));
  if (was >= 0) { menu_of = $('looks').children[was]?.firstChild || null; menu_of?.setAttribute('aria-expanded', 'true'); }
}
const tick = (label, ink, on, set, says, many) => { const i = el('input', { type: 'checkbox', ariaLabel: label, checked: on }); i.addEventListener('change', () => set(i.checked)); return el('label', { className: 'sort', style: { '--l': ink } }, i, el('span', {}, el('b', { textContent: label }), ` ${many}`, says && el('small', { textContent: visible(String(says)) }))); };
/** the ten lines from folder to folder that stand for most files: where two boxes touch, the line between them is so short that one overlooks it */
function thickest() {
  if (big) { const as = t => map.large.L.find(p => p.a === t.a.n && p.b === t.b.n); return [el('details', { open: true }, el('summary', { textContent: 'What hangs on what, the thickest first' }), ...big.ties.slice(0, 60).map(t => { const p = as(t), x = { from: t.a.n, to: t.b.n, link: t.link, count: t.count, sum: true, large: { files: t.files, tests: t.tests, all: t.a.all } }; return el('button', { className: 'pick', on: () => { unmenu(); map.tapped = null; if (p) map.strands.only(x); else map.strands.lift(null); told_parts(); card(x, [x], true); } }, `${t.a.n.name} → ${t.b.n.name}`, el('small', { textContent: ` ${t.files.toLocaleString('en')} of ${files(t.a.all)}${p ? '' : ', not drawn'}` })); }))]; }
  const L = map.strands.shown.filter(p => p.net).filter(p => p.net.files).sort((p, q) => q.net.files - p.net.files).slice(0, 10).map(line_of); if (!L.length) return [];
  return [el('details', {}, el('summary', { textContent: 'The thickest between folders' }), ...L.map(x => el('button', { className: 'pick', on: () => { unmenu(); map.tapped = null; map.strands.only(x); card(x, L, true); } }, `${x.from.name} ${plain(x.link.name)} ${x.to.name}`, el('small', { textContent: ` ${of_net(x.net)}` }))))];
}
/** why there is no picture of the large parts, for whoever looks for it. A thick line may run there all the same: it says what isn't counted */
function none_large() {
  const { got, hope } = summed(); if (got !== null || !hope) return null; const left = unread_in(world.nodes)(world.root).files;
  return el('p', { textContent: `What hangs on what: tests${world.nodes.some(n => /\.mdx$/i.test(n.file || '')) ? ', examples and .mdx pages' : ' and examples'} aside, no large part here uses another one much${left ? `, as far as the map has read: ${files(left)} ${left === 1 ? 'is' : 'are'} left` : ''}.` });
}
function lines_menu(b) {
  const N = sorts(), out = [...N.values()].reduce((s, o) => s + o.out, 0), set = f => { relines(f); const y = $('menu').scrollTop, B = menu_of; $('menu').hidden = true; menu_of = null; lines_menu(B); $('menu').scrollTop = y; }, every = [...N.keys()];
  menu(b, !N.size && el('p', { textContent: world.reader && !world.reader.filled ? 'The files are still being read. The lines come from what stands in them.' : 'Nothing in here points at anything else, as far as the map can tell.' }), N.size > 0 && el('div', { className: 'row' }, el('button', { className: 'soft', textContent: 'All', on: () => set(o => { o.none = false; o.off = o.off.filter(k => !N.has(k)); o.beyond = false; o.on = every; }) }), el('button', { className: 'soft', textContent: 'None', on: () => set(o => { o.none = true; }) }), el('small', { textContent: 'This browser remembers it.' })),
    (big || can_large()) && tick('Only the large parts', '#1f5fbf', !!big, on => { only_large(on); unmenu(); lines_menu($('looks').querySelector('button')); }, 'Each drawn empty, and between them the thickest lines: what hangs on what. ' + ($('parts').hidden && !map.top ? 'The map makes room for a row above it' : 'Nothing moves') + ', and one tap brings everything back.', ''),
    !big && none_large(),
    !big && !looks.none && !beyond && [...N].some(netted) && el('p', { textContent: `Bundled: one line from folder to folder stands for many, because one by one they would cover the map: ${[...N].filter(netted).map(([k, o]) => `${plain(k)} (${o.c.toLocaleString('en')})`).join(', ')}. The thicker a line, the more files of the one folder use the other; a dashed one isn’t counted to its end. Lines within a folder, or to a single file beside it, aren’t in it: tap a box to see its own, or press All to see every one; that can be slow.` }),
    !big && !looks.none && [...N].some(x => waits(x) && (beyond || !netted(x))) && el('p', { textContent: `Left off, because so many at once cover the map: ${[...N].filter(x => waits(x) && (beyond || !netted(x))).map(([k, o]) => `${plain(k)} (${o.c.toLocaleString('en')})`).join(', ')}. Tap a box to see its own lines, or press All to see them anyway; that can be slow.` }),
    ...thickest(),
    out > 0 && tick('Only between repositories', '#1c1c22', beyond, on => set(o => { o.beyond = on; if (on) o.none = false; }), 'What the repositories have to do with each other, from border to border.', out),
    ...[...N].sort((a, b) => b[1].c - a[1].c).map(([k, o]) => tick(plain(k), colour(o.l.colour), shown.has(k) || !looks.none && !beyond && netted([k, o]), on => set(p => { if (on) { if (p.none) p.off = [...new Set([...p.off, ...every])]; p.none = false; p.off = p.off.filter(x => x !== k); } else { p.off = [...new Set([...p.off, k])]; p.on = (p.on || []).filter(x => x !== k); stood.delete(k); } }), o.says, beyond ? o.out : o.c)));
}
function kinds_menu(b) {
  const K = [...ink_of()].sort((a, b) => b[1].c - a[1].c), fade = el('input', { type: 'range', min: 0, max: 60, value: Math.round((map.fade ?? .16) * 100), ariaLabel: 'How much of the rest still shows' }); fade.addEventListener('input', () => { map.fade = fade.value / 100; map.draw(); });
  menu(b, el('p', {}, el('small', { textContent: 'Point at a kind to see where its boxes are. Tick it, and they stand out while the rest fades.' })), el('label', { className: 'fade' }, el('small', { textContent: 'The rest: gone' }), fade, el('small', { textContent: 'still clear' })),
    ...K.slice(0, 80).map(([k, { n, c }]) => { const r = tick(plain(k), colour(n.ink), !asked && bright.has(k), on => { asked = null; lit = null; on ? bright.add(k) : bright.delete(k); light(); }, n.scope?.forms.kinds[k]?.says, c); r.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { lit = k; light(); } }); r.addEventListener('pointerleave', () => { if (lit === k) { lit = null; light(); } }); return r; }));
}
function ask_menu(b) {
  const Q = questions(world); if (asked) { answers_menu(b, asked); return; }
  menu(b, el('p', {}, el('small', { textContent: 'The boxes that answer stand out on the map and carry their answer.' })), ...Q.map(q => el('button', { className: 'pick', on: () => { asked = q; light(); const B = $('looks').lastChild.firstChild; unmenu(); answers_menu(B, q); } }, q.asks, el('small', { textContent: ` ${q.on.size}` }))));
}
function answers_menu(b, q) {
  const L = [...q.on], no = L.filter(([, a]) => !a.yes); menu(b, el('p', {}, el('b', { textContent: `${L.length} boxes` + (no.length ? `, ${no.length} without an answer` : '') }), ' ', el('button', { className: 'to', textContent: 'Another question', on: () => { asked = null; light(); const B = $('looks').lastChild.firstChild; unmenu(); ask_menu(B); } })), ...[...no, ...L.filter(([, a]) => a.yes)].slice(0, 200).map(([n, a]) => el('div', { className: 'one', style: { '--l': a.yes ? '#0b6b3a' : '#b3261e' } }, link(n), a.text && ' ' + a.text)));
}

// ---- proposing: nothing is changed in the folder; what one proposes is collected, and handed on or written by oneself
// how the inside of a box lies is chosen on the box itself; the choice is a proposal like any other, one line in the file that speaks for the box
const where_lay = from.describing;                             // the file that speaks for a box, or where its words would go (home.js)
const lying = n => el('div', { className: 'row', role: 'group', ariaLabel: 'How the inside lies' }, el('b', { textContent: 'Inside runs' }), ...[['down', '↓ down'], ['right', '→ right'], ['bag', 'as a bag']].map(([k, t]) => el('button', { className: 'to' + ((n.lay || 'bag') === k ? ' on' : ''), textContent: t, ariaPressed: String((n.lay || 'bag') === k), on: () => lie(n.path, k) })));
function lie(path, k) {
  return in_turn(async () => {
    const n = world.nodes.find(n => n.path === path); if (!n) return; const p = where_lay(n), last = prop.steps[prop.steps.length - 1];
    if (last?.lies === p) prop.undo();                                                        // trying one after the other leaves one proposal, not three
    await lay(); if ((n.lay || 'bag') !== k) { const there = prop.now().has(p); if (there) await prop.edit(p, layTo(await prop.text(p), k)); else await prop.add(p, layTo('', k)); prop.steps[prop.steps.length - 1].lies = p; }
    say(''); if (await changed() === false) return; if (map.here) box(map.here, true); map.go(n);
  });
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
  if (world.files.owner && !n.up) return [el('p', { textContent: 'Each box in here is a repository of its own. Tap one to open it in its place.' })];
  if (n.closed) return [el('p', { textContent: n.sub?.why ? from.closed_why(n.sub.why).replace(/^i/, 'I') + '.' : 'What lies in here is not opened.' }), n.sub && !n.sub.open && el('button', { textContent: 'Open this repository here', on: () => door(n, true) })].filter(Boolean);
  const inner = lent(n), alone = inner && /^github:([^@]+)/.exec(inner.sub.open.at);      // a change in it goes into a proposal of that repository, whichever map it is made on
  const F = files_of(n).filter(f => prop.now && world.files.list.some(x => x.path === f) || prop.now().has(f)), folder = n.dir !== undefined, dir = folder ? n.path : (n.file || '').split('/').slice(0, -1).join('/'), self = n === inner ? '' : n.of || (folder || n.path === n.file ? n.path : ''), pre = dir ? dir + '/' : '', b = (textContent, on, title) => el('button', { className: 'soft', textContent, title, on });
  return [el('div', { className: 'row edit', role: 'group', ariaLabel: 'Change it' }, ...F.slice(0, 5).map(f => b(F.length > 1 ? `✎ ${f.split('/').pop()}` : '✎ Edit', () => edit(f), `Edit ${f}`)), !n.concept && from.describing(n) && !prop.now().has(from.describing(n)) && b('✎ Say what this is', () => describe(n), 'Give it a name and a sentence; they lie in a file of their own'), folder && b('+ New file in here', () => ask('A new file', pre, 'What stands in it', async (p, t) => prop.add(p, t), true)),
    self && b('Rename or move …', () => ask('Its new place and name', self, null, async p => prop.move(self, p))), self && b('Delete', () => done(() => prop.remove(self), n), 'Only on this map for now; ↶ brings it back'), b('Add a remark', () => ask(null, null, 'Your remark on ' + n.name, async (_, t) => { if (!t.trim()) { say('Write a word first.', true); return false; } prop.note(self || n.file || (inner ? n.path : world.files.list[0].path), t); }, false, n))),
    inner && el('p', {}, el('small', { textContent: `${n === inner ? 'This is' : 'It lies in'} a repository of its own, ${inner.name}. What you change here goes into a proposal for that one. ` }), alone && n === inner && el('button', { className: 'to', textContent: 'Open it alone', on: () => open(github(alone[1], inner.sub.id ? { branch: inner.sub.id } : {})) }), n === inner && n.sub && ' ', n === inner && n.sub && el('button', { className: 'to', textContent: 'Close it here', title: 'Its box stays; what lies in it goes from this map until you open it again', on: () => door(n, false) })),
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
/** the file one writes in when one means this box: its text, or else the one that speaks for it */
const to_write = n => { const F = files_of(n).filter(f => prop.now().has(f)); return F.find(isMarkdown) ?? F[0]; };
/** the files one has begun to write in, in this folder: a tap goes from one to the other, and nothing is lost on the way */
function begun(path) {
  const at = world.files.at.replace(/@[0-9a-f]{40}$/, '') + ' ', L = [...new Set([...[...drafts.keys()].filter(k => k.startsWith(at)).map(k => k.slice(at.length)), path])]; if (L.length < 2) return null;
  return el('div', { className: 'row tabs', role: 'group', ariaLabel: 'Files you have begun to change' }, ...L.map(p => el('button', { className: 'to' + (p === path ? ' on' : ''), title: p, textContent: p.split('/').slice(-2).join('/'), on: () => p !== path && edit(p) })));
}
/** a file takes the whole room of the map, beside the list of folders. A text is written where one reads it (sheet.js); "As in the file" shows the same text with all its signs, and so does every file that is neither Markdown nor .toml */
async function edit(path) {
  put_by(); await trying(async () => {
    const key = world.files.at.replace(/@[0-9a-f]{40}$/, '') + ' ' + path, old = drafts.get(key), t = old ? old.t : await prop.text(path), crs = (t.match(/\r\n/g) || []).length, ends = (t.match(/\r|\n/g) || []).length - crs; if (crs && ends !== crs || t.replace(/\r\n/g, '').includes('\r')) throw new Error(`${path} mixes two kinds of line ends; changing it here would change every line`);
    const crlf = crs > 0, toml = path.endsWith('.toml'), can = (toml || isMarkdown(path)) && t.length < 200000; const file = t.replace(/\r\n/g, '\n'); let now = old ? old.text : file, get; drafts.delete(key); if (old) say('');
    const show = plain => {
      const S = plain ? null : sheet(now, { toml }), a = plain && el('textarea', { value: now, spellcheck: false, ariaLabel: path }); get = () => S ? S.text() : a.value;
      const hub = page_of_file(path); panel(el('h2', { textContent: path }), hub && el('p', {}, el('a', { className: 'out', href: hub, target: '_blank', rel: 'noopener noreferrer' }, 'See it on GitHub ', icon(DRAWN.away, 14))), begun(path), old && el('p', {}, 'What you wrote here before is still in it. ', el('button', { className: 'soft', textContent: 'Begin again from the file', on: () => { penned = null; edit(path); } })), S?.bar, S ? S.node : a, el('div', { className: 'row foot' }, el('button', { textContent: 'Apply to the map', on: () => done(async () => {
        const text = get(), whole = crlf ? text.replace(/\n/g, '\r\n') : text; if (whole === t) { say('Nothing was changed.'); return false; }
        if (await prop.text(path) !== t) { say(`${path} was changed meanwhile, so this is not proposed yet. Copy your text, then open the file again.`, true); return false; } await prop.edit(path, whole); penned = null; if (toml) try { parsed(text); } catch (x) { unread = `${path} is kept as you wrote it, but it can't be read: ${x.message}. Until then the map shows the box as the file has it.`; }
      }, spoken_by(path)).then(() => { if (unread) say(unread, true); unread = ''; }) }), el('button', { className: 'soft', textContent: 'Cancel', title: 'Leaves the file as it is; what you wrote here goes', on: () => { penned = null; map.here ? box(map.here) : close(); } }), can && el('button', { className: 'soft', textContent: plain ? 'As one reads it' : 'As in the file', title: plain ? 'Headings, lists and bold words as they look' : 'With every sign that stands in the file', on: () => { now = get(); penned = null; show(!plain); } })));
      $('panel').classList.add('big', 'desk'); $('map').parentElement.classList.remove('side'); pane = 'write'; penned = { path, key, t, now: file, get };
    };
    show(!can);
  });
}
/** the box that shows a file: after a change one stands there again and sees it on the map */
const spoken_by = path => world.nodes.find(n => n.file === path && n.path === path) || world.nodes.find(n => files_of(n).includes(path)) || map.here;
const page_of_file = path => { const n = spoken_by(path); return n && page_of({ ...n, up: n.up || n, dir: undefined, file: path, path }, world); };
function ask(one, value, two, go, end, stay, then) {
  const i = one && el('input', { value, ariaLabel: one, autocapitalize: 'off', spellcheck: false, style: { width: '100%' } }), a = two && el('textarea', { ariaLabel: two });
  panel(one && el('h3', { textContent: one }), i, two && el('h3', { textContent: two }), a, el('div', { className: 'row' }, el('button', { textContent: 'Apply to the map', on: () => done(() => go(i?.value.trim(), a && (end && a.value && !a.value.endsWith('\n') ? a.value + '\n' : a.value)), stay, then) }), el('button', { className: 'soft', textContent: 'Cancel', on: () => map.here ? box(map.here) : close() }))); $('panel').classList.add('big'); (i || a).focus();
}
function done(go, stay, then) { return in_turn(async () => { if (await go() === false) return; say(''); if (await changed() === false) return; await then?.(); const n = stay && world.nodes.find(n => n.path === stay.path); if (n) { map.select(n); box(n, true); } else proposal(); }); }      // one after the other with what comes from the folder
/** a whole folder deleted or moved is one thing that one did, though many files go along */
function many_of(k) {
  const own = mine(), whole = own.length === prop.steps.length && !prop.lost?.length && own.every(s => (s.do === 'remove' || s.do === 'move') && !world.files.list.some(f => f.path === s.path));
  return own.length && whole && k > 1 ? `${own.length === 1 ? '1 folder' : own.length + ' folders'}, ${k} files` : k === 1 ? '1 change' : `${k} changes`;
}
/** the words on the green button: how many, and which of them are saved */
function counted(k, L, R) { const files = held => new Set(L.filter((_, i) => R[i] && kept_here.holds(R[i]) === held).map(s => s.path)).size, is = files(true), not = files(false); return !is ? many_of(k) : not ? `${is} saved, ${not} not` : `${k} saved`; }
function count() {
  const k = prop.size + (prop.lost || []).length, b = prop.canBack, f = prop.canForth, L = made(), R = kept_here.can ? prop.raws(L) : [], u = kept_here.differs(R) && (L.length > 0 || !kept_here.apart); kept_here.remember(R, R.filter((_, i) => !L[i].stranger));
  const A = kept_here.apart; $('save').hidden = !u; $('changes').hidden = !k && !f && !u && !A; $('proposal').textContent = k || !A ? counted(k, L, R) : `${A.steps.length} saved, not here`; $('proposal').hidden = !k && !A; $('back').disabled = !b; $('forth').disabled = !f; $('back').title = b ? 'Undo: ' + said(b) : 'Nothing to undo'; $('forth').title = f ? 'Redo: ' + said(f) : 'Nothing to redo';
}
/** makes what this browser keeps of the map as the map is now. What came by somebody's link is shown first, and what is saved already and not on this map is never written over. sure: one has the list before one */
function save(sure) {
  const at = opened_in, last = (line, red) => { if (at !== opened_in) return; say(line, red); to_tell = making && (() => say(line, red)); }; saving++; wait_a_bit();      // it writes what is proposed and doesn't wait for the map. Its line is the last word, also when the map shows the ticks before it only later
  return in_turn(async () => { try {
    if (at !== opened_in) return; const L = made(), n = L.filter(s => s.stranger).length, k = prop.size + (prop.lost || []).length;
    if (kept_here.apart) { await proposal(); last(`Not saved yet: ${kept_here.apart.steps.length < kept_here.rec.steps.length ? 'some of ' : ''}what you saved before is not on this map. Both stand in the list.`, true); return; }
    if (n && !sure) { await proposal(); last(`Not saved yet: ${n === 1 ? 'one change' : n + ' changes'} came by a link. Look at the list, then save there.`); return; }
    let r; try { r = await kept_here.save(prop.raws(L), world.files.at); } catch (x) { if (at !== opened_in) say(`What you changed on the map before this one is not saved: ${why_not(x)}.`, true); else last(`Not saved: ${why_not(x)}. ${L.length ? 'Tap the green button with the changes: a link or a file keeps them.' : ''}`, true); return; }
    if (at !== opened_in) { if (r.apart) say('What you changed on the map before this one is not saved: something else was saved there meanwhile.', true); return; }
    if (r.apart && !r.apart.steps.length) { count(); last('Not saved yet: something that was saved here has been taken out meanwhile, in another tab. Save once more, and what this map shows is kept.', true); return; }
    if (r.apart) { count(); await proposal(); last('Not saved: something else was saved here meanwhile, in another tab. Nothing was written over; both stand in the list.', true); return; }
    for (const s of [...prop.steps, ...(prop.lost || [])]) delete s.stranger; count(); await address(map.here); if (pane === 'proposal') await proposal(); else if (pane === 'box' && map.here) box(map.here, true);
    last(k ? `${k} saved in this browser. Nobody else gets ${k === 1 ? 'it' : 'them'} until you send them the link or the file.` : 'Nothing is saved here any more.');
  } finally { saving--; wait_a_bit(); } }, true);
}
$('save').addEventListener('click', () => save());
/** what is saved and not on this map comes onto it, below what was made here */
function together_now() {
  let n = 0; return done(async () => {
    const A = kept_here.both, L = made(), more = prop.raws(L).map((r, i) => [r, L[i].stranger]).filter(([r]) => !kept_here.holds(r)); await prop.fromRaws([...A, ...more.map(([r]) => r)], true);
    const late = prop.took.slice(A.length); more.forEach(([, far], i) => { if (far && late[i]) late[i].stranger = true; }); n = prop.lost.filter(s => late.includes(s) && !s.closed).length;
  }, null, () => {
    if (n) say(`${n === 1 ? 'One change doesn’t' : n + ' changes don’t'} fit together with what you saved: both change the same file. ${n === 1 ? 'It is' : 'They are'} kept in the list.`, true); else told_lost(prop.lost);
  });
}
/** a step in words, with the name of its box where it has one */
const by_name = s => { const n = s.do !== 'move' && world.nodes.find(n => n.file === s.path); return n?.name ? said({ ...s, path: visible(`“${n.name}”`) }) : said(s); };
/** what Save does now, after these were taken back: '' where they weren't saved */
const still_saved = S => { const n = prop.raws(S).filter(r => kept_here.holds(r)).length; return !n ? '' : n === 1 ? 'It is still saved in this browser; Save takes it out there, too.' : 'They are still saved in this browser; Save takes them out there, too.'; };
function turnback(which) {
  return quickly(async () => {
    const own = prop, s = which === 'back' ? own.back() : await own.forth(); if (!s || own !== prop) return; if (s.flips) flipped.set(`${s.flips[0]} ${s.path}`, s.flips[1] === (which === 'forth')); else rough = true;      // what was tapped stays painted until the map is made anew
    const was = which === 'back' && still_saved([s]); return () => say((which === 'back' ? 'Undone: ' : 'Done again: ') + by_name(s) + (was ? '. ' + was : ''));
  });
}
for (const w of ['back', 'forth']) $(w).addEventListener('click', () => turnback(w));
// Escape lets go of the last thing one took, wherever on the page one stands; what one is writing stays
addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && !e.isComposing && world && !e.target.closest?.('input,textarea,select,[contenteditable],#doors,#found')) { e.preventDefault(); if (!$('menu').hidden) unmenu(); else if (kept) let_go(); else if (map.strands.thread || map.here) map.release(); else close(); } });
addEventListener('keydown', e => { const w = undoKey(e); if (w && prop) { e.preventDefault(); turnback(w); } });
// false: another map stands here meanwhile, or one is opening, and then nothing is touched any more: see remains(). Once more round when one was opening and didn't. The address first: the map takes a moment to be made anew (on a large repository seconds), and who reloads or leaves meanwhile must not lose the change. count() before it: this tab remembers what is its own
async function changed(quiet) { const was = opened_in; if (!quiet) { count(); await address(map.here); } return on_map(was, quiet); }
/** makes the map as the proposal is now; false when another map stands here meanwhile, or opens */
async function on_map(was = opened_in, quiet) { const over = () => opened_in !== was || going > 0 && (unfinished = true); if (over()) return false; for (let now = 0; now !== turn;) { now = turn; await relist(); if (over()) return false; } await lay(); map.marks(prop.list); count(); if (!quiet) address(map.here); if (mine().length && unsaved() && world.files.at.startsWith('github:') && !world.files.owner && !whole(world.files.at)) say('GitHub does not tell the commit now, so a reload would lose what you made here. Save keeps it in this browser.'); }
$('proposal').addEventListener('click', () => proposal());
async function proposal() {
  const now = turn, p0 = prop, all = await prop.changes(); if (now !== turn || p0 !== prop) return;
  const L = prop.list, own = mine(), gone = prop.lost || [], apart = kept_here.apart; if (!L.length && !gone.length && !apart) { close(); return; }
  const said_of = c => L.filter(s => s.note && [c.path, c.from].includes(s.to ?? s.path)).map(s => s.note), noted = L.filter(s => s.do === 'note' && !all.some(c => [c.path, c.from].includes(s.path))).map(s => ({ do: 'note', path: s.path, how: s.how })).filter((c, i, A) => A.findIndex(x => x.path === c.path) === i), C = [...all, ...noted];
  const by = new Map(C.map(c => [c, []])); for (const s of own) { const r = reaching(s), all = C.filter(r); for (const c of all) by.get(c).push(all); }      // each change → what the steps that reach it reach
  const isOwn = c => by.get(c)?.length > 0, ownC = C.filter(isOwn), key = together(C, isOwn), ticked = c => ticks.get(key(c)) ?? (!ownC.length || isOwn(c)), W = { edit: ['changed', '#c77700'], add: ['new', '#0b6b3a'], remove: ['taken away', '#b3261e'], move: ['moved', '#6b2fa0'], note: ['remark', '#1f5fbf'] };
  const top = $('panel').hidden || pane !== 'proposal' ? 0 : $('panel').scrollTop, page = typeof world.files.live === 'string' ? 'https://kindfoldmap.github.io/kindfoldmap/' : undefined, git = !!world.files.commit, some = () => prop.only(new Set(C.filter(ticked).map(c => c.path)), all);
  const hands = el('div', {}), count_of = el('p', { ariaLive: 'polite' }), ticking = el('div', { className: 'hands', hidden: !C.length }, count_of), boxes = [];
  // what goes out goes to a repository, and each takes only what lies in it: so there is one row of buttons for each
  const at_home = c => whose(world.files, c.path)?.path ?? '', homes = [...new Set(C.map(at_home))].sort(), called = k => k ? (s => s?.repo || s?.open?.name || k)(world.files.subs.find(s => s.path === k)) : world.files.owner ? 'the organisation' : world.name;
  const b = (textContent, on, title, soft) => el('button', { textContent, title, className: soft ? 'soft' : '', on });
  const handed = (link, after) => async () => { const l = await link(); try { await navigator.clipboard.writeText(l); return `The link is copied. W${seeing(C.length === 1 ? 'the change' : 'the changes you ticked in the list')}.`; } catch { const i = el('input', { value: l, readOnly: true, ariaLabel: 'the link', style: { width: '100%' } }); after.after(el('p', { textContent: 'Copy this link:' }), i); i.focus(); i.select(); return ''; } };
  const link_first = whole(world.files.at) || homes.length === 1 && !homes[0], far_folder = world.files.at.startsWith('folder:') && (!world.files.near || world.files.live !== undefined), seeing = it => far_folder ? `hoever opens the same folder with it sees ${it}` : world.files.closed ? `hoever opens it is asked for a token first, and then sees this map with ${it}` : `hoever opens it sees this map with ${it}`;         // one link for all of it, unless only the repositories inside have a commit. A folder of one's own doesn't travel with its link; a page made from one does
  const row_of = k => {
    const F = k ? world.files.subs.find(s => s.path === k).open : world.files, one = async () => (await some()).split().find(x => x.path === k).of, hub = whole(F.at)?.startsWith('github:'), r = el('div', { className: 'row' });
    r.append(...[hub && b('Suggest it on GitHub', () => trying(async () => { const w = window.open('', '_blank'); let a; try { a = await (await one()).issue(page || location.href.split('#')[0]); } catch (x) { w?.close(); throw x; } if (w) { w.opener = null; w.location = a; } else location.href = a; }), 'Opens a new issue there with before, after and the link; you read it and send it yourself', true),
      b('Download as a file', () => trying(async () => { const u = URL.createObjectURL(new Blob([await (await one()).patch()], { type: 'text/x-diff' })); el('a', { href: u, download: `${called(k).split('/').pop().replace(/[^\w.-]+/g, '-')}.patch` }).click(); setTimeout(() => URL.revokeObjectURL(u), 9000); }), 'A file for "git apply"', true),
      !link_first && hub && b('Copy a link', e => handing(e.currentTarget, handed(async () => (await one()).link(page), r)), 'It shows that repository with the changes to whoever opens it', true)].filter(Boolean)); return r;
  };
  const told_top = () => {
    const T = C.filter(ticked), n = T.length, go = homes.filter(k => T.some(c => at_home(c) === k)), many = homes.length > 1 || homes[0], it = n === 1 ? 'the change' : 'the changes', small = textContent => el('p', {}, el('small', { textContent })), row = (...L) => L.some(Boolean) && el('div', { className: 'row' }, ...L.filter(Boolean));
    count_of.textContent = n ? `${n} of ${C.length} ticked: these go along.` : 'Nothing is ticked. Tick what is to go along.'; count_of.parentNode.hidden = C.length === 1 && n === 1;
    hands.replaceChildren(...[
      row(save_here(), n > 0 && world.files.handle && own.some(s => s.do !== 'note') && b('Write mine into my folder …', () => trying(writing), 'You see first which files change'),
        n > 0 && link_first && b('Copy a link', e => handing(e.currentTarget, handed(async () => { if (!whole(world.files.at)) throw new Error('A link needs the commit, and GitHub tells it only when its limit is over. “Download as a file” works now.'); return (await some()).link(page); }, hands)), 'It shows this map with the changes to whoever opens it', !!world.files.handle || !!save_here())),
      n > 0 && link_first && small(`The link is for showing ${n === 1 ? 'it' : 'them'} to somebody: w${seeing(it)}, also after you have closed this tab. For everybody else the map stays as it is.`),
      ...(n ? [
      el('h3', { textContent: `Hand ${n === 1 ? 'it' : 'them'} to whoever looks after the repository` }), ...go.flatMap(k => [many && el('p', { className: 'to_whom' }, 'For ', el('b', { textContent: called(k) }), `: ${T.filter(c => at_home(c) === k).length}`), row_of(k)]), small('The file goes in with “git apply” and its name, typed in the folder of the repository.'),
      row(git && C.length > ownC.length && b('Commit or pull request …', () => committing(C.filter(c => ticked(c) && !isOwn(c)), C.filter(c => ticked(c) && isOwn(c))), 'What to type for a commit of just these', true))] : [])].filter(Boolean));
  };
  const tick = (list, name) => { const i = el('input', { type: 'checkbox', ariaLabel: name }), show = () => { const n = list.filter(ticked).length; i.checked = n === list.length; i.indeterminate = n > 0 && n < list.length; }; i.addEventListener('change', () => { const on = i.checked; for (const c of list) ticks.set(key(c), on); for (const f of boxes) f(); told_top(); }); boxes.push(show); show(); return i; };
  const undoing = c => { const G = by.get(c), also = (G.length === 1 ? G[0].length : new Set(G.flat()).size) - 1; return el('button', { className: 'soft', textContent: '↶', title: also ? `Undo this one, and ${also} more that came with it` : 'Undo this one', ariaLabel: `Undo the change to ${c.path}`, on: () => in_turn(async () => { const out = []; for (let i = prop.steps.length - 1; i >= 0; i--) { const s = prop.steps[i]; if (!s.here && reaches(s, c)) { await prop.without(i); out.push(s); } } prop.undone = out; const was = still_saved(out); if (await changed() === false) return; await proposal(); if (was) say(`Undone: ${out.length === 1 ? by_name(out[0]) : out.length + ' changes'}. ${was}`); }) }); };
  const inside = c => { const n = world.nodes.find(n => n.file === c.path || n.path === (c.from || c.path)); return [
    ...said_of(c).map(t => el('p', { textContent: visible(String(t)) })), c.no && el('p', {}, el('small', { textContent: `It can't be shown as text: ${c.no}` })), c.do === 'move' && el('p', { textContent: `It was ${c.from}` }), ...(c.do === 'note' ? [] : look(c)).flatMap(sides),
    el('div', { className: 'row' }, isOwn(c) && c.after !== undefined && !c.no && el('button', { className: 'soft', textContent: '✎ Edit again', on: () => edit(c.path) }), n && el('button', { className: 'soft', textContent: 'Find it on the map', on: () => { map.go(n); map.select(n); } }))].filter(Boolean); };
  const row = c => {
    const body = el('div', { hidden: !opened_rows.has(c.path) }), fill = () => body.replaceChildren(...inside(c)), name = el('button', { className: 'name', ariaExpanded: String(!body.hidden), on: () => { body.hidden = !body.hidden; name.ariaExpanded = String(!body.hidden); if (body.hidden) opened_rows.delete(c.path); else { opened_rows.add(c.path); fill(); } } }, el('span', { textContent: c.path.split('/').pop() }), el('small', { textContent: W[c.how || c.do][0] + (c.no || c.how ? ', no text' : '') + (isOwn(c) ? ', here on the map' : '') })); if (!body.hidden) fill();
    return el('div', { className: 'one change', style: { '--l': W[c.how || c.do][1] } }, el('div', { className: 'line' }, tick([c], `take ${c.path} along`), name, isOwn(c) && undoing(c)), body);
  };
  const part = (title, list) => list.length > 0 && el('section', {}, el('label', { className: 'line all' }, tick(list, title), el('b', { textContent: title })), ...folders(list).flatMap(([d, F]) => [list.length > 1 && (d || F.length > 1) && el('label', { className: 'line dir' }, tick(F, `everything in ${d || world.name}`), `${d || world.name}/ `, el('small', { textContent: String(F.length) })), ...F.map(row)]));
  $('panel').classList.toggle('big', C.length > 3); if (C.length === 1 && !opened_rows.size) opened_rows.add(C[0].path);
  told_top(); const far = from.needed(world.files, gone.filter(s => s.closed).flatMap(s => [s.path, s.to || s.path])), codes = [...prop.held || []].filter(x => world.files.list.some(f => f.path === x)).map(visible), libs = [...prop.held || []].map(x => visible(String(x))).filter(x => !codes.includes(x)), still = world.nodes.filter(n => from.actions(n).length > 0 && from.waits(n, prop.before));
  panel(el('h2', { textContent: C.length ? many_of(C.length) + (gone.length ? `, and ${gone.length} not on the map now` : '') : gone.length ? `${many_of(gone.length)}, not on the map now` : 'Saved, and not on this map' }), ...kept_words(), C.length > 0 ? hands : save_here(), kept_where(), ticking,
    far.length > 0 && el('div', { className: 'one', style: { '--l': '#1f5fbf' } }, el('b', { textContent: 'waiting ' }), `${gone.length === 1 ? 'One change lies' : gone.filter(s => s.closed).length + ' changes lie'} in ${far.length === 1 ? 'a repository that is' : far.length + ' repositories that are'} not open here. `, !world.files.near && far.length > 1 && 'Each one costs a question to GitHub, which answers about 60 in an hour. ', el('button', { textContent: far.length === 1 ? `Open ${far[0].path.split('/').pop()}` : 'Open them', on: () => trying(async () => { say('opening …'); const f = await from.openFor(world.files, gone.filter(s => s.closed).flatMap(s => [s.path, s.to || s.path])); left(f); if (await other(f)) { say(''); if (prop.lost.length) told_lost(prop.lost); address(map.here); proposal(); } }) })),
    (prop.held?.size > 0 || still.length > 0) && el('div', { className: 'one', style: { '--l': '#1f5fbf' } }, el('b', { textContent: 'not loaded ' }), still.length > 0 && `What a tap does is changed for ${still.length === 1 ? `“${visible(still[0].name)}”` : `${still.length} boxes`}. `, [[libs, 'a library', 'libraries'], [codes, 'a program that draws', 'programs that draw']].filter(([L]) => L.length).map(([L, a, b]) => `${L.length === 1 ? a : b}: ${L.join(', ')}. `).join('').replace(/^./, c => c.toUpperCase()) + (prop.held?.size > 0 ? 'What draws is a program, and it gets the words of your boxes. ' : '') + 'This came with the address of this page, through a link or, after a reload, as your own. ', el('button', { textContent: 'Load it', on: () => done(() => { prop.loaded = new Set([...prop.loaded || [], ...prop.held || []]); prop.free = true; }) })),
    world.files.closed && el('p', { textContent: 'A link holds the changed lines, so whoever gets it can read those, also without a token.' }),
    ...gone.map((p, i) => el('div', { className: 'one', style: { '--l': '#8a8f9c' } }, el('b', { textContent: p.closed ? 'waiting ' : 'no longer fits ' }), p.path, p.why && !p.closed && el('p', { textContent: visible(p.why) }), el('pre', { textContent: Array.isArray(p.raw?.lines) ? visible(p.raw.lines.map(x => typeof x?.[2] === 'string' ? x[2] : '').join('')) : p.after !== undefined ? seen(p) : p.to ? '→ ' + p.to : visible(p.note || '') }), el('button', { className: 'soft', textContent: 'Take it out', on: () => done(() => { prop.lost.splice(i, 1); }) }))),
    ...(homes.length > 1 || homes[0] ? homes.map(k => part(`On the map, for ${called(k)}: ${ownC.filter(c => at_home(c) === k).length}`, ownC.filter(c => at_home(c) === k))) : [part(`Changed here on the map: ${ownC.length}`, ownC)]), part(`In your folder already, not committed: ${C.length - ownC.length}`, C.filter(c => !isOwn(c))),
    C.length > ownC.length && el('p', {}, el('small', { textContent: 'What lies in your folder already was changed there, by you or a program. This page doesn’t take it back; ↶ and ↷ are for what you make here.' })));
  pane = 'proposal'; $('panel').scrollTop = top;
}
/** the top of the list: where the changes are, the way to save them, and what is saved and not on this map */
function kept_words() {
  const L = made(), A = kept_here.apart, n = L.filter(s => s.stranger).length, u = unsaved(), lines = s => Array.isArray(s.lines) ? s.lines.map(x => x?.[2] ?? '').join('') : s.after ?? (s.to ? '→ ' + s.to : s.note || ''), k = prop.size + (prop.lost || []).length;
  const all = n > 0 && n === L.length, W = where_now(world.files, fits, kept_here.can && !A); return [all && el('p', { textContent: `${n === 1 ? 'This change' : 'These changes'} came by a link. ${W.kept ? `${n === 1 ? 'It lies' : 'They lie'} in the address of this page: a reload keeps ${n === 1 ? 'it' : 'them'}.` : ''}${A ? '' : ` Save keeps ${n === 1 ? 'it' : 'them'} in this browser.`}` }),
    L.length > 0 && !all && el('p', { textContent: u ? W.says : `${k} saved in this browser. Nobody else gets ${k === 1 ? 'it' : 'them'} until you send them the link or the file.` }),
    A && el('div', { className: 'one', style: { '--l': '#1f5fbf' } }, el('b', { textContent: 'what you saved, not on this map ' }), `${A.steps.length === 1 ? 'One change' : A.steps.length + ' changes'}. `, el('div', {}, el('button', { textContent: `Put ${A.steps.length === 1 ? 'it' : 'them'} on this map too`, on: () => together_now() })), ...A.steps.map(s => el('div', {}, visible(String(s.path)), el('pre', { textContent: visible(String(lines(s))) })))),
    !A && n > 0 && !all && el('p', { textContent: `${n === 1 ? 'One of them came' : n + ' of them came'} by a link. Save keeps ${n === 1 ? 'it' : 'them'} with yours.` })].filter(Boolean);
}
const save_here = () => !kept_here.apart && kept_here.can && unsaved() && el('button', { textContent: 'Save in this browser', on: () => save(true) });
/** how far saving reaches, below the ways to hand it on */
const kept_where = () => {
  const f = world.files, name = f.at.slice(7).replace(/@.*$|\/tree\/.*$/, '');      // each map keeps its own: a repository that lies on another map, too, isn't asked for there
  return kept_here.can && made().length > 0 && !unsaved() && el('p', {}, el('small', { textContent: `It is kept in this browser for ${f.at.startsWith('folder:') ? 'this address of the page' : f.owner ? `this map of all repositories of ${name}; the map of one of them alone doesn’t show it` : `the map of ${name}, whichever version of it you open; a map that has ${name} inside doesn’t show it`}. Another device doesn’t have it. It goes with a private window, when you clear the browser’s data, and in Safari after seven days of use without a tap here. ↶ and then Save takes it out again.` }));
};
/** what somebody types for a commit, or for a pull request, of what lies in the folder already. list: the ticked changes that lie there; own: the ticked ones that are only on the map. As long as one of one's own is there, only those are ticked from the start, so the list is often empty */
function committing(list, own) {
  const { lines, odd } = commands(list), text = lines.join('\n'), n = own.filter(c => c.do !== 'note').length, r = own.length - n;
  panel(el('h2', { textContent: 'Commit or pull request' }), el('p', { textContent: `This page changes nothing in your git.${lines.length ? ' Type this in a terminal, in the top folder of the repository:' : ''}` }), lines.length ? el('pre', { textContent: text }) : el('p', { textContent: odd.length ? 'None of the files you ticked in your folder can be typed safely.' : 'There is nothing to type yet: of what lies in your folder, nothing is ticked. Go back and tick under “In your folder already” what is to go into the commit.' }),
    el('div', { className: 'row' }, lines.length > 0 && el('button', { textContent: 'Copy it', on: ({ currentTarget: b }) => trying(async () => { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy it', 4000); }) }), el('button', { className: 'soft', textContent: '← back', on: () => proposal() })),
    lines.length > 0 && el('p', { textContent: 'The first line empties what you had staged, so that only the ticked files go in. Your files stay as they are; a choice of single lines you staged is lost.' }),
    lines.length > 0 && el('p', { textContent: 'For a pull request: before it "git switch -c a-short-name", after it "git push -u origin HEAD". GitHub then answers with the address where you open the pull request.' }),
    n > 0 && el('p', { textContent: `${n} ${n === 1 ? 'change is' : 'changes are'} only on this map so far, so git doesn’t know ${n === 1 ? 'it' : 'them'} yet. Put ${n === 1 ? 'it' : 'them'} into your folder first, with ${world.files.handle ? '“Write mine into my folder …”' : '“Download as a file” and “git apply”'}.` }),
    r > 0 && el('p', { textContent: `${r} ${r === 1 ? 'remark is' : 'remarks are'} only on this map: a commit holds files, so hand ${r === 1 ? 'it' : 'them'} on with the link or the file.` }), odd.length > 0 && el('p', { textContent: 'Left out, because their names hold signs that a terminal could take for a command: ' + odd.slice(0, 20).map(visible).join(', ') + (odd.length > 20 ? ` … ${odd.length} in all` : '') }));
  pane = 'commit'; $('panel').classList.add('big');
}
// one place in a text: how it was, and how it would be
function sides(x) {
  const t = (L, sort) => { const s = Array.isArray(L) ? L.join('\n') : String(L ?? ''); return s && el('pre', { className: sort }, el('small', { textContent: sort === 'was' ? 'before' : 'after' }), '\n' + visible(s)); };
  return [x.line && el('small', { textContent: `line ${x.line}` }), t(x.before, 'was'), t(x.after, 'new')].filter(Boolean);
}
// the one place where the map changes files: in a folder opened with "A folder of mine", after a second press on a button below the names of these files
async function writing() {
  const files = world.files, now = turn, far = mine().map(s => whose(files, s.path)).find(s => s && !String(s.open.at).startsWith('folder:')); if (far) { say(`“${far.path}” came from GitHub and does not lie in your folder, so it can't be written there. Hand that part on by itself.`, true); return; } const W = { new: ['new ', '#0b6b3a'], change: ['change ', '#c77700'], remove: ['take away ', '#b3261e'] }, P = await plan(prop); if (now !== turn) return;
  if (!P.length) { say('There is nothing in it to write.'); return; }
  const go = () => { const q = prop; return trying(async () => {
    say('writing …'); const { done: ok, left } = await write(files.handle, q, files.ignores), rest = new Set(left.map(x => x[0])); if (now !== turn) return;
    prop.steps = prop.steps.filter(s => s.here || s.do === 'note' || rest.has(s.path) || rest.has(s.to)); prop.files = null; pane = 'proposal'; if (!prop.list.length) close();
    await in_turn(async () => again(await from.fromPicker(files.handle), now)); if (now !== turn) return;
    if (left.length) throw new Error(`${ok.length} files are written, ${left.length} are not: ` + left.slice(0, 5).map(([f, y]) => `"${f}" ${y}`).join('; '));
    say(`Written into your folder: ${ok.length} ${ok.length === 1 ? 'file' : 'files'}. Nothing is committed.`);
  }); };
  panel(el('h2', { textContent: `Write into "${files.handle.name}"` }), el('p', { textContent: `${P.length === 1 ? 'This file changes' : `These ${P.length} files change`} on your computer. Your browser asks you once more. Nothing is committed.` }),
    ...P.map(c => el('div', { className: 'one', style: { '--l': W[c.do][1] } }, el('b', { textContent: W[c.do][0] }), c.path)),
    el('div', { className: 'row' }, el('button', { textContent: P.length === 1 ? 'Write this file' : `Write these ${P.length} files`, on: go }), el('button', { className: 'soft', textContent: '← back', on: () => proposal() })));
}
async function handing(b, go) { try { say(await go()); } catch (x) { say(x.message, true); } }

// what no address can hold is gone with a reload: the browser asks first
addEventListener('beforeunload', e => { if (world && (hurry > 0 || saving > 0 || mine().length && unsaved() && !where_now(world.files, fits).kept)) e.preventDefault(); });

start();
