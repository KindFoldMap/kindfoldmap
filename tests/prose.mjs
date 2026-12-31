// A text cut into pieces and put together again is the same text, letter by letter; and what one sees of a piece is what stands in it
import assert from 'node:assert/strict'; import { execFileSync } from 'child_process'; import fs from 'fs'; import { split, together, parse, signs, shown } from '../map/prose.js'; import { toml } from '../map/toml.js';
const kinds = (t, x) => split(t, x).map(p => p.k).join(' '), same = (t, x, n) => { assert.equal(together(split(t, x)), t, n); if (!x) for (const p of split(t)) if (!['raw', 'gap', 'field'].includes(p.k)) assert.equal(signs(parse(p.body)), p.body, n); };
assert.equal(kinds('---\na: 1\n---\n# Title #\n\nOne\ntwo **bold**.\n- a\n- [x] b\n  more\n\n1. n\n> said\n> so\n\n```js\n# no\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\nUnder\n===\n***\n'), 'raw head gap text item item gap item quote gap raw gap raw gap head raw gap');
const P = split('- [x] b\n  more\n   * deep\n'); assert.deepEqual([P[0].body, P[0].tick, P[0].cont, P[1].deep], ['b\nmore', '[x]', '  ', 3]); assert.equal(split('## Two ##')[0].body, 'Two'); assert.equal(split('ein\n1984. war\n').length, 2);       // a year at the start of a line is no list
assert.deepEqual(split('a\n').map(p => p.k), ['text', 'gap']); for (const t of ['', '\n', 'a', 'a\n\n\n', '\n\na', '#', '- ', '-', '> ', '```', '---', '---\n', '\ta', '    code\n    more', 'a|b\n-|-\n', 'שלום **עולם**\n\n- אחת\n', 'a\n---\nb', '=\n=', '[x]: http://a\n', '1. a\n1. b']) same(t, false, JSON.stringify(t));
// signs inside
const see = s => shown(parse(s)), T = s => parse(s).map(x => x.t).join('');
assert.equal(see('**bold** and *soft* `x*y*` [a **b**](http://x/(y) "t") ~~no~~ \\*'), 'bold and soft x*y* a b no *'); assert.equal(T('snake_case_name 2 * 3 * 4 ** a'), 's'); assert.equal(see('***both***'), 'both'); assert.equal(parse('**a *b***')[0].c[1].t, 'i'); assert.equal(T('![pic](a.png)<br><https://a.b>'), 'rrr'); assert.equal(see('a\u202eb'), 'a⟨202E⟩b'); assert.equal(T('[a][b] [c]'), 'as');
// a .toml file: its texts are fields, the rest is as it was
const F = 'is = "part"\nname = "The \\"map\\""  # why\nneeds = ["a", "b"]\nwhy = """\nOne\nTwo \\\\ x"""\n\n[draw]\ncolour = \'#fff\'\nL = [\n  "x",\n]\n'; same(F, true); assert.equal(kinds(F, true), 'field field raw field gap raw gap'); assert.equal(split(F, true)[1].body, 'The "map"');
const G = split(F, true); G[1].body = 'a "b" \\ c\u0001'; G[3].body = 'x """ y"'; const D = toml(together(G)); assert.equal(D.name, G[1].body); assert.equal(D.why, G[3].body); assert.deepEqual(D.draw.L, ['x']);
for (const t of ['a = """x', "a = '''\nx = \"1\"\n'''\nb = \"2\"", 'a = """\\\n  x"""', 'a = "\\u00e9"', 'a = """"q""""', 'a = "x" b']) same(t, true, t); assert.equal(split("a = '''\nx = \"1\"\n'''\nb = \"2\"", true).filter(p => p.k === 'field').length, 1);
// chance: any mixture of signs comes back as it was
let seed = 7; const some = n => (seed = seed * 48271 % 2147483647) % n, S = ['*', '**', '_', '`', '``', '[', ']', '(', ')', '](x)', '\\', '<', '>', '~~', ' ', '\n', '\n\n', '# ', '- ', '> ', '1. ', 'a', 'שלום', '|', '---', '===', '```', '\t', '"', '"""', '= ', 'k = "', '!['];
for (let i = 0; i < 20000; i++) { const t = Array.from({ length: 1 + some(14) }, () => S[some(S.length)]).join(''); same(t, false, JSON.stringify(t)); same(t, true, JSON.stringify(t)); assert.equal(signs(parse(t)), t, JSON.stringify(t)); }
// every text of this repository
const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(f => /\.(md|toml)$/.test(f)); let n = 0; for (const f of files) if (fs.existsSync(f)) { same(fs.readFileSync(f, 'utf8'), f.endsWith('.toml'), f); n++; } assert.ok(n > 50, 'files ' + n);
// a line made to hold the page up: many spaces, many signs
const sp = ' '.repeat(59000); for (const [t, x] of [['# a' + sp + 'b'], ['# a ' + '#'.repeat(59000) + 'b'], ['# a' + ' #'.repeat(30000) + 'b'], ['a|b\n-' + sp + 'x|'], ['a|b\n' + sp + '-|'], ['a|b\n' + '-|'.repeat(30000) + 'x'], ['*' + ' *'.repeat(30000) + 'x'], ['a = """x"""\n'.repeat(15000), true]]) { const t1 = Date.now(); assert.equal(together(split(t, x)), t); assert.ok(Date.now() - t1 < 1500, 'slow: ' + t.slice(0, 9) + ' ' + (Date.now() - t1)); }
assert.equal(split('# a #  ')[0].post, ' #  '); assert.equal(split('# #')[0].body, '#'); assert.equal(split('# a#')[0].body, 'a#');
// a turning sign is written out wherever a word is shown, also in code
assert.equal(see('`a\u202eb` [c\u2066](x) \u202e'), 'a⟨202E⟩b c⟨2066⟩ ⟨202E⟩');
const long = 'word *a '.repeat(20000), t0 = Date.now(); same(long); same('['.repeat(3000)); same('`a'.repeat(5000)); assert.ok(Date.now() - t0 < 8000, 'slow: ' + (Date.now() - t0)); if (process.argv[2]) console.log('ms', Date.now() - t0);
