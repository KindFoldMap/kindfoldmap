// Names instead of paths: import '@excalidraw/element', import '~/components/Box'. What such a name stands for is written in the repository itself: in the "name" and "exports" of a package.json, and in the "paths" of a tsconfig.json.
const dirOf = p => p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '', isMap = v => !!v && typeof v === 'object' && !Array.isArray(v);
/** a path seen from a folder; null: it leads out of the repository */
const at = (dir, rel) => { const L = dir ? dir.split('/') : []; for (const x of rel.split('/')) { if (x === '..') { if (!L.length) return null; L.pop(); } else if (x && x !== '.') L.push(x); } return L.join('/'); };
const MOST = 300, LONG = 200000, WAYS = 20, RULES = 2000;     // so many of these files are read, those further up first, and none that is longer; so many places are looked at for one name, and so many rules in one file
/** the files that say what a name stands for */
export const naming = paths => paths.filter(p => /(^|\/)(package|[tj]sconfig[\w.-]*)\.json$/.test(p) && !/(^|\/)(node_modules|fixtures?|__fixtures__)\//.test(p)).sort((a, b) => a.split('/').length - b.split('/').length || (a < b ? -1 : 1)).slice(0, MOST);
/** JSON as a tsconfig.json has it, with remarks and with a comma at the end. Sign by sign, once through: a stranger wrote it */
function loose(text) {
  if (text.length > LONG) return null; try { return JSON.parse(text); } catch { }
  const o = []; let comma = -1; for (let i = 0; i < text.length;) {
    const c = text[i]; if (c === '"') { let j = i + 1; while (j < text.length && text[j] !== '"') j += text[j] === '\\' ? 2 : 1; if (j >= text.length) return null; o.push(text.slice(i, j + 1)); comma = -1; i = j + 1; continue; }
    if (c === '/' && text[i + 1] === '/') { const j = text.indexOf('\n', i); i = j < 0 ? text.length : j; continue; } if (c === '/' && text[i + 1] === '*') { const j = text.indexOf('*/', i + 2); if (j < 0) return null; i = j + 2; continue; }
    if ((c === '}' || c === ']') && comma >= 0) o[comma] = ''; if (c === ',') comma = o.length; else if (!/\s/.test(c)) comma = -1; o.push(c); i++;
  }
  try { return JSON.parse(o.join('')); } catch { return null; }
}
/** the paths that stand in a rule, the first few; one with several * is none */
const words = (v, out = [], deep = 0) => { if (typeof v === 'string') { if (v.length < 1000 && v.indexOf('*') === v.lastIndexOf('*')) out.push(v); } else if (v && typeof v === 'object' && deep < 7) for (const x of Object.values(v).slice(0, WAYS)) { if (out.length >= WAYS) break; words(x, out, deep + 1); } return out; };
/** what a name with at most one * in it says about another one: what stands for the *, '' when they are the same, null when they don't fit */
const star = (rule, name) => { const i = rule.indexOf('*'); if (i !== rule.lastIndexOf('*')) return null; if (i < 0) return rule === name ? '' : null; const a = rule.slice(0, i), b = rule.slice(i + 1); return name.length >= rule.length - 1 && name.startsWith(a) && name.endsWith(b) ? name.slice(i, name.length - b.length) : null; };
const fitting = (rules, name) => Object.keys(isMap(rules) ? rules : {}).slice(0, RULES).map(k => [k, star(k, name)]).filter(x => x[1] !== null).sort((a, b) => b[0].split('*')[0].length - a[0].split('*')[0].length);
/** texts: path → what stands in it. Gives (name, file) → the paths it may stand for, the likeliest first; whoever asks looks which of them there are. The last one is the package.json itself: the package is known, its file isn't */
export function packages(texts) {
  const by = new Map(), confs = new Map(); for (const [p, t] of texts) { const o = loose(t); if (!isMap(o)) continue; if (!p.endsWith('package.json')) confs.set(p, o); else if (!/(^|\/)(examples?|demos?|samples?)\//.test(p) && typeof o.name === 'string' && o.name) by.set(o.name, by.has(o.name) ? null : { dir: dirOf(p), o, file: p }); }      // two of one name: nobody can tell which is meant; an example that calls itself react isn't what the others import
  const near = new Map(), conf = dir => {                 // the "paths" that hold in a folder: from the nearest file up, or from the one it extends
    if (near.has(dir)) return near.get(dir); let paths = null, base, from = '', n = 0; const queue = ['tsconfig.json', 'jsconfig.json'].map(n => dir ? `${dir}/${n}` : n).filter(p => confs.has(p)).slice(0, 1), met = new Set();
    for (const p of queue) {
      if (met.has(p) || ++n > 12) continue; met.add(p); const o = confs.get(p), c = isMap(o.compilerOptions) ? o.compilerOptions : {}, d = dirOf(p); if (!paths && isMap(c.paths)) { paths = c.paths; from = d; } if (base === undefined && typeof c.baseUrl === 'string') base = at(d, c.baseUrl);
      for (const x of [[o.extends].flat(), (Array.isArray(o.references) ? o.references : []).map(r => r?.path)].flat().slice(0, 12)) if (typeof x === 'string' && x.startsWith('.')) { const q = at(d, x), f = q !== null && [q, q + '.json', q + '/tsconfig.json'].find(y => confs.has(y)); if (f) queue.push(f); }
    }
    let r = paths || base !== undefined ? { paths, base: base ?? null, dir: from } : null;
    if (!r && dir) r = conf(dirOf(dir)); near.set(dir, r); return r;
  };
  const known = new Map(), look = (name, file) => {
    const out = [], c = conf(dirOf(file)), add = (dir, rel) => { const p = at(dir, rel); if (p !== null) out.push(p); };
    if (c) { const [best] = fitting(c.paths, name); if (best) for (const v of words(c.paths[best[0]])) add(c.base ?? c.dir, v.replace('*', () => best[1])); if (c.base !== null) add(c.base, name); }
    const parts = name.split('/'), id = parts.slice(0, name.startsWith('@') ? 2 : 1).join('/'), P = by.get(id); if (!P) return out;
    const rest = name.slice(id.length + 1), { dir, o } = P, E = isMap(o.exports) && Object.keys(o.exports).some(k => k.startsWith('.')) ? o.exports : { '.': o.exports }, [way] = fitting(E, rest ? './' + rest : '.');
    if (way) for (const v of words(E[way[0]])) add(dir, v.replace('*', () => way[1])); if (!rest) for (const v of [o.source, o.module, o.main, o.types]) if (typeof v === 'string') add(dir, v);
    for (const x of rest ? [rest, 'src/' + rest] : ['src/index', 'index', 'src/main', 'lib/index']) add(dir, x); return [...out, P.file];
  };
  return (name, file) => { const k = dirOf(file) + '\n' + name; if (!known.has(k)) known.set(k, look(name, file)); return known.get(k); };
}
