// The folder that "kindfold open" shows: the committed state as the map, what lies differently in the folder beside it, and word when something changes.
// The repositories checked out inside it come along, each with its own files, its own commit and its own changes (subs.js).
//   Files, and: live: word, commit, rev, changed: [{path, how: 'edit' | 'add' | 'remove' | 'move', to?, size?}], now(path) → Promise<string>, watch(fn) → stop()
import { exact, tidy, shutAt } from './files.js';
import { openNear } from './subs.js';

const HOW = { changed: 'edit', new: 'add', gone: 'remove' };

/** word: from the address, behind #live=. now() fails with x.old = true if the folder has changed since; then watch() brings fresh files at once */
export async function fromLive(word, { say = () => { } } = {}) {
  const ask = async (what, q = {}, signal) => {
    const r = await fetch(`live/${what}?${new URLSearchParams(q)}`, { headers: { 'X-KindFold': word }, cache: 'no-store', credentials: 'omit', signal }).catch(x => { throw signal?.aborted ? x : Object.assign(new Error('kindfold open has ended, or can’t be reached'), { away: true }); });
    if (!r.ok) throw Object.assign(new Error(r.status === 403 ? 'this address belongs to an earlier kindfold open; take the new one' : (await r.text()).slice(0, 600)), { old: r.status === 409, status: r.status });
    return r;
  };
  const kept = new Map();                                   // the texts by what git calls them: after a commit only the new ones are asked for
  const every = w => [w, ...(w.subs || []).flatMap(s => s.world ? every(s.world) : [])], state = w => w.commit && [w.commit, ...(w.subs || []).map(s => s.path + ':' + (s.why || state(s.world) || s.world.rev))].join('+');
  /** what is not committed in a repository inside, with its lines: nothing is proposed on it from here, so they are read once and only shown */
  const lines = async f => {
    await Promise.all(f.changed.slice(0, 200).map(async c => { try { if (c.how !== 'add') c.before = await f.text(c.path); if (c.how !== 'remove') c.after = await f.now(c.to || c.path); } catch (x) { c.no = x.message; } })); return f;
  };
  const files = async () => {
    const w = await (await ask('world')).json(), used = new Set(every(w).flatMap(x => x.list.map(f => f.id))); for (const k of kept.keys()) if (!used.has(k)) kept.delete(k);
    return openNear(one(w, ''));
  };
  /** one repository. way: where it lies inside the opened one, '' for that one itself */
  const one = (w, way) => {
    const left = new Set(w.left), open = p => { const s = shutAt(p); if (s) left.add(s); return !s; };
    const list = tidy(w.list.filter(f => open(f.path))), wrong = w.wrong.filter(x => open(x[0])), changed = [];
    for (const c of w.changed) {
      const here = open(c.path);
      if (c.how !== 'moved') { if (here) changed.push({ path: c.path, how: HOW[c.how], size: c.size }); }
      else if (here && open(c.from)) changed.push({ path: c.from, how: 'move', to: c.path, size: c.size });
      else if (here) changed.push({ path: c.path, how: 'add', size: c.size });
      else if (open(c.from)) changed.push({ path: c.from, how: 'remove' });
    }
    const ids = new Map(list.map(f => [f.path, f.id])), at = way && { in: way }, subs = (w.subs || []).filter(s => open(s.path));
    if (w.cut) wrong.push(['', `only the first ${list.length} files are shown`]);
    const bytes = async q => (await ask('text', { ...q, ...at })).arrayBuffer(), text = async q => exact(await bytes(q));
    return {
      name: w.name, at: w.at, origin: w.origin, start: w.start, list, left: [...left], wrong, cut: w.cut, live: word, commit: state(w), stands: w.commit, tags: async () => (await ask('tags', at || {})).json(), rev: w.rev, changed: tidy(changed), bytes: path => bytes({ path, side: 'committed', commit: w.commit }),
      text(path) { const id = ids.get(path), get = () => text({ path, side: 'committed', commit: w.commit }); if (!id) return get(); if (!kept.has(id)) { const t = get(); kept.set(id, t); t.catch(() => kept.delete(id)); } return kept.get(id); }, now: path => text({ path, side: 'now', rev: w.rev }),
      near: true, subs: subs.map(s => ({ path: s.path, id: s.id, ...(s.why ? { why: s.why } : { many: s.world.list.length, size: s.world.list.reduce((n, f) => n + f.size, 0) }) })),
      async sub(path) { const s = subs.find(s => s.path === path && s.world); if (!s) throw new Error('is not there'); return lines(one(s.world, (way ? way + '/' : '') + path)); },
      async library(place) { return (await ask('library', { at: place, ...at })).json(); },                                       // one that lies outside this folder, fetched by the program
      ...(!way && { watch(fn) {
        const end = new AbortController(); let rev = w.rev, lost = 0;
        (async () => {
          while (!end.signal.aborted) {
            try {
              const r = (await (await ask('changes', { rev }, end.signal)).json()).rev; if (lost) { lost = 0; say(''); }
              if (r === rev) continue;
              const f = await files(); if (end.signal.aborted) return; rev = f.rev; await fn(f);
            } catch (x) {
              if (end.signal.aborted) return; if (!lost++) say(x.message, true); if (x.status === 403) return;
              await new Promise(f => setTimeout(f, Math.min(1000 * lost, 10000)));
            }
          }
        })();
        return () => end.abort();
      } })
    };
  };
  say('looking at the folder …'); return files();
}
