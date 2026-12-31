// A picture file as a picture. The file may come from anybody: it is only ever decoded by the browser, never put into the page as markup, and never asked to be larger than a page can bear.
import { ending } from './code.js';
const MOST = 6e6, SVG = 5e4, PIXELS = 3e7, SIDE = 360, SHARP = 1.5e6, LONG = 2400, TYPE = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml' };
export const pictured = (p, size) => !!TYPE[ending(p)] && size > 0 && size <= (ending(p) === 'svg' ? SVG : MOST);

/** [width, height] as the first bytes say, before anything is unpacked: a small file can hold a picture of ten thousand million points. null: not what its name says */
export function measure(b, kind) {
  const v = new DataView(b.buffer, b.byteOffset, b.length), at = (i, s) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0));
  try {
    if (kind === 'png') return at(1, 'PNG') && at(12, 'IHDR') ? [v.getUint32(16), v.getUint32(20)] : null;
    if (kind === 'gif') return at(0, 'GIF8') ? [v.getUint16(6, true), v.getUint16(8, true)] : null;
    if (kind === 'webp') {
      if (!at(0, 'RIFF') || !at(8, 'WEBP')) return null; if (at(12, 'VP8X')) return [1 + b[24] + b[25] * 256 + b[26] * 65536, 1 + b[27] + b[28] * 256 + b[29] * 65536];
      if (at(12, 'VP8L')) { const n = v.getUint32(21, true); return [(n & 16383) + 1, (n >>> 14 & 16383) + 1]; } return at(12, 'VP8 ') ? [v.getUint16(26, true) & 16383, v.getUint16(28, true) & 16383] : null;
    }
    if (b[0] !== 255 || b[1] !== 216) return null;
    for (let i = 2; ;) { if (b[i] !== 255) return null; const m = b[i + 1]; if (m === 255) { i++; continue; } if (m >= 192 && m <= 207 && ![196, 200, 204].includes(m)) return [v.getUint16(i + 7), v.getUint16(i + 5)]; i += 2 + v.getUint16(i + 2); }
  } catch { return null; }
}
// An SVG is a small program for drawing. It is read as a tree, never put into the page, and drawn anew from what is allowed here: shapes, words, plain colours. What only carries notes is dropped.
// Something that would look different without a part we don't know (a filter, a mask, a copy of another piece) is not drawn at all: a wrong picture is worse than none
const NS = 'http://www.w3.org/2000/svg', set = s => new Set(s.split(' ')), MANY = { parts: 1500, written: 3000, size: 2e5, deep: 30, letters: 4000, clips: 20, ends: 300, dashes: 60, rules: 300 };
const SHAPES = set('path rect circle ellipse line polyline polygon'), PARTS = new Set([...SHAPES, ...set('svg g defs a text tspan linearGradient radialGradient stop clipPath marker')]), COPIES = set('image foreignObject switch textPath');
const PLACE = set('d points x y x1 y1 x2 y2 dx dy cx cy r rx ry fx fy width height viewBox transform offset gradientUnits gradientTransform clipPathUnits markerWidth markerHeight markerUnits refX refY orient rotate textLength lengthAdjust');
const LOOK = set('fill stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit fill-rule clip-rule fill-opacity stroke-opacity opacity stop-color stop-opacity color display visibility font-size font-family font-weight font-style text-anchor dominant-baseline letter-spacing');
const ELSE = /^(filter|mask|mix-blend-mode|backdrop-filter|marker|marker-mid|clip|mask-image|background|background-image|content)$/, PAINT = /^url\(\s*["']?#([\w.:-]{1,99})["']?\s*\)$/, PLAIN = /^[\w\s#%.,()+'"-]*$/;
const BARE = /^(|none|normal|auto|transparent|initial|inherit|unset|revert)$/i, GROUND = /^(#[0-9a-f]{3,8}|[a-z]+|(rgb|hsl)a?\([\w\s.,%/+-]{1,60}\))$/i;      // no background; one plain colour as background
const no = () => { throw new Error('A picture that is not drawn here: it repeats, moves or filters something, or is too big a drawing.'); };
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '');

/** the root of a parsed SVG → [width, height, its inside written anew], or an error */
export function redrawn(root) {
  if (root?.localName !== 'svg' || root.namespaceURI !== NS) throw new Error('Not a picture, although it is called one.');
  const all = [], rules = [], ids = new Map(), kind = id => ids.get(id)?.localName, count = { letters: 0, clips: 0, ends: 0, dashes: 0, written: 0, size: 0 }, more = (what, n = 1) => { if ((count[what] += n) > MANY[what]) no(); };
  const own = e => e.namespaceURI === NS, look = (e, deep) => { for (const k of e.children) if (own(k)) { if (deep > MANY.deep || all.push(k) > MANY.parts) no(); const id = k.getAttribute('id'); if (id) ids.set(id, k); look(k, deep + 1); } };
  look(root, 1);
  const says = t => t.split(';').map(x => { const i = x.indexOf(':'); return [x.slice(0, i).trim().toLowerCase(), x.slice(i + 1).replace(/!\s*important\s*$/i, '').trim()]; }).filter(x => x[0]);
  // <style>: names of elements, .classes and #ids, also one inside the other. A rule that says more could mean anything
  for (const e of all) if (e.localName === 'style') for (const m of e.textContent.replace(/\/\*[^]*?\*\//g, '').replace(/<!--|-->/g, '').split('}')) {
    const [who, what, rest] = m.split('{'); if (!m.trim()) continue; if (what === undefined || rest !== undefined) no();
    for (const w of who.split(',').map(x => x.trim())) {
      if (w === '*' || w === ':root') continue; const L = w.split(/\s+/).map(x => /^(?:[\w-]+|(?=[.#]))(?:[.#][\w-]+)*$/.test(x) ? x.match(/[.#]?[\w-]+/g) : no()); if (L.length > 4 || rules.length >= MANY.rules) no();
      rules.push([L.flat().reduce((n, x) => n + (x[0] === '#' ? 100 : x[0] === '.' ? 10 : 1), 0), L, says(what)]);
    }
  }
  rules.sort((a, b) => a[0] - b[0]);
  const is = (e, L) => L.every(x => x[0] === '.' ? (e.cls ??= (e.getAttribute('class') || '').split(/\s+/)).includes(x.slice(1)) : x[0] === '#' ? e.getAttribute('id') === x.slice(1) : e.localName === x);
  const meant = (e, L) => { if (!is(e, L[L.length - 1])) return false; let i = L.length - 2; for (let u = e; i >= 0 && u !== root;) { u = u.parentNode; if (!u?.getAttribute) return false; if (is(u, L[i])) i--; } return i < 0; };
  const far = t => (t.match(/\d+(\.\d+)?(e\+?\d+)?/gi) || []).some(x => Number(x) > 4000);
  let ground = '';                                       // the colour behind the whole drawing
  const write = (e, inClip, copies = 0) => {
    const n = e.localName; if (COPIES.has(n)) no();
    if (n === 'use') {                                                                                 // a piece that is drawn again: written out as often as it is used, so it counts as often
      const to = ids.get((e.getAttribute('href') || e.getAttribute('xlink:href') || '').replace(/^#/, '')); if (!to || copies > 3 || inClip || !(SHAPES.has(to.localName) || ['g', 'text', 'use'].includes(to.localName) || to.localName === 'symbol')) no();
      const num = k => { const v = e.getAttribute(k) || '0'; return /^-?[\d.]+(e-?\d+)?(px)?$/i.test(v) ? parseFloat(v) : no(); }, [open, , shut] = part(e, 'g', false, copies); let fit = '';
      const V = (to.localName === 'symbol' && to.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number); if (V.length === 4) { const w = num('width'), h = num('height'), k = Math.min(w / V[2], h / V[3]); if (!(k > 0) || !Number.isFinite(k) || !V.every(Number.isFinite)) no(); fit = ` translate(${(w - V[2] * k) / 2} ${(h - V[3] * k) / 2}) scale(${k}) translate(${-V[0]} ${-V[1]})`; }
      return `${open.replace(/ (x|y|width|height|id)="[^"]*"/g, '')}<g transform="translate(${num('x')} ${num('y')})${fit}">${to.localName === 'symbol' ? part(to, 'g', false, copies + 1).join('') : write(to, false, copies + 1)}</g>${shut}`;
    }
    if (!PARTS.has(n)) return '';                      // <title>, <metadata>, <script>, <filter>, <animate>: nothing of itself
    if (inClip && !SHAPES.has(n)) no(); return part(e, n, inClip, copies).join('');
  };
  const part = (e, n, inClip, copies) => {
    if (inClip) more('clips', .2); more('written');
    const A = new Map(), L = new Map(), id = e.getAttribute('id'), put = (k, v) => { if (k !== 'background-color') L.set(k, v); else { const had = L.get('background') || ''; if (BARE.test(had) || GROUND.test(had)) L.set('background', v); } };       // a colour doesn't take away the picture that lies on it
    for (const { name, value } of e.attributes) { if (PLACE.has(name)) A.set(name, value); else if (!name.startsWith('background')) L.set(name, value.trim()); }      // only a style can give a background
    for (const [, w, S] of rules) if (meant(e, w)) for (const [k, v] of S) put(k, v);
    for (const [k, v] of says(L.get('style') || '')) put(k, v);
    const F = /^(?:(italic|oblique|normal)\s+)?(?:(bold|bolder|lighter|\d{3}|normal)\s+)?([\d.]+(?:px|pt|em|rem|%)?)(?:\/[\d.\w%]+)?\s+([^/]+)$/.exec(L.get('font') || ''); if (F) ['font-style', 'font-weight', 'font-size', 'font-family'].forEach((k, i) => { if (F[i + 1] && !L.has(k)) L.set(k, F[i + 1]); });
    for (const [k, v] of L) {
      if (k === 'background' && (BARE.test(v) || GROUND.test(v))) { if (e === root && !BARE.test(v)) ground = v; continue; }           // inside a drawing the browser paints none
      if (ELSE.test(k) && !/^(none|normal|auto|)$/.test(v)) no(); const to = PAINT.exec(v);
      if (k === 'clip-path' && v !== 'none') { if (!to || inClip || kind(to[1]) !== 'clipPath') no(); more('clips'); A.set(k, `url(#${to[1]})`); }
      else if ((k === 'marker-start' || k === 'marker-end') && v !== 'none') { if (!to || inClip || kind(to[1]) !== 'marker') no(); more('ends'); A.set(k, `url(#${to[1]})`); }
      else if (k === 'stroke-dasharray') { const D = v.split(/[\s,]+/).map(parseFloat), G = [...A.values()].join(' '); if (D.every(x => x >= 3) && G.length < 250 && !far(G) && count.dashes < MANY.dashes) { count.dashes++; A.set(k, D.join(' ')); } }       // fine dashes on a long line are millions of strokes: it stays a whole line then
      else if (!LOOK.has(k)) continue;
      else if ((k === 'fill' || k === 'stroke') && to) { if (!/^(linear|radial)Gradient$/.test(kind(to[1]) || '')) no(); A.set(k, `url(#${to[1]})`); }
      else if (v.length < 300 && PLAIN.test(v) && !/url|var|env|attr/i.test(v)) A.set(k, v);
    }
    if (id && !copies && /^[\w.:-]{1,99}$/.test(id)) A.set('id', id);
    if (n.endsWith('Gradient')) { const h = e.getAttribute('href') || e.getAttribute('xlink:href'); if (h) { if (!/^#[\w.:-]{1,99}$/.test(h)) no(); A.set('href', h); } }
    let inside = ''; const words = n === 'text' || n === 'tspan';
    if (n !== 'g' || e.localName !== 'use') for (const k of e.childNodes) { if (k.nodeType === 1) { if (own(k) && n !== 'stop') inside += write(k, inClip || n === 'clipPath' || n === 'marker', copies); } else if (words && (k.nodeType === 3 || k.nodeType === 4)) { more('letters', k.data.length); inside += esc(k.data); } }
    if (words) A.delete('stroke');                                                                     // the outline of letters is dear, and hardly anybody's meaning
    const open = `<${n}${[...A].map(([k, v]) => ` ${k}="${esc(v)}"`).join('')}>`; more('size', open.length); return [open, inside, `</${n}>`];
  };
  const size = k => { const v = root.getAttribute(k) || ''; return /^\s*[\d.]+(px|pt|mm|cm|in|em|)\s*$/.test(v) ? parseFloat(v) : 0; }, V = (root.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number), box = V.length === 4 && V.every(Number.isFinite) && V[2] > 0 && V[3] > 0 ? V : null;
  const w = size('width') || box?.[2] || 300, h = size('height') || box?.[3] || 200, inside = write(root, false).replace(/^<svg[^>]*>/, g => '<g' + g.slice(4).replace(/ (x|y|width|height|viewBox|transform)="[^"]*"/g, '') ).replace(/<\/svg>$/, '</g>');
  const [x, y, bw, bh] = box || [0, 0, w, h], wide = Math.max(w, h) / Math.min(w / bw, h / bh), paper = ground && `<g fill="none" fill-opacity="1" stroke="none"><rect x="${x - wide}" y="${y - wide}" width="${bw + 2 * wide}" height="${bh + 2 * wide}" fill="${esc(ground)}"></rect></g>`;      // also beside a drawing that has another shape than its frame; what is no colour paints nothing
  return [w, h, (W, H) => `<svg xmlns="${NS}" width="${W}" height="${H}" viewBox="${[x, y, bw, bh].join(' ')}">${paper ? inside.replace(/^<g[^>]*>/, g => g + paper) : inside}</svg>`];
}

const fit = (w, h) => { const k = Math.min(1, SIDE / Math.max(w, h)); return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]; };
let one = Promise.resolve(), spent = 0, whose = '';        // drawings come one after the other; when a map's drawings have held the page for three seconds in all, the rest stay sentences
/** another project begins: its drawings have their own three seconds */
export function anew(project) { if (project !== whose) { whose = project; spent = 0; } }
async function turn(f) {
  let done; const before = one; one = new Promise(f => done = f); await before; if (spent > 3000) { done(); throw new Error('A picture that is not drawn here: the drawings of this map are slow.'); } const start = performance.now();
  try { return await f(); } finally { spent += Math.max(0, performance.now() - start - 60); done(); }
}
/** a drawing, k times its own size → [canvas, milliseconds that its points took] */
async function points(svg, w, h, k) {
  const c = document.createElement('canvas'), from = new Image(); [c.width, c.height] = [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))];
  from.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(c.width, c.height)); await from.decode(); const t = performance.now(), g = c.getContext('2d'); g.drawImage(from, 0, 0, c.width, c.height); g.getImageData(0, 0, 1, 1); return [c, performance.now() - t];
}
/** bytes → a canvas of SIDE points at most, or an error that says why not. A drawing has no points of its own: its canvas brings sharp(), which draws it again large enough to read its words, unless that would take long */
export async function picture(b, p) {
  const kind = ending(p), c = document.createElement('canvas'); let from;
  if (kind === 'svg') return turn(async () => {
    const t = new TextDecoder('utf-8', { fatal: true }).decode(b); if (/<!ENTITY|<!DOCTYPE[^>]*\[/i.test(t)) no();              // words that stand for words can grow without end while they are read
    const [w, h, svg] = redrawn(new DOMParser().parseFromString(t, 'image/svg+xml').documentElement), k = SIDE / Math.max(w, h), [c, took] = await points(svg, w, h, k), more = Math.min(LONG / Math.max(w, h), Math.sqrt(SHARP / (w * h)));
    if (took * (more / k) ** 2 < 1000) c.sharp = () => turn(async () => (await points(svg, w, h, more))[0]); return c;
  });
  const m = measure(b, kind === 'jpg' ? 'jpeg' : kind); if (!m || !m[0] || !m[1]) throw new Error('Not a picture, although it is called one.'); if (m[0] * m[1] > PIXELS) throw new Error(`A picture of ${m[0]} × ${m[1]} points: too big to be drawn here.`);
  from = await createImageBitmap(new Blob([b], { type: TYPE[kind] })); [c.width, c.height] = fit(from.width, from.height);
  c.getContext('2d').drawImage(from, 0, 0, c.width, c.height); from.close?.(); return c;
}
