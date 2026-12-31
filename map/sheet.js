// The sheet: a text shown as one reads it, and written in the same place. prose.js cuts it into pieces and knows their signs; here they become paragraphs, headings and dots on the page.
//   Each piece turns by itself to the side its own words are written from, so a Hebrew line and an English one stand right in the same text.
//   Nothing in a text becomes HTML: every word goes in as text, a link shows its address and leads nowhere, a picture is a word.
import { TURN, parse, plain, shown, source, split, together } from './prose.js';

const TAG = { b: 'strong', i: 'em', x: 's', c: 'code', a: 'a' }, SIGN = { STRONG: '**', B: '**', EM: '*', I: '*', S: '~~', STRIKE: '~~', DEL: '~~', CODE: '`' };
const made = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.append(document.createTextNode(text)); return e; };
function put(e, T) {
  for (const x of T) {
    if (x.t === 's') { e.append(document.createTextNode(x.s)); continue; }
    if (x.t === 'r') { const r = made('span', x.chip ? 'chip' : '', x.s); r.dataset.raw = x.raw; r.dataset.seen = x.s; if (x.chip) { r.contentEditable = 'false'; r.title = plain(x.raw.slice(0, 300)); } e.append(r); continue; }
    const k = made(TAG[x.t]); if (x.t === 'a') { k.dataset.tail = x.tail; k.title = plain(x.tail.slice(2, 300)); } else k.dataset.m = x.m; if (x.t === 'c') put(k, plainly(x.s)); else put(k, x.c); e.append(k);
  }
}
/** the text of an element, letter by letter: a sign that is only shown written out counts as itself */
const bare = e => [...e.childNodes].map(n => n.nodeType === 3 ? n.data : n.nodeType !== 1 ? '' : n.dataset.raw !== undefined && n.textContent === n.dataset.seen ? n.dataset.raw : bare(n)).join('');
const line = s => { const L = s.split('\n'), n = L.length - 1; return n ? L.map((x, i) => i === n ? x.trimStart() : i ? x.trim() : x.trimEnd()).filter((x, i) => x || !i || i === n).join(' ') : s; };      // several lines as one
/** what stands in an element of the page, with the signs of Markdown. careful: signs that somebody typed as signs are written so that they stay signs */
export function written(e, careful = false) {
  let out = ''; for (const n of e.childNodes) {
    if (n.nodeType === 3) { out += careful && parse(n.data).some(x => x.t !== 's') ? n.data.replace(/[\\`*_~[\]<]/g, '\\$&') : n.data; continue; } if (n.nodeType !== 1) continue; const t = n.tagName;
    if (t === 'BR') { if (n.nextSibling) out += '\n'; continue; }
    if (n.dataset.raw !== undefined && n.textContent === n.dataset.seen) { out += n.dataset.raw; continue; }
    const s = t === 'CODE' ? bare(n) : written(n, careful); if (t === 'DIV' || t === 'P') { out += (out ? '\n' : '') + s; continue; }
    const m = t === 'A' ? n.dataset.tail && '[' : n.dataset.m || SIGN[t]; if (!m) { out += s; continue; } if (!s.trim()) { out += s; continue; }
    const w = s.trim(), i = s.indexOf(w), a = s.slice(0, i), z = s.slice(i + w.length); out += t === 'CODE' ? m + s + m : a + m + w + (t === 'A' ? n.dataset.tail : m) + z;      // a sign beside a space would be no sign
  } return out;
}
const seen = e => [...e.childNodes].map(n => n.nodeType === 3 ? n.data : n.nodeType === 1 ? seen(n) : '').join(''), even = s => s.replace(/\s+/g, ' ').trim();

/** a text only to be read */
export function reading(text, toml = false) {
  const box = made('div', 'sheet'); for (const p of split(text.replace(/\r\n/g, '\n'), toml)) { if (p.k === 'gap') continue; const e = shell(p); if (p.k === 'raw') e.append(rawly(p.body)); else put(e.lastChild, p.k === 'field' ? plainly(p.body) : parse(p.body)); box.append(e); } return box;
}
const plainly = s => s.split(/([\u202a-\u202e\u2066-\u2069])/).filter(Boolean).map(x => /^[\u202a-\u202e\u2066-\u2069]$/.test(x) ? parse(x)[0] : { t: 's', s: x });
/** a table as a table, everything else as it is written */
function rawly(s) {
  const L = s.split('\n'); if (!(L.length > 1 && L[0].includes('|') && /^[\s|:-]+$/.test(L[1]) && L[1].includes('-'))) { const e = made('pre'); put(e, plainly(s)); return e; }
  const row = l => l.trim().replace(/^\|/, '').replace(/(^|[^\\])\|$/, '$1').split(/(?<!\\)\|/), w = made('div', 'table'), t = made('table'); [L[0], ...L.slice(2)].slice(0, 300).forEach((l, i) => { const r = made('tr'); for (const c of row(l)) { const d = made(i ? 'td' : 'th'); d.dir = 'auto'; put(d, parse(c.trim())); r.append(d); } t.append(r); }); w.append(t); return w;
}
/** the element of a piece; its text goes into the last child */
function shell(p) {
  const e = made('div', 'bit ' + p.k), body = made('div', 'say'); body.dir = 'auto';
  if (p.k === 'raw') return e; if (p.k === 'head') { body.classList.add('h' + p.n); body.setAttribute('role', 'heading'); body.setAttribute('aria-level', String(p.n)); }
  if (p.deep) e.style.setProperty('--in', String(Math.min(8, Math.ceil(p.deep / 2))));
  if (p.k === 'item') { e.dir = /[\u0590-\u08ff\ufb1d-\ufefc]/.test(/\p{L}/u.exec(p.body)?.[0] || '') ? 'rtl' : 'ltr'; const m = made('span', 'mark', p.tick ? '' : /\d/.test(p.mark) ? p.mark : '•'); if (p.tick) { const c = made('input'); c.type = 'checkbox'; c.checked = /x/i.test(p.tick); c.disabled = true; c.ariaLabel = 'done'; m.append(c); } e.append(m); }
  if (p.k === 'field') e.append(made('b', 'label', p.label.replace(/[_-]/g, ' '))); e.append(body); return e;
}

const SORTS = [['text', 'Text'], ['h1', 'Large heading'], ['h2', 'Heading'], ['h3', 'Small heading'], ['item', 'List'], ['number', 'Numbered list'], ['quote', 'Quote']];
const sort = p => p.k === 'head' ? 'h' + Math.min(3, p.n) : p.k === 'item' ? /\d/.test(p.mark) ? 'number' : 'item' : p.k;
const lead = (s, p) => s === 'text' ? '' : s[0] === 'h' ? '#'.repeat(+s[1]) + ' ' : s === 'quote' ? '> ' : (/^[ \t]*/.exec(p?.k === 'item' ? p.pre : '')[0]) + (s === 'number' ? '1. ' : '- ');

/** {node, bar, text(): the text as it stands now}. change() is called whenever something was written */
export function sheet(text, { toml = false, change = () => { } } = {}) {
  const node = made('div', 'sheet write'), bar = made('div', 'bar'); let P = split(text, toml), cur = null; node.setAttribute('role', 'group');
  const at = e => { const b = e?.nodeType === 1 ? e.closest('.bit') : e?.parentElement?.closest('.bit'); return b && node.contains(b) ? P.find(p => p.e === b) : null; }, body = (p, e = p.e) => e.querySelector('.say');
  function draw(p) {
    const e = shell(p); if (p.k === 'raw' || p.many) { if (p.many) e.lastChild.remove(); const a = made('textarea', p.many ? 'say' : 'say raw'); a.value = p.body; a.spellcheck = !!p.many; a.dir = 'auto'; a.ariaLabel = p.many ? p.label : 'as it is written in the file'; a.rows = Math.min(40, p.body.split('\n').length + (p.many ? 1 : 0)); if (!p.many) a.wrap = 'off'; e.append(a); if (p.k === 'raw' && TURN.test(p.body)) { e.classList.add('turns'); e.append(made('small', '', 'Turning signs stand in here: they show words in another order than the file has them. The file has: ' + p.body.split('\n').filter(l => TURN.test(l)).slice(0, 3).map(l => plain(l.trim().slice(0, 120))).join(' … '))); } }
    else { const b = body(p, e); put(b, p.k === 'field' ? plainly(p.body) : parse(p.body)); b.contentEditable = 'true'; b.spellcheck = true; b.ariaLabel = p.label || SORTS.find(s => s[0] === sort(p))?.[1]; b.setAttribute('role', 'textbox'); p.was = written(b); const c = e.querySelector('.mark input'); if (c) { c.disabled = false; c.addEventListener('change', () => { p.pre = p.pre.replace(/\[[ xX]\]/, c.checked ? '[x]' : '[ ]'); p.tick = c.checked ? '[x]' : '[ ]'; change(); }); } }
    p.e = e; return e;
  }
  /** takes over what was written in a piece. A piece in which nothing was written keeps its source */
  function take(p) {
    if (!p?.e || p.k === 'gap') return; const b = body(p); if (b.tagName === 'TEXTAREA') { p.body = b.value; return; } let w = written(b); if (w === p.was) return; const v = seen(b);
    if (p.k === 'field') w = bare(b); else if (even(shown(parse(w))) !== even(v)) w = written(b, true);
    if (!p.body.includes('\u00a0')) w = w.replace(/\u00a0/g, ' '); p.was = written(b); p.body = p.k === 'head' ? line(w) : w.replace(/\n[ \t]*(?=\n)|\n+$/g, '').replace(/\n[ \t]+/g, '\n');
  }
  const gap = () => ({ k: 'gap', pre: '', body: '', post: '', cont: '' }), close = (a, b) => a && b && a.k !== 'gap' && b.k !== 'gap' && !(a.k === 'item' && b.k === 'item') && !(a.k === 'head') && !(b.k === 'head' && !b.under);
  /** other pieces in the place of one; between two that would run into each other comes an empty line */
  function swap(p, N) {
    const i = P.indexOf(p), before = P[i - 1], after = P[i + 1], L = []; for (const n of N) { if (L.length ? close(L.at(-1), n) || L.at(-1).k === 'head' && n.k !== 'gap' : close(before, n)) L.push(gap()); L.push(n); } if (close(L.at(-1), after)) L.push(gap());
    P.splice(i, 1, ...L); const E = L.filter(n => n.k !== 'gap').map(draw); p.e.replaceWith(...E); if (cur === p) cur = null; change(); return N;
  }
  function focus(p, end = false) { const b = body(p); b.focus(); if (b.tagName === 'TEXTAREA') return; const s = getSelection(), r = document.createRange(); r.selectNodeContents(b); r.collapse(!end); s.removeAllRanges(); s.addRange(r); }
  const fresh = (s, text, p) => { const n = split(lead(s, p) + text)[0]; return n && sort(n) === s && n.k !== 'gap' ? n : s === 'text' || n?.k === 'gap' ? { k: 'text', pre: '', body: text, post: '', cont: '' } : { k: s[0] === 'h' ? 'head' : s === 'quote' ? 'quote' : 'item', pre: lead(s, p), body: text, post: '', cont: s === 'quote' ? '> ' : '', n: +s[1] || undefined, mark: s === 'number' ? '1.' : '-', deep: p?.deep || 0 }; };
  /** the signs of both sides of the place where one writes */
  function halves(p) { const b = body(p), s = getSelection(), r = s.getRangeAt(0).cloneRange(); r.deleteContents(); const A = document.createRange(), B = document.createRange(); A.selectNodeContents(b); A.setEnd(r.startContainer, r.startOffset); B.selectNodeContents(b); B.setStart(r.endContainer, r.endOffset); const w = R => { const d = made('div'); d.append(R.cloneContents()); return written(d).replace(/\u00a0/g, ' '); }; return [w(A), w(B)]; }
  function enter(p) {
    if (p.k === 'field') return; const [a, z] = halves(p), s = sort(p); if (p.k === 'item' && !a.trim() && !z.trim()) { const [n] = swap(p, [fresh('text', '')]); focus(n); return; }                      // an empty point ends the list
    const l = { ...p, body: a.trimEnd(), e: null }, next = p.k === 'head' ? 'text' : s, r = fresh(next, z.trimStart(), p); if (p.k === 'item') { r.pre = p.pre.replace(/\d+/, d => String(+d + 1)).replace(/\[[xX]\]/, '[ ]'); r.mark = p.mark.replace(/\d+/, d => String(+d + 1)); r.cont = p.cont; if (p.tick) r.tick = '[ ]'; }
    l.post = p.under ? p.post : ''; swap(p, [...(p.k === 'text' && l.body ? split(source(l)) : [l]), r]); focus(r);
  }
  /** Backspace at the very beginning: a heading or a point becomes plain text, and a text joins the one before */
  function joined(p) {
    if (p.k === 'field') return false; take(p); if (p.k !== 'text') { const [n] = swap(p, [fresh('text', p.body)]); focus(n); return true; }
    let i = P.indexOf(p) - 1; if (P[i]?.k === 'gap') i--; const q = P[i]; if (!q || ['raw', 'gap', 'field'].includes(q.k)) return false; take(q); const n = seen(body(q)).length, m = { ...q, body: q.body + (q.body && p.body ? ' ' : '') + p.body, e: null }; p.e.remove(); P.splice(i + 1, P.indexOf(p) - i); if (cur === p) cur = null; swap(q, [m]); focus(m); const s = getSelection(); for (let k = 0; k < n; k++) s.modify('move', 'forward', 'character'); return true;
  }
  function become(s) { const p = cur; if (!p || ['raw', 'field'].includes(p.k) || sort(p) === s) return; take(p); const [n] = swap(p, [fresh(s, s[0] === 'h' ? p.body.replace(/\n/g, ' ') : p.body, p)]); focus(n, true); }

  // ---- the bar: what one can do with the piece one writes in
  const key = (label, title, go) => { const b = made('button', 'soft', label); b.type = 'button'; b.title = title; b.ariaLabel = title; b.addEventListener('mousedown', e => e.preventDefault()); b.addEventListener('click', go); return b; };
  const pick = made('select'); pick.ariaLabel = 'What this piece is'; for (const [v, t] of SORTS) { const o = made('option', '', t); o.value = v; pick.append(o); } pick.addEventListener('change', () => become(pick.value));
  const mark = what => { if (cur && !['raw', 'field'].includes(cur.k)) { document.execCommand('styleWithCSS', false, false); document.execCommand(what); change(); } };
  const bold = key('B', 'Bold', () => cur?.k !== 'head' && mark('bold')), soft = key('I', 'Italic', () => mark('italic')), tie = key('Link', 'Make the marked words a link, or change the address of one', () => link()), off = key('Remove', 'Remove this piece', () => { const p = cur; if (!p) return; let i = P.indexOf(p), n = 1; if (P[i + 1]?.k === 'gap' && (!P[i - 1] || P[i - 1].k === 'gap')) n = 2; P.splice(i, n); p.e.remove(); cur = null; state(); change(); }); bold.classList.add('bold'); soft.classList.add('soft-i');
  const row = made('div', 'row'), ask = made('form', 'row'); ask.hidden = true; row.append(pick, bold, soft, tie, off); if (!toml) bar.append(row, ask);
  function state() { const t = !!cur && !['raw', 'field'].includes(cur.k); pick.disabled = !t; if (t) pick.value = sort(cur); bold.disabled = !t || cur.k === 'head'; soft.disabled = tie.disabled = !t; off.disabled = !cur; }
  function link() {
    const p = cur, s = getSelection(); if (!p || !s.rangeCount || !body(p).contains(s.anchorNode)) return; const r = s.getRangeAt(0).cloneRange(), a = (r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement).closest('a'), was = a ? /^\]\(<?([^>\s)]*(?:\([^)]*\))?[^>\s)]*)/.exec(a.dataset.tail)?.[1] ?? '' : '';
    const i = made('input'); i.value = was; i.placeholder = 'https://…'; i.ariaLabel = 'Address of the link'; i.autocapitalize = 'off'; i.spellcheck = false; const ok = made('button', '', a ? 'Change it' : 'Make it a link'); const none = key(a ? 'No link' : 'Cancel', a ? 'Keep the words, take the link away' : 'Leave it as it is', () => { if (a) { a.replaceWith(...a.childNodes); change(); } ask.hidden = true; });
    ask.replaceChildren(i, ok, none); ask.hidden = false; i.focus(); ask.onsubmit = e => {
      e.preventDefault(); const to = i.value.trim(); if (!to) return; const tail = `](${/[\s()<>]/.test(to) ? `<${to.replace(/[<>\n]/g, c => encodeURIComponent(c))}>` : to})`; ask.hidden = true;
      if (a) { a.dataset.tail = tail; a.title = to; } else { const n = made('a'); n.dataset.tail = tail; n.title = to; n.append(r.extractContents()); if (!n.textContent) n.append(document.createTextNode(to)); r.insertNode(n); } change(); body(p).focus();
    };
  }
  node.addEventListener('focusin', e => { const p = at(e.target); if (p === cur) return; if (cur) { take(cur); again(cur); } cur = P.includes(p) ? p : at(e.target); ask.hidden = true; state(); });
  /** a piece in which somebody typed "- " or "# " at the beginning is a list or a heading from now on */
  function again(p) { if (p.k !== 'text' || !P.includes(p)) return; const N = split(source(p)); if (N.length === 1 && N[0].k === 'text' || !p.body.trim()) return; const active = document.activeElement, i = P.indexOf(p); swap(p, N); if (active && node.contains(active) && active !== document.activeElement) active.focus(); return i; }
  node.addEventListener('input', e => { const a = e.target; if (a.tagName === 'TEXTAREA') a.rows = Math.min(40, a.value.split('\n').length + (a.wrap === 'off' ? 0 : 1)); change(); });
  node.addEventListener('beforeinput', e => { const p = at(e.target); if (!p || e.target.tagName === 'TEXTAREA') return; if (/^insert(Paragraph|LineBreak)$/.test(e.inputType)) { e.preventDefault(); enter(p); } else if (/^format(?!Bold|Italic|Remove)/.test(e.inputType) || /^format/.test(e.inputType) && (p.k === 'field' || p.k === 'head' && e.inputType === 'formatBold') || e.inputType === 'insertFromDrop') e.preventDefault(); });
  node.addEventListener('keydown', e => { if (e.key !== 'Backspace' || e.isComposing || e.target.tagName === 'TEXTAREA') return; const p = at(e.target), s = getSelection(); if (!p || !s.isCollapsed) return; const r = document.createRange(); r.selectNodeContents(body(p)); r.setEnd(s.anchorNode, s.anchorOffset); if (!r.toString() && joined(p)) e.preventDefault(); });
  // what is pasted comes as plain text; several lines become pieces of their own
  node.addEventListener('paste', e => {
    const p = at(e.target); if (!p || e.target.tagName === 'TEXTAREA') return; e.preventDefault(); const t = (e.clipboardData?.getData('text/plain') || '').replace(/\r\n?/g, '\n'); if (!t) return;
    if (p.k === 'field' || p.k === 'head' || !t.trim().includes('\n')) { document.execCommand('insertText', false, line(t)); return; }
    const [a, z] = halves(p), N = split(source({ ...p, body: a + t.trim() + z })).filter((n, i, L) => n.k !== 'gap' || i && i < L.length - 1), M = swap(p, N); focus(M.at(-1), true);
  });
  for (const p of P) if (p.k !== 'gap') node.append(draw(p)); let first = null; if (!node.childNodes.length) { first = fresh('text', ''); P = [first, ...P]; node.append(draw(first)); } state();
  return { node, bar, text() { for (const p of P) take(p); return first && P.length < 3 && P[0] === first && !first.body ? text : together(P); } };
}
