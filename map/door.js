// The door for ways of drawing that come from a library, our own ones included: their code runs locked in (lock.html), gets one box as plain data, and gives back marks. What comes out is checked here as if a stranger had sent it.
import { got, RENEWED } from './net.js';
const MOST = 1e5, WIDEST = 2e4, COLOURS = { black: '#16161a', grey: '#4a4a55', good: '#0b6b3a', bad: '#a02018', white: '#ffffff', line: '#9aa0ad' };
let frame = null, count = 0; const waiting = new Map();
function lock() {
  return frame ??= new Promise((yes, no) => {
    const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts'); f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1; f.style.display = 'none'; f.src = new URL('lock.html', import.meta.url).href; const late = setTimeout(() => { frame = null; f.remove(); got(f.src).then(r => r.ok, () => true).then(there => no(new Error(there ? 'the locked frame did not open' : RENEWED))); }, 8000);
    addEventListener('message', e => { if (e.source !== f.contentWindow || !e.data) return; if (e.data.open) { clearTimeout(late); yes(f.contentWindow); return; } const w = waiting.get(e.data.id); if (w) { waiting.delete(e.data.id); w(e.data); } });
    document.body.append(f);
  });
}
/** one way of drawing for several boxes, within one limit of time for all of them: [figure | {bad: why}] */
export async function drawn(code, boxes, ms = 3000) {
  let w; try { w = await lock(); } catch (x) { return boxes.map(() => ({ bad: x.message })); }
  const id = ++count, d = await new Promise(yes => { waiting.set(id, yes); w.postMessage({ id, code, boxes, ms }, '*'); setTimeout(() => { if (waiting.delete(id)) yes({ got: [], why: 'gave no answer' }); }, ms + 4000); }); let got = null; try { got = d.got && JSON.parse(d.got); } catch { d.why = 'gave no answer that can be read'; }
  return boxes.map((b, i) => { const g = Array.isArray(got) ? got[i] : null; if (!g || g.bad) return { bad: String(g?.bad || d.why || 'gave no answer').slice(0, 200) }; try { return checked(g.out, b); } catch (x) { return { bad: x.message }; } });
}
const num = (v, what, least = -MOST) => { if (typeof v !== 'number' || !Number.isFinite(v) || v < least || v > MOST) throw new Error(`gave no usable number for ${what}`); return v; };
const colour = (c, or) => typeof c !== 'string' ? or : Object.hasOwn(COLOURS, c) ? COLOURS[c] : (/^#[0-9a-f]{6}$/i.test(c) ? c : or);
let away = 0;                                              // how many things elsewhere the box that is being checked points at
const leads = m => Number.isInteger(m.to) && m.to >= 0 && m.to < away ? { to: m.to } : {};
function mark(m) {
  const x = num(m?.x, 'x'), y = num(m.y, 'y'), ink = colour(m.ink);
  if (m.k === 'text') { if (!Array.isArray(m.L) || m.L.length > 2000) throw new Error('gave a text without lines'); return { k: 'text', x, y, w: num(m.w, 'a width', 0), h: num(m.h, 'a height', 0), px: Math.max(4, Math.min(80, num(m.px, 'a size', 0))), L: m.L.map(l => String(l).slice(0, 2000)), ink: ink || COLOURS.black, bold: !!m.bold }; }
  if (m.k === 'box') return { k: 'box', x, y, w: num(m.w, 'a width', 0), h: num(m.h, 'a height', 0), fill: typeof m.fill === 'number' ? Math.max(0, Math.min(1, m.fill)) : m.fill === 'white' || m.fill === 'ink' ? m.fill : undefined, line: colour(m.line), thick: m.thick === undefined ? 1 : num(m.thick, 'a line', 0), round: m.round === undefined ? 0 : num(m.round, 'a corner', 0), ...leads(m) };
  if (m.k === 'line') return { k: 'line', x, y, x2: num(m.x2, 'x2'), y2: num(m.y2, 'y2'), ink, thick: m.thick === undefined ? 1.6 : num(m.thick, 'a line', 0), arrow: !!m.arrow, dashed: !!m.dashed };
  if (m.k === 'dot') return { k: 'dot', x, y, r: num(m.r, 'a dot', 0), ink }; if (m.k === 'tick') return { k: 'tick', x, y, s: num(m.s, 'a tick', 0), on: !!m.on, ...(typeof m.shows === 'string' && m.shows && m.shows.length <= 100 && m.to === undefined ? { shows: m.shows } : {}), ...leads(m) };      // what lies elsewhere is never changed from here
  throw new Error(`gave a mark this map doesn't know: "${String(m.k).slice(0, 20)}"`);
}
const marks = L => { if (L === undefined) return []; if (!Array.isArray(L) || L.length > 20000) throw new Error('gave no list of marks'); return L.map(mark); };
function checked(o, b) {
  if (!o || typeof o !== 'object') throw new Error('gave nothing'); away = b.away_n; const w = num(o.w, 'its width', 0), h = num(o.h, 'its height', 0); if (w > WIDEST || h > WIDEST) throw new Error('made itself larger than a map can show'); const M = marks(o.marks), P = [], seen = new Set();
  for (const q of o.inside || []) {
    const i = b.inside[q?.i]; if (!i || seen.has(q.i)) throw new Error('placed a box that isn’t there, or one twice'); seen.add(q.i); const head = q.head ? { h: num(q.head.h, 'a head', 1), marks: marks(q.head.marks) } : null, p = { i: q.i, x: num(q.x, 'x', 0), y: num(q.y, 'y', 0), w: q.w === undefined ? i.w : num(q.w, 'a width', 1), h: q.h === undefined ? head ? head.h + i.rest : i.h : num(q.h, 'a height', 1), head };
    if (p.w < (head ? i.need : i.w) - .5 || p.h < (head ? head.h + i.rest : i.h) - .5) throw new Error(`gave "${i.name}" less room than it needs`); if (p.x + p.w > w + 1 || p.y + p.h > h + 1) throw new Error(`placed "${i.name}" outside`);
    for (const r of P) if (p.x < r.x + r.w - .5 && r.x < p.x + p.w - .5 && p.y < r.y + r.h - .5 && r.y < p.y + p.h - .5) throw new Error(`placed "${i.name}" over another box`); P.push(p);
  }
  for (const m of M) if (m.x < -20 || m.y < -20 || m.x + (m.w || 0) > w + 20 || m.y + (m.h || 0) > h + 20) throw new Error('drew outside of its box');      // nobody draws over what belongs to others
  const front = o.front ? { w: Math.min(60, num(o.front.w, 'its front', 0)), marks: marks(o.front.marks) } : null; return { w, h, marks: M, inside: P, front };
}
