// What one saved on a map: in this browser alone, until one takes it back and saves again. Nothing is sent anywhere.
// It keeps the steps and not the files, so that each can be taken back later, and so that a newer state of the repository still gets what fits on it.
//   a record = {id: a new one with each Save, at: the state it was made on, steps: as a link holds them, see raws() in propose.js, when}
import { mark } from './propose.js';

const PLACE = 'kindfold saved', TAB = 'kindfold tab', SLOW = 5000;
const whole = L => mark(JSON.stringify(L)), one = r => mark(JSON.stringify(r));

/** under which name a map's changes are saved, or null where nothing is: opened with a token, a folder chosen in the browser, the page of `kindfold open`. page: the address of this page, which keeps two folders of the same name apart */
export function place(files, page) {
  if (files.closed || files.live !== undefined || files.handle) return null;
  if (files.at.startsWith('github:')) return files.at.replace(/@[0-9a-f]{40}$|\/tree\/.*$/, '').toLowerCase();
  return files.near ? `${files.at} ${page}` : null;
}

/** Three facts, and each is asked anew: what the map shows (raws, from the page each time), what the store holds (rec), and who made a step (the tab's own).
    The tab remembers only what nothing else can know, for each map by itself: which steps were made here (own), and which saved ones this map has had (had), so that one that is gone now was taken back on purpose.
    What it remembers of the saved ones counts only while the store holds the very record it was about, and the map is as the tab was left */
