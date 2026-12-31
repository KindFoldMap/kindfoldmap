// The folder that lies beside the page: "kindfold site" puts it into own.json, and each repository inside it into a file of its own, so that a phone fetches only what it shows.
//   own.json = {name, at, origin?, files: {path: text}, others?: {path: [size, file?]}: no text, or a long one; file: where it lies beside the page, left?, wrong?, libraries, subs?: [{path, id, why?, file, many, size}], commit, tags?: {the way to a repository in here: {tag: commit}}: those that a link names, and those of the commit it stands at}
import { exact, tidy } from './files.js';
import { got } from './net.js';
import { openNear } from './subs.js';

const bytes = t => new Blob([t]).size, FILE = /^in\/[\w.-]+$/;                    // nothing in own.json can make the page ask for anything else
const beside = async f => { if (!FILE.test(f)) throw new Error('is not there'); const r = await got(f, {}, 15000).catch(() => { throw new Error('could not be fetched'); }); if (!r.ok) throw new Error('is not there'); return r; };

/** Files of own.json as it was fetched. Its repositories are open already, as many as a phone can take; the others wait for a tap */
export const fromOwn = o => openNear(one(o, o.tags || {}, ''));
function one(o, tags, way) {
  const F = new Map(Object.entries(o.files)), O = new Map(Object.entries(o.others || {})), subs = o.subs || [];
  const raw = async p => { const f = O.get(p)?.[1]; if (!f) throw new Error(F.has(p) || O.has(p) ? 'did not come with this page' : 'is not there'); return (await beside(f)).arrayBuffer(); };
  return {
    name: o.name, at: o.at, origin: o.origin, libraries: o.libraries, start: '', left: o.left || [], wrong: o.wrong || [], cut: !!o.cut, near: true, stands: o.commit, tags: async () => tags[way] || {},
    list: tidy([...[...F].map(([path, t]) => ({ path, size: bytes(t) })), ...[...O].map(([path, [size]]) => ({ path, size }))]),
    text: async p => F.has(p) ? F.get(p) : exact(await raw(p)), bytes: async p => F.has(p) ? new TextEncoder().encode(F.get(p)) : raw(p),
    subs: subs.map(({ file, ...s }) => s), async sub(path) { const s = subs.find(s => s.path === path); if (!s?.file) throw new Error('is not there'); return one(await (await beside(s.file)).json(), tags, way ? `${way}/${path}` : path); }
  };
}
