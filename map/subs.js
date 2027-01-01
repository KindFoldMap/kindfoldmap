// Another repository inside this one (a git submodule): opened at exactly the commit that the outer one names, and shown as its own map in its box.
//   Files with near: true lie here or beside the page (live.js, own.js): opening costs no question to anybody, so they are opened at every depth while the whole stays small enough for a phone.
//   Files may have subs: [{path, id: the commit, repo?: owner/name when it stands in the list of an account (org.js), open?: Files of the inner one, why?: why it could not be opened, many?, size?: its files and their bytes}] and sub(path) → Promise<Files>

/** .gitmodules → Map(path → address), as git reads it: the last word counts */
export function modules(text) {
  const out = new Map(); let now = null; const put = () => { if (now?.path && now.url) out.set(now.path.replace(/\/+$/, ''), now.url); };
  for (const l of text.split(/\r?\n/)) {
    const h = /^\s*\[\s*([\w.-]+)[^\]]*\]\s*(?:[#;].*)?$/.exec(l); if (h) { put(); now = h[1].toLowerCase() === 'submodule' ? {} : null; continue; }
    const m = now && /^\s*(path|url)\s*=\s*(.*?)\s*$/i.exec(l); if (m) now[m[1].toLowerCase()] = m[2].replace(/^"(.*)"$/, '$1').replace(/\\(["\\])/g, '$1');
  }
  put(); return out;
}

/** owner/repository of an address in .gitmodules, or null when it doesn't lie on GitHub. outer: the owner/repository it stands in, for ../name */
export function repoOf(url, outer) {
  let m = /^(?:https?:\/\/(?:[^/@]*@)?(?:www\.)?github\.com\/|git:\/\/github\.com\/|(?:ssh:\/\/)?(?:[\w-]+@)github\.com[:/])([^?#]*)$/i.exec(url)?.[1];
  if (m === undefined && /^\.\.?\//.test(url) && outer) {
    const L = outer.split('/'); for (const x of url.split('/')) if (x === '..') { if (!L.length) return null; L.pop(); } else if (x && x !== '.') L.push(x);
    m = L.join('/');
  }
  m = m?.replace(/\/+$/, '').replace(/\.git$/, ''); return m && /^[\w-]+\/(?!\.{1,2}$)[\w.-]+$/.test(m) ? m : null;
}

/** Files with the inner repository in its place. Its changes that are not committed are its own (theirs()), and what is proposed in it goes into a proposal of its own (propose.js) */
export function join(files, path, inner) {
  const pre = path + '/', put = p => p ? pre + p : path, mine = p => p.startsWith(pre), to = name => files[name] && (p => mine(p) ? inner[name] ? inner[name](p.slice(pre.length)) : Promise.reject(new Error('is not there')) : files[name](p));
  const by = (a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0;
  return {
    ...files, list: [...files.list, ...inner.list.map(f => ({ ...f, path: put(f.path) }))].sort(by), left: [...files.left, ...inner.left.map(put)], wrong: [...files.wrong, ...inner.wrong.map(([p, x]) => [put(p), x])],
    subs: [...files.subs.map(s => s.path === path ? { ...s, open: inner, why: undefined } : s), ...(inner.subs || []).map(s => ({ ...s, path: put(s.path) }))],
    text: to('text'), bytes: to('bytes'), sub: to('sub'),
    // the folder changed: the inner one stays open while the outer one still names the same commit; one that lies here is taken as it is now
    ...(files.watch && { watch: fn => files.watch(async f => { if (f.near) return fn(await openSub(f, path)); const now = f.subs?.find(s => s.path === path), was = files.subs.find(s => s.path === path); return fn(now && now.id === was.id ? join(f, path, inner) : f); }) })
  };
}

/** opens one of them. What can't be opened stays a closed box that says why */
export async function openSub(files, path) {
  const s = files.subs?.find(s => s.path === path); if (files.near && (!s || s.open || s.why)) return files;
  try { return join(files, path, await files.sub(path)); }
  catch (x) { return closed(files, path, x.message); }
}
/** closes it again: its box stays, and what lies in it is gone from the map */
export function shutSub(files, path) {
  const out = p => !p.startsWith(path + '/'); return { ...files, list: files.list.filter(f => out(f.path)), left: files.left.filter(out), wrong: files.wrong.filter(([p]) => out(p)), subs: files.subs.filter(s => out(s.path)).map(s => s.path === path ? { ...s, open: undefined, why: undefined, shut: true } : s) };
}
/** opens the first ones by itself, side by side. Each costs a question to GitHub, so not all of many; the others wait for a tap */
export const BY_ITSELF = 8;
export async function openSubs(files, { most = BY_ITSELF, say = () => { }, only = null, shut = [], under = '' } = {}) {
  if (files.near) { if (under) files = await openNear(files, PHONE, under); for (const p of shut) if (files.subs?.find(s => s.path === p)?.open) files = shutSub(files, p); return files; }       // openNear() has done it; what one closed here stays closed
  // a whole organisation: those that were open the last time (only), or all when they are few; the others wait for a tap
  const L = (files.subs || []).filter(s => !s.open && !s.why && !s.shut && !shut.includes(s.path) && s.path.startsWith(under && under + '/') && (!files.owner || (only ? only.includes(s.path) : files.subs.length <= FEW))).slice(0, most); if (!L.length) return files;
  say(L.length === 1 ? 'opening the repository inside it …' : `opening ${L.length} repositories inside it …`);
  const got = await Promise.all(L.map(s => files.sub(s.path).then(f => [s.path, f], x => [s.path, null, x.message])));
  for (const [p, f, why] of got) files = f ? join(files, p, f) : closed(files, p, why);
  return files;
}
/** the repositories that these paths lie in and that are not open; those inside them show only when they are */
export const needed = (files, paths) => (files.subs || []).filter(s => !s.open && !s.why && paths.some(p => p === s.path || p.startsWith(s.path + '/')));
/** opens the repositories that these paths lie in, from the outside in, but no more than `most`: each costs a question to GitHub. shut: those that stay as they are */
export async function openFor(files, paths, most = Infinity, shut = []) {
  for (let L; (L = needed(files, paths).filter(s => !shut.includes(s.path)).slice(0, most)).length; most -= L.length) {
    const outer = files, got = await Promise.all(L.map(s => outer.sub(s.path).then(f => [s.path, f], x => [s.path, null, x.message])));
    for (const [p, f, why] of got) files = f ? join(files, p, f) : closed(files, p, why);
  }
  return files;
}
/** why one stays closed, to go on with after “not opened: ”. Some reasons tell of it (“is …”), others are sentences of their own */
export const closed_why = why => /^(is|could|was|has) /.test(why) ? 'it ' + why : why;
const closed = (files, path, why) => ({ ...files, subs: files.subs.map(s => s.path === path ? { ...s, why } : s) });

const FEW = 6;
const PHONE = { files: 3000, bytes: 4e6 };                  // so much opens by itself. The outer ones first; what comes on top waits for a tap
/** opens the repositories that lie here, at every depth, until it would be too much for a phone. under: only those inside this one. Always goes on with the smaller ones: one big repository doesn't close the others */
export async function openNear(files, most = PHONE, under = '') {
  let n = files.list.length, b = files.list.reduce((k, f) => k + f.size, 0), row = (files.subs || []).filter(s => s.path.startsWith(under && under + '/'));
  while (row.length) {
    const at = row, L = [...row].sort((x, y) => x.size - y.size).filter(s => { if (s.open || s.why || n + s.many > most.files || b + s.size > most.bytes) return false; n += s.many; b += s.size; return true; });
    const outer = files, got = await Promise.all(L.map(s => outer.sub(s.path).then(f => [s.path, f], x => [s.path, null, x.message])));      // those of one depth side by side: one after the other, each would cost a phone a way there and back
    for (const [p, f, why] of got) files = f ? join(files, p, f) : closed(files, p, why);
    const was = new Set(at.map(s => s.path)), up = s => at.some(x => s.path.startsWith(x.path + '/')); row = files.subs.filter(s => !was.has(s.path) && !s.open && up(s));
  }
  return files;
}

/** what is not committed in the repositories inside: [{do, path, to?, before?, after?, repo: the way to it}], as steps that belong to them and not to the opened one */
export const theirs = files => (files?.subs || []).flatMap(s => (s.open?.changed || []).map(c => ({ do: c.how, path: `${s.path}/${c.path}`, ...(c.to && { to: `${s.path}/${c.to}` }), before: c.before, after: c.after, no: c.no, repo: s.path })));
