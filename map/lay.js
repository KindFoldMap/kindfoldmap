// Changes made with a tap: how the inside of a box lies, [draw] kids = "down", "right" or "bag", which libraries stand on the list, [uses], and one field that the kind of a box lets one change.
// Each changes its one entry in the text of a file and nothing else, or says that it can't.
import { isTable, toml } from './toml.js';
const NAMES = { down: 'down', list: 'down', right: 'right', flow: 'right', bag: 'bag', grid: 'bag' };       // list, flow and grid are the older words

export function layOf(text) { try { return NAMES[toml(text.replace(/\r\n/g, '\n')).draw?.kids]; } catch { return undefined; } }

/** the same text with another layout in it; an error when that can't be done without touching anything else */
export function layTo(text, kids) {
  const end = text.includes('\r\n') ? '\r\n' : '\n', L = text.split(/\r?\n/), line = `kids = "${kids}"`, head = L.findIndex(x => /^\s*\[\s*draw\s*\]\s*(#.*)?$/.test(x));
  if (head < 0) { while (L.length && !L[L.length - 1].trim()) L.pop(); L.push(...(L.length ? [''] : []), '[draw]', line, ''); }
  else {
    let i = head + 1; while (i < L.length && !/^\s*\[/.test(L[i]) && !/^\s*kids\s*=/.test(L[i])) i++;
    if (i < L.length && /^\s*kids\s*=/.test(L[i])) L[i] = L[i].replace(/^(\s*kids\s*=\s*)("[^"]*"|'[^']*')/, `$1"${kids}"`); else L.splice(head + 1, 0, line);
  }
  const out = L.join(end), rest = t => { const o = JSON.parse(JSON.stringify(toml(t.replace(/\r\n/g, '\n')))); if (o.draw) { delete o.draw.kids; if (!Object.keys(o.draw).length) delete o.draw; } return JSON.stringify(o); };
  let fits; try { fits = layOf(out) === kids && rest(out) === rest(text); } catch { fits = false; }
  if (!fits) throw new Error('The layout stands in this file in a way that can\'t be changed with a tap. Use "Edit" and write kids = "' + kids + '" under [draw].');
  return out;
}

/** the same text with one library put on the list, changed on it, or taken off (value null). value: "owner/repository/folder@version", or {from, take: [...]} or {from, leave: [...]};
    an error when that can't be done without touching anything else */
export function uses(text, name, value) {
  if (!/^[A-Za-z0-9_-]+$/.test(name)) throw new Error('The name of a library is made of letters, digits, - and _.');
  const q = JSON.stringify, list = v => `[${v.map(q).join(', ')}]`, told = v => typeof v === 'string' ? q(v) : `{${Object.entries(v).map(([k, x]) => `${k} = ${Array.isArray(x) ? list(x) : q(x)}`).join(', ')}}`;
  const end = text.includes('\r\n') ? '\r\n' : '\n', L = text.match(/[^\n]*\n|[^\n]+$/g) ?? [], key = new RegExp(`^[ \\t]*(?:${name}|"${name}"|'${name}')[ \\t]*=[ \\t]*`), head = L.findIndex(x => /^\s*\[\s*uses\s*\]\s*(#.*)?$/.test(x.trimEnd()));
  const last = () => { if (L.length && !L[L.length - 1].endsWith('\n')) L[L.length - 1] += end; }, fail = () => { throw new Error(`The list of libraries stands in this file in a way that can't be changed with a tap. Use "Edit" and ${value === null ? `take ${name} out` : `write ${name} = ${told(value)}`} under [uses].`); };
  if (head < 0) { if (value !== null) { last(); if (L.length && L[L.length - 1].trim()) L.push(end); L.push('[uses]' + end, `${name} = ${told(value)}${end}`); } }
  else {
    let stop = head + 1; while (stop < L.length && !/^\s*\[/.test(L[stop])) stop++;
    const at = L.findIndex((x, i) => i > head && i < stop && key.test(x)), is = at < 0 ? null : entry(L.slice(at, stop), key.exec(L[at])[0].length);
    if (at >= 0 && !is) fail();
    if (is && value === null) L.splice(at, is.many);
    else if (is) L.splice(at, is.many, is.before + told(value) + is.after);                                       // a sentence behind it stays
    else if (value !== null) {                                                                                   // behind the last one, its = below the others
      let i = stop; while (i > head + 1 && /^\s*(#.*)?$/.test(L[i - 1].trimEnd())) i--;
      const wide = /^([\w-]+[ \t]*)=/.exec(L[i - 1])?.[1].length ?? 0; if (i === L.length) last(); L.splice(i, 0, `${`${name} `.padEnd(wide)}= ${told(value)}${end}`);
    }
  }
  const out = L.join(''), read = t => { const o = toml(t), u = isTable(o.uses) ? o.uses : {}, mine = u[name]; if (o.uses && !isTable(o.uses)) throw 0; delete u[name]; if (!Object.keys(u).length) delete o.uses; return [q(mine) ?? 'null', q(o)]; };
  let fits; try { const a = read(text), b = read(out); fits = a[1] === b[1] && b[0] === q(value); } catch { fits = false; }
  if (!fits) fail(); return out;
}
/** does a value say something, and does it say more than yes? */
export const told = v => v !== undefined && v !== null && v !== '' && v !== false && !(Array.isArray(v) && !v.length), more = v => told(v) && v !== true;
const read = t => toml(t.replace(/\r\n/g, '\n'));
/** where a field stands among the lines of a file, above its first table: {L, stop, at, is}; at is -1 when it says nothing of it. A [ or a name inside a long text is none: what stands before it has to be whole */
function spot(text, field) {
  const L = text.match(/[^\n]*\n|[^\n]+$/g) ?? [], whole = i => { try { toml(L.slice(0, i).join('')); return true; } catch { return false; } }, key = new RegExp(`^[ \\t]*(?:${field}|"${field}"|'${field}')[ \\t]*=[ \\t]*`);
  let stop = L.findIndex((x, i) => /^[ \t]*\[/.test(x) && whole(i)); if (stop < 0) stop = L.length; const at = L.findIndex((x, i) => i < stop && key.test(x) && whole(i));
  return { L, stop, at, is: at < 0 ? null : entry(L.slice(at, stop), key.exec(L[at])[0].length) };
}
const can = f => /^[\w-]+$/.test(f);
/** what stands behind the = of a field, letter by letter; null when the file says nothing of it, or not in a way that can be told */
export function raw(text, field) { if (!can(field)) return null; const { L, at, is } = spot(text, field); return is ? L.slice(at, at + is.many).join('').slice(is.before.length).slice(0, -is.after.length || undefined) : null; }
/** the same text with another value of one field, written as it stands behind the = (null: the line goes). An error when that can't be done without touching anything else */
export function put(text, field, value) {
  const fail = () => { throw new Error(`“${field}” stands in this file in a way that can't be changed with a tap. Use "Edit" there.`); }; if (!can(field)) fail();
  const end = text.includes('\r\n') ? '\r\n' : '\n', { L, stop, at, is } = spot(text, field); if (at >= 0 && !is) fail();
  if (is) L.splice(at, is.many, ...(value === null ? [] : [is.before + value + is.after]));
  else if (value !== null) { let i = stop; while (i > 0 && /^\s*(#.*)?$/.test(L[i - 1].trimEnd())) i--; if (i > 0 && !L[i - 1].endsWith('\n')) L[i - 1] += end; const wide = /^([\w-]+[ \t]*)=/.exec(L[i - 1] || '')?.[1].length ?? 0; L.splice(i, 0, `${`${field} `.padEnd(wide)}= ${value}${end}`); }
  const out = L.join(''), parts = t => { const o = read(t), v = o[field]; delete o[field]; return [JSON.stringify(v), JSON.stringify(o)]; }; let fits;
  try { const a = parts(text), b = parts(out); fits = a[1] === b[1] && b[0] === (value === null ? undefined : JSON.stringify(toml('x = ' + value).x)); } catch { fits = false; }
  if (!fits) fail(); return out;
}
/** a remark behind a value is somebody's, too: the line stays for it, and only its value goes */
const remark = (text, field) => spot(text, field).is?.after.includes('#');
/** a field says yes, or nothing any more. earlier: how the file was before, the nearest first; taken back at once, it is as it was, letter by letter. What somebody wrote there is never deleted: then an error says so */
export function turned(text, field, on, earlier = []) {
  const says = t => { try { return read(t)[field]; } catch { return null; } }, v = says(text); if (told(v) === on) return text;
  if (more(v)) throw new Error(`“${field}” says more than yes in this file, and a tap never deletes what somebody wrote`); let old = null;
  for (const t of earlier) if (!more(says(t)) && told(says(t)) === on) { try { if (put(t, field, raw(text, field)) === text) return t; } catch { /* it differs in more than this */ } old ??= raw(t, field); }
  return put(text, field, old ?? (on ? 'true' : remark(text, field) ? 'false' : null));
}
export const flip = (text, field, earlier) => turned(text, field, !told((() => { try { return read(text)[field]; } catch { return null; } })()), earlier);
/** a field gets a sentence, or none any more */
export const wrote = (text, field, sentence) => put(text, field, sentence ? JSON.stringify(sentence) : remark(text, field) ? '""' : null);
/** where the value of an entry ends: {many: how many lines it takes, before: the name and the =, after: what stands behind the value} */
function entry(L, from) {
  for (let many = 1; many <= L.length; many++) {
    const t = L.slice(0, many).join('');
    for (let i = from + 1; i <= t.length; i++) if (/^[ \t]*(#[^\n]*|\r?)\n?$/.test(t.slice(i))) { try { toml('x = ' + t.slice(from, i)); return { many, before: t.slice(0, from), after: t.slice(i) }; } catch { } }
  }
  return null;
}
