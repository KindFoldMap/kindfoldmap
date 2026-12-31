// What was opened lately: a list in this browser alone. It holds names and places, never a file's text and never a token.
//   entry = {key: 'github:owner/repo', 'github:owner' for a whole organisation, or 'folder:name', name, box?: where one was, closed?: a private repository, when}
const PLACE = 'kindfold lately', MOST = 12;
const real = e => e && typeof e.key === 'string' && /^(github:[\w-]+(?:\/[\w.-]+)?|folder:.+)$/s.test(e.key) && e.key.length < 400 && typeof e.name === 'string';

import { moved as anew } from './uses.js';
export function lately(store = safe()) { try { const L = JSON.parse(store.getItem(PLACE) || '[]'); return Array.isArray(L) ? L.filter(real).slice(0, MOST) : []; } catch { return []; } }
const keep = (L, store) => { try { store.setItem(PLACE, JSON.stringify(L)); } catch { } return L; };             // a browser that keeps nothing still opens everything
export function opened(e, store = safe()) { return keep([{ ...e, when: Date.now() }, ...lately(store).filter(x => x.key !== e.key)].slice(0, MOST), store); }
export function moved(key, box, store = safe()) { const L = lately(store), e = L.find(x => x.key === key); if (e) { if (box) e.box = box; else delete e.box; keep(L, store); } }
export function forget(key, store = safe()) { shut(key); return keep(key ? lately(store).filter(x => x.key !== key) : [], store); }
// What one wants at hand: pinned by the user, renamed, or taken off. Until something is changed there, three maps to begin with.
//   pin = {key: as above, name}
const PINS = 'kindfold pins', FIRST = [['KindFoldMap/kindfoldmap', 'KindFoldMap'], ['KindFoldMap/kindfold-example', 'An evening out'], ['KindFoldMap/kindfold-library', 'Standard library']].map(([r, name]) => ({ key: 'github:' + r, name }));
export function pins(store = safe()) { try { const L = JSON.parse(store.getItem(PINS)); return Array.isArray(L) ? L.filter(real).slice(0, 40).map(p => p.key.startsWith('github:') ? { ...p, key: 'github:' + anew(p.key.slice(7)) } : p) : FIRST; } catch { return FIRST; } }
const keepPins = (L, store) => { try { store.setItem(PINS, JSON.stringify(L)); } catch { } return L; };
export function pin(key, name, store = safe()) { const L = pins(store), i = L.findIndex(x => x.key === key), e = { key, name: String(name).slice(0, 80) }; return keepPins(i < 0 ? [...L, e] : L.map((x, j) => j === i ? e : x), store); }       // a second time: only the name is new
export function unpin(key, store = safe()) { return keepPins(pins(store).filter(x => x.key !== key), store); }
function safe() { try { return localStorage; } catch { return { getItem: () => null, setItem() { } }; } }

// A folder of one's own comes back only where the browser hands out a handle to it (Chrome and Edge on a computer), and the browser asks again before it may be read.
const db = () => new Promise((yes, no) => { const r = indexedDB.open('kindfold', 1); r.onupgradeneeded = () => r.result.createObjectStore('folders'); r.onsuccess = () => yes(r.result); r.onerror = r.onblocked = () => no(r.error); });
const ask = async (mode, go) => { const d = await db(); try { return await new Promise((yes, no) => { const r = go(d.transaction('folders', mode).objectStore('folders')); r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); }); } finally { d.close(); } };
export const keepFolder = (key, handle) => ask('readwrite', s => s.put(handle, key)).then(() => true, () => false);
export const folder = key => ask('readonly', s => s.get(key)).catch(() => null);
const shut = key => { if (typeof indexedDB !== 'undefined') ask('readwrite', s => key ? s.delete(key) : s.clear()).catch(() => { }); };
