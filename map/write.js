// A proposal, written into the opened folder: only after the person pressed a button that names the files, only with the right the browser asks them for, and never into .git or an ignored file.
// Nothing is committed: what was written is then a change in the folder like any other. Every file is looked at before the first one is written.
import { exact, shutAt } from './files.js';
import { Proposal } from './propose.js';

/** what would be written: [{do: 'new' | 'change' | 'remove', path, before?, after?}]. Steps with here: true lie in the folder already */
export async function plan(p) {
  const was = new Proposal(p.world); for (const { here, ...s } of p.list) if (here) was.put(s);
  const A = was.now(), B = p.now(), out = [], text = (P, q) => P.text(q).catch(x => { throw new Error(`"${q}" can't be written from here: ${x.message}`); });
  for (const [path, f] of B) { const o = A.get(path); if (o && o.from === f.from && o.text === f.text) continue; const after = await text(p, path); if (!o) out.push({ do: 'new', path, after }); else { const before = await text(was, path); if (before !== after) out.push({ do: 'change', path, before, after }); } }
  for (const path of A.keys()) if (!B.has(path)) out.push({ do: 'remove', path, before: await text(was, path) });
  return out.sort((a, b) => a.path < b.path ? -1 : 1);
}

const NONE = ['NotFoundError', 'TypeMismatchError'];
const dirOf = async (top, L, create) => { let d = top; for (const x of L) d = await d.getDirectoryHandle(x, { create }); return d; };
/** the file as it lies there now, or null; a folder of that name counts as something that is there */
async function there(top, path) {
  const L = path.split('/'), n = L.pop(); let d; try { d = await dirOf(top, L); } catch (x) { if (x.name === 'NotFoundError') return null; throw new Error(NONE.includes(x.name) ? 'a file lies where a folder should be' : 'can’t be reached'); }
  try { const h = await d.getFileHandle(n); return { d, n, h, f: await h.getFile() }; } catch (x) { if (x.name === 'NotFoundError') return null; throw new Error(x.name === 'TypeMismatchError' ? 'is a folder' : 'can’t be opened'); }
}
/** top: a FileSystemDirectoryHandle. To be called at once in the click: the browser asks the person only then. Gives {done: [path], left: [[path, why]]}; an error with x.wrong = [[path, why]] means that nothing was written */
export async function write(top, p, ignores = async () => false) {
  if (await top.requestPermission?.({ mode: 'readwrite' }) === 'denied' || top.queryPermission && await top.queryPermission({ mode: 'readwrite' }) !== 'granted') throw new Error('The browser was not allowed to write into this folder. Nothing was written');
  const todo = await plan(p), wrong = [], shut = [...p.world.files.left || [], ...(p.world.files.wrong || []).map(x => x[0]).filter(Boolean)];
  const look = async c => {                                 // the same bytes as the proposal was made on? only the line ends may be those of this computer
    if (shutAt(c.path) || c.path.split('/').some(x => /^\.git$/i.test(x)) || shut.some(s => c.path === s || c.path.startsWith(s + '/'))) throw new Error('lies in a part of the folder that is not opened here');
    if (c.do === 'new' && await ignores(c.path)) throw new Error('is a file that git ignores');
    const x = await there(top, c.path); if (c.do === 'new') { if (x) throw new Error('is there already'); return { after: c.after }; } if (!x) throw new Error('is no longer there');
    const now = exact(await x.f.arrayBuffer()); if (now === c.before) return { ...x, after: c.after };
    if (c.do === 'change' && !c.before.includes('\r') && now.replace(/\r\n/g, '\n') === c.before && !/(^|[^\r])\n/.test(now)) return { ...x, after: c.after.replace(/\r?\n/g, '\r\n') };
    throw new Error('is not the same any more as when the proposal was made');
  };
  for (const c of todo) try { await look(c); } catch (x) { wrong.push([c.path, x.message]); }
  if (wrong.length) throw Object.assign(new Error('Nothing was written. ' + wrong.slice(0, 5).map(([q, w]) => `"${q}" ${w}`).join('; ') + (wrong.length > 5 ? `; and ${wrong.length - 5} more` : '')), { wrong });
  const done = [], left = []; let stop = null;              // first what comes, then what goes: a file that moves is never nowhere
  for (const c of [...todo.filter(c => c.do !== 'remove'), ...todo.filter(c => c.do === 'remove')]) {
    if (stop) { left.push([c.path, stop]); continue; }
    try {
      const x = await look(c); if (c.do === 'remove') await x.d.removeEntry(x.n);
      else {
        const L = c.path.split('/'), n = L.pop(), h = x.h || await (await dirOf(top, L, true)).getFileHandle(n, { create: true }), w = await h.createWritable();     // written beside it, and put in its place in one go
        try { await w.write(new TextEncoder().encode(x.after)); await w.close(); } catch (e) { await w.abort().catch(() => { }); throw e; }
        if (exact(await (await h.getFile()).arrayBuffer()) !== x.after) throw new Error('was written, but reads differently');
      }
      done.push(c.path);
    } catch (x) { left.push([c.path, x.message]); stop = 'was not touched, because of the one before it'; }
  }
  return { done, left };
}
