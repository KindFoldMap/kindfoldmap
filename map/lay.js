// How the inside of a box lies, as it stands in a file: [draw] kids = "down", "right" or "bag". Changing it changes that one line and nothing else.
import { toml } from './toml.js';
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
  if (!fits) throw new Error('The layout stands in this file in a way that can\'t be changed with a tap. Use "Propose a change" and write kids = "' + kids + '" under [draw].');
  return out;
}
