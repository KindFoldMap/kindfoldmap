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

/** Files with the inner repository in its place. Its changes that are not committed are its own (theirs()), and nothing is proposed on it from here (propose.js) */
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
  catch (x) { return { ...files, subs: files.subs.map(s => s.path === path ? { ...s, why: x.message } : s) }; }
}
/** opens the first ones by itself, side by side. Each costs a question to GitHub, so not all of many; the others wait for a tap */
export async function openSubs(files, { most = 8, say = () => { } } = {}) {
  if (files.owner || files.near) return files;             // a whole organisation: each one waits for its tap; near: openNear() has done it
  const L = (files.subs || []).filter(s => !s.open && !s.why).slice(0, most); if (!L.length) return files;
  say(L.length === 1 ? 'opening the repository inside it …' : `opening ${L.length} repositories inside it …`);
  const got = await Promise.all(L.map(s => files.sub(s.path).then(f => [s.path, f], x => [s.path, null, x.message])));
  for (const [p, f, why] of got) files = f ? join(files, p, f) : { ...files, subs: files.subs.map(s => s.path === p ? { ...s, why } : s) };
  return files;
}

const PHONE = { files: 3000, bytes: 4e6 };                  // so much opens by itself. The outer ones first; what comes on top waits for a tap
/** opens the repositories that lie here, at every depth, until it would be too much for a phone. Always goes on with the smaller ones: one big repository doesn't close the others */
export async function openNear(files, most = PHONE) {
  let n = files.list.length, b = files.list.reduce((k, f) => k + f.size, 0), row = files.subs || [];
  while (row.length) {
    const L = [...row].sort((x, y) => x.size - y.size), at = row; row = [];
    for (const s of L) if (!s.open && !s.why && n + s.many <= most.files && b + s.size <= most.bytes) { files = await openSub(files, s.path); if (files.subs.find(x => x.path === s.path)?.open) { n += s.many; b += s.size; } }
    const was = new Set(at.map(s => s.path)), up = s => at.some(x => s.path.startsWith(x.path + '/')); row = files.subs.filter(s => !was.has(s.path) && !s.open && up(s));
  }
  return files;
}

/** what is not committed in the repositories inside: [{do, path, to?, before?, after?, repo: the way to it}], as steps that belong to them and not to the opened one */
export const theirs = files => (files?.subs || []).flatMap(s => (s.open?.changed || []).map(c => ({ do: c.how, path: `${s.path}/${c.path}`, ...(c.to && { to: `${s.path}/${c.to}` }), before: c.before, after: c.after, no: c.no, repo: s.path })));
