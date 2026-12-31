// Changes made with a tap: how the inside of a box lies, [draw] kids = "down", "right" or "bag", and which libraries stand on the list, [uses].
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
/** where the value of an entry ends: {many: how many lines it takes, before: the name and the =, after: what stands behind the value} */
function entry(L, from) {
  for (let many = 1; many <= L.length; many++) {
    const t = L.slice(0, many).join('');
    for (let i = from + 1; i <= t.length; i++) if (/^[ \t]*(#[^\n]*|\r?)\n?$/.test(t.slice(i))) { try { toml('x = ' + t.slice(from, i)); return { many, before: t.slice(0, from), after: t.slice(i) }; } catch { } }
  }
  return null;
}
