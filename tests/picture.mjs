// what a picture file says of itself, before a browser unpacks it
import assert from 'node:assert/strict';
import { measure, redrawn, pictured } from '../map/picture.js';
const B = (...L) => Uint8Array.from(L.flatMap(x => typeof x === 'string' ? [...x].map(c => c.charCodeAt(0)) : x)), be = (n, k) => Array.from({ length: k }, (_, i) => n >>> 8 * (k - 1 - i) & 255);
assert.deepEqual(measure(B(137, 'PNG', 13, 10, 26, 10, be(13, 4), 'IHDR', be(100000, 4), be(90000, 4)), 'png'), [100000, 90000]);
assert.deepEqual(measure(B('GIF89a', 5, 1, 2, 0), 'gif'), [261, 2]);
assert.deepEqual(measure(B(255, 216, 255, 224, be(4, 2), 0, 0, 255, 192, be(17, 2), 8, be(300, 2), be(400, 2)), 'jpeg'), [400, 300]);
assert.deepEqual(measure(B('RIFF', 0, 0, 0, 0, 'WEBPVP8X', be(0, 8), 255, 255, 255, 0, 0, 0), 'webp'), [16777216, 1]);
for (const k of ['png', 'gif', 'webp', 'jpeg']) for (const b of [B(), B('<svg>'), B(255, 216), B(255, 216, 255), new Uint8Array(64).fill(255)]) assert.equal(measure(b, k), null, k);          // and never for ever
// an SVG is written anew from what is allowed; a small reader stands in for the browser's here
const NS = 'http://www.w3.org/2000/svg', tree = t => {
  const top = { childNodes: [] }, S = [top], un = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n));
  for (const [, end, name, attrs, shut, text] of t.matchAll(/<(\/?)([\w:]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>|([^<]+)/g)) {
    if (text !== undefined) { S.at(-1).childNodes.push({ nodeType: 3, data: un(text) }); continue; } if (end) { S.pop(); continue; }
    const A = [...attrs.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, name, value]) => ({ name, value: un(value) })), e = { nodeType: 1, localName: name.split(':').pop(), namespaceURI: name.includes(':') ? 'else' : NS, attributes: A, childNodes: [], getAttribute: n => A.find(a => a.name === n)?.value ?? null, get children() { return this.childNodes.filter(k => k.nodeType === 1); }, get textContent() { return this.childNodes.map(k => k.data ?? k.textContent).join(''); } };
    e.parentNode = S.at(-1); S.at(-1).childNodes.push(e); if (!shut) S.push(e);
  }
  return top.childNodes[0];
}, svg = x => `<svg xmlns="${NS}" viewBox="0 0 40 20">${x}</svg>`, out = x => { const [w, h, f] = redrawn(tree(svg(x))); assert.deepEqual([w, h], [40, 20]); return f(4, 2).replace(/^<svg[^>]*><g>|<\/g><\/svg>$/g, ''); };
assert.equal(out('<title>t</title><x:note a="1"/><script>alert(1)</script><path d="M0 0" onclick="x" stroke-dasharray=".1" fill="red"/>'), '<path d="M0 0" fill="red"></path>');
assert.equal(out('<style>.a, rect { fill: #123; stroke : red } #b{fill:blue!important}</style><rect class="x a" id="b" style="opacity:.5"/>'), '<rect fill="blue" stroke="red" opacity=".5" id="b"></rect>');
assert.equal(out('<text x="1" stroke="red">a &#60;b<tspan>c</tspan></text>'), '<text x="1">a &#60;b<tspan>c</tspan></text>');
assert.equal(out('<linearGradient id="g"><stop offset="0" stop-color="red"/></linearGradient><path fill="url(#g)"/>'), '<linearGradient id="g"><stop offset="0" stop-color="red"></stop></linearGradient><path fill="url(#g)"></path>');
assert(!out('<rect fill="url(https://a.example/x)"/><rect style="f\\69lter:blur(9px);fill:red;x:var(--a)"/>').match(/example|blur|var/));
assert.equal(out('<defs><path id="a" d="M1 1"/></defs><use href="#a" x="3" fill="red"/>'), '<defs><path d="M1 1" id="a"></path></defs><g fill="red"><g transform="translate(3 0)"><path d="M1 1"></path></g></g>');
assert.equal(out('<symbol id="a" viewBox="0 0 10 10"><path d="M1 1"/></symbol><use href="#a" width="20" height="40"/>'), '<g><g transform="translate(0 0) translate(0 10) scale(2) translate(0 0)"><g viewBox="0 0 10 10"><path d="M1 1"></path></g></g></g>');
assert.equal(out('<style>.a .b.c, g.d text { fill: red } .b .a{fill:blue}</style><g class="a"><path class="c b"/></g><path class="b c"/>'), '<g><path fill="red"></path></g><path></path>');
assert.equal(out('<marker id="m" refX="1"><path d="M0 0"/></marker><path d="M0 0H9" marker-end="url(#m)" stroke-dasharray="4 3"/><path d="M0 0H99999" stroke-dasharray="4 3"/>'), '<marker refX="1" id="m"><path d="M0 0"></path></marker><path d="M0 0H9" marker-end="url(#m)" stroke-dasharray="4 3"></path><path d="M0 0H99999"></path>');
for (const t of ['<use href="#a"/>', '<g id="a"><use href="#a"/></g>', '<g id="a">' + '<path/>'.repeat(40) + '</g>' + '<use href="#a"/>'.repeat(90), '<path id="a" d="' + 'M0 0'.repeat(9000) + '"/>' + '<use href="#a"/>'.repeat(9), '<path d="M0 0" marker-mid="url(#m)"/><marker id="m"/>', '<g filter="blur(60px)"/>', '<g style="f&#105;lter:blur(9px)"/>', '<image href="x"/>', '<foreignObject/>', '<g mask="url(#a)"/>', '<style>g:has(g) rect{fill:red}</style>', '<style>@import "x";</style>', '<style>rect{filter/**/:blur(9px)}</style><rect/>', '<rect fill="url(#p)"/><pattern id="p"/>',
  '<g>'.repeat(40) + '</g>'.repeat(40), '<rect/>'.repeat(2000), '<text>' + 'W'.repeat(5000) + '</text>', '<clipPath id="c"><rect/></clipPath>' + '<g clip-path="url(#c)"/>'.repeat(50), '<clipPath id="c"><text>W</text></clipPath>', '<clipPath id="c" clip-path="url(#c)"><path clip-path="url(#c)"/></clipPath>']) assert.throws(() => out(t), /^Error: A picture that is not drawn/, t.slice(0, 60));
