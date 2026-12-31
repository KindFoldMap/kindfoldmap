// A text as one reads it, and written where one reads it: a heading is large, bold is bold, a list has its dots. What stands in the file stays the source.
//   split() cuts a text into pieces whose sources, put together again, are the text letter by letter; so a piece nobody touched stays as it was, and the change stays small.
//   A piece: {k, pre, body, post, cont, …}   k: 'gap' empty lines | 'head' (n: 1 to 6) | 'text' | 'item' | 'quote' | 'field' (label) one text of a .toml file | 'raw' everything else, shown as it is written
//   cont: what each further line of the body begins with. source(piece) = pre + body + post, with cont put back

const FENCE = /^ {0,3}(`{3,}|~{3,})/, RULE = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/, ITEM = /^([ \t]*)([-*+]|\d{1,9}[.)])([ \t]+)(?:(\[[ xX]\])([ \t]+))?(?=\S|$)/, QUOTE = /^ {0,3}> ?/, HTML = /^ {0,3}<[a-zA-Z!/?]/, DEF = /^ {0,3}\[[^\]]+\]:[ \t]/, EMPTY = /^[ \t]*$/, UNDER = /^ {0,3}(=+|-+)[ \t]*$/;
export const TURN = /[\u202a-\u202e\u2066-\u2069]/; const sign = c => `⟨${c.charCodeAt(0).toString(16).toUpperCase()}⟩`;
/** a text whose turning signs are written out, so that nobody reads another order than the one in the file */
export const plain = s => s.replace(/[\u202a-\u202e\u2066-\u2069]/g, sign);
// a heading and the line under a table's head are looked at from their ends, not by one pattern: a line of 60,000 spaces must not hold the page up
const blank = c => c === ' ' || c === '\t', back = (s, i, is) => { while (i && is(s[i - 1])) i--; return i; };
/** [everything, the signs before, #, the words, the signs after], or null */
function heading(l) { const m = /^( {0,3}(#{1,6})[ \t]+)/.exec(l); if (!m || /[\r\u2028\u2029]/.test(l)) return null; const s = l.slice(m[1].length); let e = back(s, s.length, blank); const h = back(s, e, c => c === '#'); if (h < e && h && blank(s[h - 1])) e = back(s, h, blank); return [l, m[1], m[2], s.slice(0, e), s.slice(e)]; }
const ruled = l => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').every(c => /^:?-+:?$/.test(c.trim()));
const piece = (k, pre, body, post = '', more = {}) => ({ k, pre, body, post, cont: '', ...more }), raw = L => piece('raw', '', L.join('\n'));
export const source = p => p.pre + (p.k === 'field' ? closed(p.body, p.many) : p.cont ? p.body.replace(/\n/g, '\n' + p.cont) : p.body) + p.post;
export const together = P => P.map(source).join('\n');

/** the pieces of a text. toml: a .toml file, whose texts are fields; anything else is read as Markdown */
export function split(text, toml = false) { return toml ? fields(text) : markdown(text); }

function markdown(text) {
  const L = text.split('\n'), out = []; let i = 0;
  const begins = j => { const l = L[j], m = ITEM.exec(l); return EMPTY.test(l) || !!heading(l) || FENCE.test(l) || RULE.test(l) || QUOTE.test(l) || HTML.test(l) || !!m && (!/\d/.test(m[2]) || /^1[.)]$/.test(m[2])); };
  if (/^(---|\+\+\+)[ \t]*$/.test(L[0])) { const end = L.findIndex((l, j) => j && l.trim() === L[0].trim()); if (end > 0) { out.push(raw(L.slice(0, end + 1))); i = end + 1; } }
  // several lines of one piece: each further line begins with the same signs, or the piece is shown as it is written
  const lines = (k, pre, from, to, cont, more) => { const B = L.slice(from, to); if (B.slice(1).every(l => l.startsWith(cont) && !/^[ \t]/.test(l.slice(cont.length)))) out.push(piece(k, pre, [B[0].slice(pre.length), ...B.slice(1).map(l => l.slice(cont.length))].join('\n'), '', { cont, ...more })); else out.push(raw(B)); };
  while (i < L.length) {
    const l = L[i], from = i; let m;
    if (EMPTY.test(l)) { while (i < L.length && EMPTY.test(L[i])) i++; out.push(piece('gap', '', L.slice(from, i).join('\n'))); continue; }
    if (m = FENCE.exec(l)) { const end = RegExp(`^ {0,3}${m[1][0]}{${m[1].length},}[ \\t]*$`); i++; while (i < L.length && !end.test(L[i])) i++; if (i < L.length) i++; out.push(raw(L.slice(from, i))); continue; }
    if (m = heading(l)) { out.push(piece('head', m[1], m[3], m[4], { n: m[2].length })); i++; continue; }
    if (RULE.test(l) || DEF.test(l)) { out.push(raw([l])); i++; continue; }
    if (HTML.test(l) || l.includes('|') && i + 1 < L.length && L[i + 1].includes('-') && ruled(L[i + 1]) && L[i + 1].includes('|')) { while (i < L.length && !EMPTY.test(L[i])) i++; out.push(raw(L.slice(from, i))); continue; }
    if (m = QUOTE.exec(l)) { while (i < L.length && QUOTE.test(L[i])) i++; const B = L.slice(from, i).map(x => x.slice(m[0].length)); if (B.some(x => EMPTY.test(x) || ITEM.test(x) || !!heading(x) || QUOTE.test(x) || FENCE.test(x))) out.push(raw(L.slice(from, i))); else lines('quote', m[0], from, i, m[0]); continue; }
    if (m = ITEM.exec(l)) { i++; while (i < L.length && !begins(i) && !ITEM.test(L[i])) i++; const c = i > from + 1 ? /^[ \t]*/.exec(L[from + 1])[0] : ''; lines('item', m[0], from, i, c, { deep: wide(m[1]), mark: m[2], tick: m[4] }); continue; }
    const pre = /^[ \t]*/.exec(l)[0]; if (wide(pre) > 3 && !out.some(p => p.k === 'item')) { while (i < L.length && wide(/^[ \t]*/.exec(L[i])[0]) > 3 && !EMPTY.test(L[i])) i++; out.push(raw(L.slice(from, i))); continue; }
    i++; while (i < L.length && !begins(i) && !UNDER.test(L[i])) i++;
    if (i < L.length && UNDER.test(L[i]) && i === from + 1) { out.push(piece('head', pre, l.slice(pre.length), '\n' + L[i], { n: L[i].includes('=') ? 1 : 2, under: true })); i++; continue; }
    lines('text', pre, from, i, i > from + 1 ? /^[ \t]*/.exec(L[from + 1])[0] : '', { deep: wide(pre) });
  }
  return out;
}
const wide = s => s.replace(/\t/g, '    ').length;

const OUT = { b: '\b', t: '\t', n: '\n', f: '\f', r: '\r', '"': '"', '\\': '\\' }, BACK = { '\b': '\\b', '\t': '\\t', '\n': '\\n', '\f': '\\f', '\r': '\\r', '"': '\\"', '\\': '\\\\' };
const opened = s => s.replace(/\\(u[\da-fA-F]{4}|U[\da-fA-F]{8}|.)/gs, (a, x) => x.length > 1 ? parseInt(x.slice(1), 16) <= 0x10ffff ? String.fromCodePoint(parseInt(x.slice(1), 16)) : a : OUT[x] ?? a);
const closed = (s, many) => { const t = s.replace(/[\\\b\f\r]/g, c => BACK[c]).replace(/[\x00-\x07\x0b\x0e-\x1f\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')); return many ? t.replace(/"""/g, '""\\"').replace(/"$/, '\\"') : t.replace(/["\t\n]/g, c => BACK[c]); };
/** the texts of a .toml file: key = "…" on a line of its own, and key = """…""" */
function fields(text) {
  const L = text.split('\n'), at = [0], out = []; for (const l of L) at.push(at.at(-1) + l.length + 1); let rest = [], i = 0; const put = p => { if (rest.length) out.push(raw(rest)); rest = []; if (p) out.push(p); };
  const field = (pre, inner, post, label, many) => { const body = opened(inner); if (closed(body, many) !== inner) return false; put(piece('field', pre, body, post, { label, many })); return true; };
  while (i < L.length) {
    const l = L[i], m = /^([ \t]*([\w-]+)[ \t]*=[ \t]*)(.*)$/.exec(l); let s;
    if (EMPTY.test(l)) { put(); const from = i; while (i < L.length && EMPTY.test(L[i])) i++; out.push(piece('gap', '', L.slice(from, i).join('\n'))); continue; }
    if (m && (s = /^("""|''')/.exec(m[3]))) {                // a long text goes to the next three signs that are not written out
      const from = at[i] + m[1].length + 3, rx = s[1] === '"""' ? /(?:[^\\]|\\[^])*?"""(?!")/y : /[^]*?'''(?!')/y; rx.lastIndex = from; const end = rx.exec(text); if (!end) { rest.push(...L.slice(i)); break; }
      const n = end[0].split('\n').length, tail = text.slice(from + end[0].length, at[i + n] - 1), first = end[0].startsWith('\n') ? '\n' : '', body = end[0].slice(first.length, -3), last = body.endsWith('\n') ? '\n' : '';
      if (s[1] !== '"""' || !/^[ \t]*(#.*)?$/.test(tail) || !field(m[1] + '"""' + first, body.slice(0, body.length - last.length), last + '"""' + tail, m[2], true)) rest.push(...L.slice(i, i + n));
      i += n; continue;
    }
    if (m && (s = /^"((?:[^"\\]|\\.)*)"([ \t]*(?:#.*)?)$/.exec(m[3])) && field(m[1] + '"', s[1], '"' + s[2], m[2], false)) { i++; continue; }
    rest.push(l); i++;
  }
  put(); return out;
}

// ---- inside a piece: bold, italic, code, links
//   {t: 's', s} plain | {t: 'b' | 'i' | 'x', m: the signs around it, c: [...]} | {t: 'c', m, s} code | {t: 'a', c, tail: '](address)'} | {t: 'r', raw, s, chip?} something that is shown differently from how it is written
export function parse(s, prev = '') {
  const out = []; let i = 0, plain = ''; const push = o => { if (plain) out.push({ t: 's', s: plain }); plain = ''; out.push(o); }, W = /[\p{L}\p{N}_]/u, before = () => i ? s[i - 1] : prev;
  while (i < s.length) {
    const c = s[i], here = '`![<*_~'.includes(c) ? s.slice(i, i + 3000) : ''; let m;
    if (TURN.test(c)) { push({ t: 'r', raw: c, s: sign(c), chip: true }); i++; continue; }
    if (c === '\\' && /[!-/:-@[-`{-~]/.test(s[i + 1] || '')) { push({ t: 'r', raw: s.slice(i, i + 2), s: s[i + 1] }); i += 2; continue; }
    if (c === '`') { const run = /^`+/.exec(here)[0], j = close(s, i + run.length, run); if (j > 0) { push({ t: 'c', m: run, s: s.slice(i + run.length, j) }); i = j + run.length; continue; } plain += run; i += run.length; continue; }
    if (c === '!' && (m = /^!\[([^\]\n]*)\](?:\((?:<[^>\n]*>|[^()\s]*(?:\([^()\s]*\)[^()\s]*)*)(?:\s+"[^"\n]*")?\)|\[[^\]\n]*\])/.exec(here))) { push({ t: 'r', raw: m[0], s: `picture${m[1] ? ': ' + m[1] : ''}`, chip: true }); i += m[0].length; continue; }
    if (c === '[') { const j = bracket(s, i), t = j > 0 && /^\](?:\((?:<[^>\n]*>|[^()\s]*(?:\([^()\s]*\)[^()\s]*)*)(?:\s+(?:"[^"\n]*"|'[^'\n]*'))?\)|\[[^\]\n]+\])/.exec(s.slice(j, j + 3000)); if (t) { push({ t: 'a', c: parse(s.slice(i + 1, j), '['), tail: t[0] }); i = j + t[0].length; continue; } }
    if (c === '<') { if (m = /^<((?:https?:|mailto:)[^>\s]+)>/.exec(here)) { push({ t: 'r', raw: m[0], s: m[1], chip: true }); i += m[0].length; continue; } if (m = /^(?:<\/?[a-zA-Z][^<>]*>|<!--[^]*?-->)/.exec(here)) { push({ t: 'r', raw: m[0], s: m[0], chip: true }); i += m[0].length; continue; } }
    if (c === '*' || c === '_' || c === '~') {
      let got = null; for (const sg of c === '~' ? ['~~'] : [c + c, c]) if (s.startsWith(sg, i) && s[i + sg.length] && !/\s/.test(s[i + sg.length]) && !(c === '_' && W.test(before()))) { const j = pair(s, i + sg.length, sg); if (j > 0) { got = [sg, j]; break; } }
      if (got) { const [sg, j] = got; push({ t: c === '~' ? 'x' : sg.length === 2 ? 'b' : 'i', m: sg, c: parse(s.slice(i + sg.length, j), c) }); i = j + sg.length; continue; }
      const run = RegExp(`^\\${c}+`).exec(here)[0]; plain += run; i += run.length; continue;
    }
    plain += c; i++;
  }
  if (plain) out.push({ t: 's', s: plain }); return out;
}
const FAR = 2000;                                           // a sign whose partner lies further away than this stands for itself
/** where a run of ` of just this length stands next */
function close(s, i, run) { const rx = /`+/g, near = s.slice(i, i + FAR); for (let m; m = rx.exec(near);) if (m[0].length === run.length && s[i + m.index + run.length] !== '`') return i + m.index; return -1; }
/** steps over what is written out and over code: the next place to look at */
function over(s, i) { if (s[i] === '\\') return i + 2; if (s[i] === '`') { const run = /^`+/.exec(s.slice(i, i + FAR))[0], j = close(s, i + run.length, run); return j > 0 ? j + run.length : i + run.length; } return i + 1; }
function bracket(s, i) { let d = 0; for (let j = i, end = Math.min(s.length, i + FAR); j < end; j = over(s, j)) { if (s[j] === '[') d++; else if (s[j] === ']' && !--d) return j; } return -1; }
function pair(s, i, sg) {
  const c = sg[0], end = Math.min(s.length, i + FAR); let j = i;
  while (j < end) {
    if (s[j] !== c) { j = over(s, j); continue; }
    let n = 0; while (s[j + n] === c) n++;
    if (j > i && !/\s/.test(s[j - 1]) && !(c === '_' && /[\p{L}\p{N}]/u.test(s[j + n] || '')) && (sg.length === 2 ? n >= 2 : n !== 2)) return j + n - sg.length;
    j += n;
  }
  return -1;
}
/** what one sees of it */
export const shown = T => T.map(x => x.c ? shown(x.c) : x.t === 'c' ? plain(x.s) : x.s).join('');
export const signs = T => T.map(x => x.t === 's' ? x.s : x.t === 'r' ? x.raw : x.t === 'c' ? x.m + x.s + x.m : x.t === 'a' ? '[' + signs(x.c) + x.tail : x.m + signs(x.c) + x.m).join('');