export class Kept {
  #seen = new Set();
  /** fit: how steps look on the files of this map, each as a raw, or null where nothing is left to do; on a newer repository that isn't how they were saved */
  constructor(key, { store = browser, tab = session(), fit = async L => L } = {}) { this.key = key; this.store = store; this.tab = tab; this.fit = fit; this.#take(null); }
  get can() { return this.key !== null; }
  #take(rec, as = rec?.steps ?? []) { this.rec = rec?.id ? rec : null; this.as = this.rec ? as.map(r => r && one(r)) : []; this.had = new Set(); }
  /** the map as it is now: a saved step that is on it has been on it */
  #see(raws) { this.#seen = new Set(raws.map(one)); this.as.forEach((k, i) => { if (k === null || this.#seen.has(k)) this.had.add(i); }); }
  /** what lies in the store now. Until begin() or came() has said what the map shows, nothing is compared and nothing remembered: the page counts while it opens, too, and the tab's memory must outlast that. A store that is switched off holds nothing; why not is told by the first Save */
  async find() { this.read = false; if (this.can) this.#take(await this.store.read(this.key).catch(() => null)); return this.rec; }
  /** how what is saved looks on the files of this map, before it is held against what the map shows */
  async here(raws) { const now = new Set(raws.map(one)); if (this.rec && !this.as.every(k => now.has(k))) this.#take(this.rec, await this.fit(this.rec.steps).catch(() => this.rec.steps)); }
  /** the map shows what is saved, and nothing else. as: each saved step as it is on this map */
  begin(raws, as = raws) { this.read = true; this.still = null; this.#take(this.rec, as); this.as.forEach((_, i) => this.had.add(i)); this.#see(raws); }
  /** the map shows what an address holds. What this tab took back before a reload stays taken back; any other saved step that isn't on the map is apart. refused: the address could not be taken, so the tab's memory stays as it is until something is changed here */
  came(raws, refused) { this.read = true; this.still = refused ? whole(raws) : null; const t = this.#tab(raws); this.had = new Set(t?.had); this.#see(raws); }
  #tab(raws) { const t = this.#own(); return t && this.rec && t.on === this.rec.id && t.now === whole(raws) && Array.isArray(t.had) ? t : null; }
  #own() { try { const t = JSON.parse(this.tab.getItem(`${TAB} ${this.key}`)); return t?.key === this.key && Array.isArray(t.own) ? t : null; } catch { return null; } }
  /** was the map left like this by this tab, with every saved step that is missing taken back on purpose? */
  knows(raws) { const t = this.#tab(raws), now = new Set(raws.map(one)), had = new Set(t?.had); return !!t && this.as.every((k, i) => now.has(k) || had.has(i)); }
  /** the saved steps that are not on this map, and were not taken back on it: null where there is none. No Save goes over them */
  get apart() { if (!this.read) return null; const L = (this.rec?.steps ?? []).filter((_, i) => !this.had.has(i)); return L.length ? { ...this.rec, steps: L } : null; }
  /** the saved steps without those that were taken back here: with the others of the map they make up both */
  get both() { return (this.rec?.steps ?? []).filter((_, i) => !this.had.has(i) || this.as[i] === null || this.#seen.has(this.as[i])); }
  /** did this step come from here, as far as this browser knows? Else it came by somebody's link */
  mine(raw) { return !!this.#own()?.own.includes(one(raw)) || this.holds(raw); }
  /** is this very step of the map a saved one? */
  holds(raw) { const k = one(raw); return this.as.includes(k) || !!this.rec?.steps.some(s => one(s) === k); }
  /** is the map another one than what is saved? */
  differs(raws) { if (!this.can || !this.read) return false; this.#see(raws); return JSON.stringify(raws.map(one).sort()) !== JSON.stringify(this.as.filter(k => k !== null).sort()); }
  /** for a reload of this tab. own: the steps that didn't come by a link */
  remember(raws, own) { if (!this.can || !this.read || this.still === whole(raws)) return; this.still = null; this.#see(raws); try { this.tab.setItem(`${TAB} ${this.key}`, JSON.stringify({ key: this.key, on: this.rec?.id ?? null, had: [...this.had], now: whole(raws), own: own.map(one) })); } catch { } }
  /** makes what is saved as the map is. → {saved: how many steps}, or {apart}: the store was changed meanwhile, and nothing is written. Its steps are those that are not on this map; none: what is on this map was taken out there. An error says why not */
  async save(raws, at) {
    const rec = raws.length ? { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, at, steps: raws, when: Date.now() } : null, now = raws.map(one); this.#see(raws);
    if (this.apart) return { apart: this.apart };
    for (let i = 0; ; i++) {
      const was = await this.store.swap(this.key, this.rec?.id ?? null, rec); if (!was) break;
      const before = this.as, old = (this.rec?.steps ?? []).map(one), as = await this.fit(was.steps).catch(() => was.steps), there = new Set([...was.steps, ...as].map(r => r && one(r))), gone = before.some((k, i) => now.includes(k) && !there.has(k) && !there.has(old[i]));
      this.#take(was, as); this.#see(raws); if (this.apart || gone || i > 2) return { apart: this.apart || { ...was, steps: [] } };      // else all that lies there is on this map, too, and nothing is lost
    }
    const back = await this.store.read(this.key);                                            // "saved" is said of what was read back, and of nothing else
    if (whole(back?.steps ?? []) !== whole(raws)) throw new Error('the browser did not give it back');
    this.#take(back); this.#see(raws); return { saved: raws.length };
  }
}

/** why it isn't saved, in words */
export const why_not = x => x?.name === 'QuotaExceededError' ? 'the store of this browser is full' : x?.slow ? 'the store of this browser does not answer' : /give it back/.test(x?.message) ? x.message : 'this browser keeps nothing for this page, perhaps because of a private window or a setting';

// ---- the browser's store
function session() { try { return sessionStorage; } catch { return { getItem: () => null, setItem() { } }; } }
const open = () => new Promise((yes, no) => { const r = indexedDB.open(PLACE, 1); r.onupgradeneeded = () => r.result.createObjectStore('changes'); r.onsuccess = () => yes(r.result); r.onerror = r.onblocked = () => no(r.error || new Error('blocked')); });
const soon = p => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(Object.assign(new Error('slow'), { slow: true })), SLOW); })]).finally(() => clearTimeout(t)); };
/** one transaction, from the first look to the end of the writing: go gets the store and a place for its answer */
const within = (mode, go) => soon((async () => {
  const d = await open(); try { return await new Promise((yes, no) => { const out = {}, t = d.transaction('changes', mode); t.oncomplete = () => yes(out.is); t.onerror = t.onabort = () => no(t.error || new Error('not written')); go(t.objectStore('changes'), out); }); } finally { d.close(); }
})());
const real = r => r && typeof r.id === 'string' && Array.isArray(r.steps) ? r : null;
export const browser = {
  read: async key => real(await within('readonly', (s, out) => { s.get(key).onsuccess = e => { out.is = e.target.result; }; })),
  /** puts rec (null: nothing) in the place of the record that on names. → what lies there instead, when it is another one: then nothing is written */
  swap: async (key, on, rec) => within('readwrite', (s, out) => { s.get(key).onsuccess = e => { const was = real(e.target.result); if ((was?.id ?? null) !== on) out.is = was || { id: null, steps: [] }; else if (rec) s.put(rec, key); else s.delete(key); }; }),
};