// a plain colour behind the whole drawing is painted, below everything; inside a drawing it paints nothing; a picture or a gradient there is still refused
const root = (attrs, x = '<path/>') => redrawn(tree(`<svg xmlns="${NS}" viewBox="0 0 40 20" ${attrs}>${x}</svg>`))[2](4, 2), laid = (attrs, x) => /fill="none"[^>]*><rect[^>]* fill="([^"]*)"><\/rect><\/g><path/.exec(root(attrs, x))?.[1];
assert.equal(laid('style="width:100%;height:auto;display:block;background:#fff"'), '#fff'); assert.equal(laid('style="background:red;background-color:rgb(1 2 3 / 50%)"'), 'rgb(1 2 3 / 50%)');
assert.equal(laid('', '<style>svg{background:#eee}</style><path/>'), '#eee'); for (const a of ['', 'style="background:none"', 'style="background:transparent"', 'background="red"']) assert(!root(a).includes('<rect'), a);
assert.equal(out('<path style="background:#fff;background-color:red;fill:red"/>'), '<path fill="red"></path>');
for (const v of ['url(#a)', 'url(https://a.example/x)', '#fff url(#a)', 'url(#a);background-color:#fff', 'linear-gradient(red,blue)', 'var(--a)']) for (const f of [v => root(`style="background:${v}"`), v => out(`<path style="background:${v}"/>`)]) assert.throws(() => f(v), /^Error: A picture that is not drawn/, v);
assert(pictured('a/B.PNG', 9) && !pictured('a.png', 0) && !pictured('a.svg', 1e6) && !pictured('a.txt', 9) && !pictured('png', 9));
console.log('ok');
