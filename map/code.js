// What is found in a text without running anything: classes and functions, first sentences, imports, links to other files.
// Found by the look of the lines, not by a compiler: good for a map, not a proof.

const N = '([A-Za-z_$][\\w$]*)', LANGS = {
  python: { ends: 'py pyi pyw', rx: [[/^(\s*)class\s+(\w+)/, 'class'], [/^(\s*)(?:async\s+)?def\s+(\w+)/, 'function']] },
  javascript: { ends: 'js mjs cjs jsx ts tsx mts cts vue svelte astro', rx: [[RegExp(`^(\\s*)(?:export\\s+)?(?:default\\s+)?(?:declare\\s+)?(?:abstract\\s+)?(?:class|interface|enum|namespace)\\s+${N}`), 'class'], [RegExp(`^(\\s*)(?:export\\s+)?(?:default\\s+)?(?:async\\s+)?function\\s*\\*?\\s*${N}`), 'function'],
    [RegExp(`^(\\s*)(?:export\\s+)?(?:const|let|var)\\s+${N}\\s*(?::[^=]+)?=\\s*(?:async\\s*)?(?:function\\b|\\([^()]*\\)\\s*(?::[^=]+)?=>|[\\w$]+\\s*=>)`), 'function'], [RegExp(`^(\\s+)(?:(?:public|private|protected|static|async|readonly|override|get|set)\\s+)*[*#]?${N}\\s*(?:<[^>]*>)?\\([^;]*\\)\\s*(?::\\s*[^={;]+)?\\{`), 'function']] },
  go: { ends: 'go', rx: [[/^()type\s+(\w+)\s+(?:struct|interface)\b/, 'class'], [/^()func\s+(?:\([^)]*\)\s*)?(\w+)/, 'function']] },
  rust: { ends: 'rs', rx: [[/^(\s*)(?:pub(?:\([^)]*\))?\s+)?(?:struct|enum|trait|union|mod)\s+(\w+)[^;]*$/, 'class'], [/^(\s*)impl(?:<[^>]*>)?\s+(?:[\w:<>, ']+\s+for\s+)?(\w+)/, 'class'], [/^(\s*)(?:pub(?:\([^)]*\))?\s+)?(?:const\s+|async\s+|unsafe\s+|extern\s+"[^"]*"\s+)*fn\s+(\w+)/, 'function']] },
  java: { ends: 'java kt kts cs scala swift dart', rx: [[/^(\s*)(?:@\w+\s+)*(?:(?:public|private|protected|internal|open|final|abstract|sealed|static|data|partial|export)\s+)*(?:class|interface|enum|record|object|struct|protocol|trait|extension|actor)\s+(\w+)/, 'class'], [/^(\s*)(?:(?:public|private|protected|internal|open|final|override|suspend|static|inline|mutating)\s+)*(?:fun|func|def)\s+(?:<[^>]*>\s*)?(?:\w+\.)?(\w+)/, 'function'],
    [/^(\s+)(?:(?:public|private|protected|internal|final|abstract|static|override|virtual|async|synchronized)\s+)+[\w<>\[\],.? ]+?\s+(\w+)\s*\([^;]*$/, 'function']] },
  c: { ends: 'c h cc cpp cxx hpp hh m mm ino', rx: [[/^(\s*)(?:typedef\s+)?(?:class|struct|enum(?:\s+class)?|union|namespace)\s+(\w+)[^;()]*$/, 'class'], [/^()(?!return|else|if|for|while|switch|typedef|using|#)[A-Za-z_][\w:<>*&,\s]*?[\s*&]([A-Za-z_~][\w:~]*)\s*\([^;]*$/, 'function']] },
  ruby: { ends: 'rb rake', rx: [[/^(\s*)(?:class|module)\s+([\w:]+)/, 'class'], [/^(\s*)def\s+([\w.?!=]+)/, 'function']] },
  php: { ends: 'php', rx: [[/^(\s*)(?:abstract\s+|final\s+)*(?:class|interface|trait|enum)\s+(\w+)/, 'class'], [/^(\s*)(?:(?:public|private|protected|static|final|abstract)\s+)*function\s+&?(\w+)/, 'function']] },
  shell: { ends: 'sh bash zsh', rx: [[/^(\s*)(?:function\s+)?([\w-]+)\s*\(\)\s*\{?/, 'function']] },
  lua: { ends: 'lua', rx: [[/^(\s*)(?:local\s+)?function\s+([\w.:]+)/, 'function']] },
  elixir: { ends: 'ex exs', rx: [[/^(\s*)defmodule\s+([\w.]+)/, 'class'], [/^(\s*)defp?\s+(\w+[?!]?)/, 'function']] }
};
const BY = new Map(Object.entries(LANGS).flatMap(([n, l]) => l.ends.split(' ').map(e => [e, n]))), WORDS = new Set('if for while switch catch return else do try with new typeof await function constructor_ super'.split(' '));
const DEAD = new Set('png jpg jpeg gif webp ico bmp tif tiff avif heic psd pdf zip gz tgz bz2 xz 7z rar jar war class so dylib dll exe bin dat db sqlite sqlite3 woff woff2 ttf otf eot mp3 mp4 m4a wav ogg opus flac mov avi mkv webm pyc o a lib onnx pt pth safetensors gguf parquet npy npz pkl wasm xlsx xls docx doc pptx ppt keystore'.split(' '));

export const ending = p => { const f = p.slice(p.lastIndexOf('/') + 1), i = f.lastIndexOf('.'); return i > 0 ? f.slice(i + 1).toLowerCase() : ''; };
export const language = p => BY.get(ending(p)) || '';
export const readable = p => !DEAD.has(ending(p));
export const isMarkdown = p => ['md', 'markdown', 'mdx'].includes(ending(p));

/** the first sentence of a text, short enough for a box */
export function sentence(s) {
  s = s.replace(/\s+/g, ' ').trim(); const m = /^.*?[.!?](?=\s+["“(]?[A-ZÀ-Þ0-9]|\s*$)/.exec(s); if (m && m[0].length > 15) s = m[0];
  return s.length > 240 ? s.slice(0, 239).replace(/\s+\S*$/, '') + ' …' : s;
}

/** the first plain sentence of a Markdown text: no heading, badge, table, list or code */
export function firstOf(md) {
  const t = md.slice(0, 20000).replace(/^\ufeff?---\n[\s\S]*?\n---\n/, '').replace(/<!--[\s\S]*?-->/g, '').replace(/^(```|~~~)[\s\S]*?^\1.*$/gm, '').replace(/^.+\n(=+|-{3,})[ \t]*$/gm, '');
  for (const b of t.split(/\n[ \t]*\n/).slice(0, 80)) {
    const L = b.slice(0, 1500).split('\n').filter(l => !/^\s*(#|\||!\[|\[!|\[[^\]]+\]:|[-*+] |\d+[.)] |```|:::|=|\.\. |:\w+:|import |export )/.test(l) && !/^\s{4}/.test(l)).join(' ')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[([^\]]*)\]\[[^\]]*\]/g, '$1').replace(/<[^>]+>/g, ' ').replace(/^\s*>\s?/, '').replace(/`([^`<]+) ?<[^>]*>`_+/g, '$1').replace(/\*\*|__|`/g, '').replace(/&nbsp;/g, ' ').trim();
    if (/\p{L}{2,}\P{L}+\p{L}+\P{L}+\p{L}+/u.test(L)) return sentence(L);
  }
  return '';
}

/** what the head comment or docstring of these lines says */
export function headOf(lines, lang) {
  let i = 0; while (i < lines.length && (/^\s*$/.test(lines[i]) || /^#!/.test(lines[i]) || /^\s*(#\s*-\*-|<\?php|"use strict"|'use strict')/.test(lines[i]))) i++;
  const t = lines.slice(i, i + 40).join('\n'); let m;
  if (lang === 'python' && (m = /^\s*[rRuUbB]*("""|''')([\s\S]*?)(?:\1|$)/.exec(t))) return sentence(m[2].split(/\n\s*\n/)[0]);
  if (m = /^\s*\/\*+([\s\S]*?)(?:\*\/|$)/.exec(t)) return legal(m[1].replace(/^\s*\*+ ?/gm, ''));
  if (m = /^(?:[ \t]*(?:\/\/+!?|#+|--+|;+)(?!\[).*\n?)+/.exec(t)) return legal(m[0].replace(/^[ \t]*(?:\/\/+!?|#+|--+|;+) ?/gm, ''));
  return '';
}
const legal = s => { const L = s.split(/\n\s*\n/).map(b => b.split(/\n\s*@/)[0].trim()).filter(b => b && !/copyright|licen[sc]e|spdx|eslint|prettier|all rights|^module dependencies/i.test(b)); return L.length && /\p{L}{2,}/u.test(L[0]) ? sentence(L[0]) : ''; };

const OPEN = /^\s*(?:export\s+)?(?:default\s+)?(?:const|let|var)\s.*=\s*(?:async\s*)?(?:<[^()]*>\s*)?\($/;
/** const f = ( … ) => with one parameter in each line: the same in one line, without what stands between the brackets. Any other line as it is */
function drawn_together(lines, i) {
  const l = lines[i].trimEnd(); if (!OPEN.test(l)) return l; let deep = 1, all = l.replace(/<[^()]*>\s*\($/, '(') + ')';
  for (let j = i + 1; j < lines.length && j < i + 60; j++) for (let c = 0; c < lines[j].length; c++) {
    if (lines[j][c] === '(') deep++; else if (lines[j][c] === ')' && !--deep) { all += lines[j].slice(c + 1); for (let k = j + 1; !all.includes('=>') && k <= j + 12 && k < lines.length && /^\s*[)\w:|&{}<>[\],;'"]/.test(lines[k]) && /\)\s*:/.test(all); k++) all += ' ' + lines[k].trim(); return all.length > 600 ? l : all; }
  }
  return l;
}
/** classes and functions with what lies inside them: [{kind, name, from, to, says, kids}], lines counted from 0 */
export function pieces(text, path) {
  const lang = language(path); if (!lang) return [];
  const lines = text.split('\n'), rx = LANGS[lang].rx, dead = lang === 'python' ? inText(lines) : new Set(), wide = l => l.match(/^\s*/)[0].replace(/\t/g, '    ').length;
  if (lines.length > 40000) return [];
  const all = [], stack = [], close = to => { const p = stack.pop(); while (to > p.from && !lines[to].trim()) to--; p.to = to; };
  lines.forEach((l, i) => {
    if (dead.has(i) || !l.trim() || l.length > 600) return;
    const w = wide(l), whole = lang === 'javascript' ? drawn_together(lines, i) : l;
    while (stack.length && w <= stack[stack.length - 1].w && !(w === stack[stack.length - 1].w && /^\s*(?:[)}\]{]|end\b|\)?\s*->)/.test(l))) close(i - 1);
    for (const [r, kind] of rx) {
      const m = r.exec(whole); if (!m || WORDS.has(m[2])) continue;
      const up = stack[stack.length - 1]; if (up && up.kind === 'function' && kind === 'function' && lang !== 'python') return;            // helpers inside a function stay in its text
      const p = { kind, name: m[2], from: i, to: i, w, kids: [], says: '', bases: kind === 'class' ? basesOf(l, m[2], lang) : [] }; (up ? up.kids : all).push(p); stack.push(p); break;
    }
  });
  while (stack.length) close(lines.length - 1);
  const say = p => {
    if (lang === 'python') { let j = p.from; while (j < p.to && !/:\s*(?:#.*)?$/.test(lines[j])) j++; p.says = headOf(lines.slice(j + 1, Math.min(p.to + 1, j + 30)), lang); }
    if (!p.says) { let j = p.from; while (j > 0 && /^\s*(\/\/|\*|\/\*|#(?!\s*(include|define|if|end|pragma))|--|@)/.test(lines[j - 1]) && p.from - j < 40) j--; if (j < p.from) p.says = headOf(lines.slice(j, p.from).filter(l => !/^\s*(@|#\[)/.test(l)), ''); }
    p.kids.forEach(say);
  };
  all.forEach(say); return all;
}
const LEAD = /^\s*(\/\/|\*|\/\*|#(?!\s*(include|define|if|end|pragma))|--|@)/, ONLY_ENDS = /^[\s(){}\[\];,]*(end)?[\s;]*$/;
/** the pieces with the lines around them, in the order of the file: what belongs to no class and no function is a piece, too. A comment right above a piece goes with it; a line that only closes something is left out */
export function around(kids, lines, from, to) {
  if (!kids.length) return [];
  const o = [], rest = (a, b) => { while (a <= b && !lines[a].trim()) a++; while (b >= a && !lines[b].trim()) b--; if (a <= b && !lines.slice(a, b + 1).every(l => l.length < 200 && ONLY_ENDS.test(l))) o.push({ kind: 'lines', name: 'around them', from: a, to: b, says: '', kids: [], bases: [] }); };
  let at = from; for (const k of kids) { let a = k.from; while (a > at && LEAD.test(lines[a - 1])) a--; rest(at, a - 1); o.push({ ...k, from: Math.max(a, at) }); at = Math.max(at, k.to + 1); }
  rest(at, to); return o;
}
function basesOf(l, name, lang) {                           // the names after "class X(" or "extends", as they are written
  const rest = l.slice(l.indexOf(name) + name.length), m = lang === 'python' ? /^\s*(?:\[[^\]]*\])?\(([^)]*)/.exec(rest) : lang === 'ruby' ? /^\s*<\s*([\w:]+)/.exec(rest) : lang === 'c' ? /^(?:\s*final)?\s*:(?!:)([^{]*)/.exec(rest) : ['javascript', 'java', 'php'].includes(lang) ? /\b(?:extends|implements)\s+([^{]*)/.exec(rest) || lang === 'java' && /^[^:{]*:([^{]*)/.exec(rest) : null;
  return m ? [...new Set(m[1].replace(/<[^>]*>|\([^)]*\)?/g, '').split(/,|\b(?:implements|extends|with|public|private|protected|virtual)\b/).filter(x => !x.includes('=')).map(x => x.trim()).filter(x => /^[A-Za-z_][\w.:]*$/.test(x)))] : [];
}
function inText(lines) {                                    // lines of Python that lie inside a long text
  const o = new Set(); let q = null;
  lines.forEach((l, i) => {
    if (q) o.add(i); const rx = l.length > 2000 ? /"""|'''/g : /"""|'''|(?<q>["'])(?:\\.|(?!\k<q>)[^\\])*\k<q>|#.*/g;
    for (let at = 0; ;) { if (q) { const e = l.indexOf(q, at); if (e < 0) return; q = null; at = e + 3; } rx.lastIndex = at; const m = rx.exec(l); if (!m) return; at = rx.lastIndex; if (m[0] === '"""' || m[0] === "'''") q = m[0]; }      // within a long text only its own end counts: an apostrophe there opens nothing
  });
  return o;
}

/** what comes with Python itself. "test" is left out: many projects have a folder of that name */
const PYTHONS = new Set(('__future__ abc aifc annotationlib antigravity argparse array ast asynchat asyncio asyncore atexit audioop base64 bdb binascii bisect builtins bz2 cProfile calendar cgi cgitb chunk cmath cmd code codecs codeop collections colorsys '
  + 'compileall compression concurrent configparser contextlib contextvars copy copyreg crypt csv ctypes curses dataclasses datetime dbm decimal difflib dis distutils doctest email encodings ensurepip enum errno faulthandler fcntl '
  + 'filecmp fileinput fnmatch fractions ftplib functools gc genericpath getopt getpass gettext glob graphlib grp gzip hashlib heapq hmac html http idlelib imaplib imghdr imp importlib inspect io ipaddress itertools json keyword '
  + 'lib2to3 linecache locale logging lzma mailbox mailcap marshal math mimetypes mmap modulefinder msilib msvcrt multiprocessing netrc nis nntplib nt ntpath nturl2path numbers opcode operator optparse os ossaudiodev pathlib pdb pickle '
  + 'pickletools pipes pkgutil platform plistlib poplib posix posixpath pprint profile pstats pty pwd py_compile pyclbr pydoc pydoc_data pyexpat queue quopri random re readline reprlib resource rlcompleter runpy sched secrets select '
  + 'selectors shelve shlex shutil signal site smtpd smtplib sndhdr socket socketserver spwd sqlite3 sre_compile sre_constants sre_parse ssl stat statistics string stringprep struct subprocess sunau symtable sys sysconfig syslog '
  + 'tabnanny tarfile telnetlib tempfile termios textwrap this threading time timeit tkinter token tokenize tomllib trace traceback tracemalloc tty turtle turtledemo types typing unicodedata unittest urllib uu uuid venv warnings wave '
  + 'weakref webbrowser winreg winsound wsgiref xdrlib xml xmlrpc zipapp zipfile zipimport zlib zoneinfo').split(' '));
/** the files of this repository that a code file uses; there = path → true if it is a file here, ends(x) = files whose path ends with /x; far(name) = the paths a name that is no path may stand for (packages.js) */
export function imports(text, path, there, ends, far = () => []) {
  const lang = language(path) || (/\.mdx$/i.test(path) ? 'javascript' : ''), dir = path.split('/').slice(0, -1), o = new Set(), all = rx => [...text.matchAll(rx)];
  const at = (base, rel) => { const L = [...base]; for (const x of rel.split('/')) { if (x === '..') { if (!L.length) return null; L.pop(); } else if (x && x !== '.') L.push(x); } return L.join('/'); };
  const first = L => { const f = L.find(x => x && there(x)); if (f && f !== path) o.add(f); return !!f; };
  if (lang === 'python') {
    if (/"""|\'\'\'/.test(text)) { const L = text.split('\n'), dead = inText(L); text = L.map((l, i) => dead.has(i) ? '' : l).join('\n'); }      // an example in a long text is no import
    const mod = (base, name) => { const p = at(base, name.replace(/\./g, '/')); return p === null ? [] : [p + '.py', p + '/__init__.py', p + '.pyi']; }, whole_of = d => there(d + '/__init__.py');
    // a name without a dot before it is looked for where Python looks: in the folders that hold packages, never inside a package. So "types" in click/core.py is Python's own, not click/types.py
    const root = d => !d || /(^|\/)(src|lib|python)$/.test(d) || ['pyproject.toml', 'setup.py', 'setup.cfg'].some(f => there(`${d}/${f}`)), like = d => { const B = d.split('/'); let i = 0; while (i < B.length && B[i] === dir[i]) i++; return i; };
    const find = name => {
      if (PYTHONS.has(name.split('.')[0])) return false; for (let i = dir.length; i >= 0; i--) if (!i || !whole_of(dir.slice(0, i).join('/'))) if (first(mod(dir.slice(0, i), name))) return true;
      const p = name.replace(/\./g, '/'), L = [p + '.py', p + '/__init__.py'].flatMap(x => ends(x).map(f => [f, f.slice(0, Math.max(0, f.length - x.length - 1))])).filter(([, d]) => !d || !whole_of(d)), R = L.filter(([, d]) => root(d)), S = (R.length ? R : name.includes('.') ? L : []).map(([f, d]) => [like(d), f]).sort((a, b) => b[0] - a[0]);
      return S.length > 0 && (S.length < 2 || S[0][0] > S[1][0]) && first([S[0][1]]);      // of several only the nearest one, and none where two are as near
    };
    for (const m of all(/^[ \t]*import[ \t]+([^\n#;]+)/gm)) for (const x of m[1].split(',')) { let n = x.trim().split(/\s+as\s+/)[0]; if (!/^[\w.]+$/.test(n)) continue; while (!find(n) && n.includes('.')) n = n.slice(0, n.lastIndexOf('.')); }
    for (const m of all(/^[ \t]*from[ \t]+(\.*)([\w.]*)[ \t]+import[ \t]+(\([^()]{0,8000}\)|[^\n#;]+)/gm)) {
      const names = m[3].replace(/[()]|#.*/g, ' ').split(',').map(x => x.trim().split(/\s+/)[0]).filter(x => /^\w+$/.test(x)), base = m[1] ? dir.slice(0, dir.length - m[1].length + 1) : null; if (m[1].length - 1 > dir.length) continue;
      let whole = false; for (const n of names) { const q = m[2] ? m[2] + '.' + n : n; if (base ? !first(mod(base, q)) : !find(q)) whole = true; }
      if (whole || !names.length) { if (!base) find(m[2]); else if (m[2]) first(mod(base, m[2])); else first([[...base, '__init__.py'].join('/')]); }
    }
  } else if (lang === 'javascript') {
    const file = p => { const b = p.replace(/\.(m|c)?jsx?$/, ''); return first([p, ...['.ts', '.tsx', '.js', '.jsx', '.mjs', '.mts', '.vue', '.svelte', '.astro', '.json'].flatMap(e => [p + e, b + e]), ...['ts', 'tsx', 'js', 'jsx', 'mjs'].map(e => (p ? p + '/' : '') + 'index.' + e)]); };
    for (const m of all(/(?:\bfrom|\bimport|\brequire\s*\(|\bimport\s*\()\s*(["'`])([^"'`\n\s]{1,300})\1/g)) {
      const x = m[2].split(/[?#]/)[0]; if (/^\.{1,2}(\/|$)/.test(x)) { const p = at(dir, x); if (p !== null) file(p); } else if (x) far(x).some(file);
    }
  } else if (lang === 'c') { for (const m of all(/^[ \t]*#\s*(?:include|import)\s*"([^"\n]+)"/gm)) { if (!first([at(dir, m[1])])) { const L = ends(m[1]); if (L.length === 1) first(L); } } }
  else if (lang === 'java') { for (const m of all(/^[ \t]*import\s+(?:static\s+)?([\w.]+)/gm)) { let p = m[1].replace(/\./g, '/'); for (let n = 0; n < 2 && p.includes('/'); n++, p = p.slice(0, p.lastIndexOf('/'))) { const L = ends(p + '.' + ending(path)); if (L.length === 1) { first(L); break; } } } }
  else if (lang === 'rust') { const f = path.split('/').pop(), base = ['mod.rs', 'lib.rs', 'main.rs'].includes(f) ? dir : [...dir, f.replace(/\.rs$/, '')]; for (const m of all(/^[ \t]*(?:pub(?:\([^)]*\))?\s+)?mod\s+(\w+)\s*;/gm)) first([[...base, m[1] + '.rs'].join('/'), [...base, m[1], 'mod.rs'].join('/')]); }
  else if (lang === 'ruby') { for (const m of all(/^[ \t]*require_relative\s+["']([^"'\n]+)["']/gm)) first([at(dir, m[1]) + '.rb', at(dir, m[1])]); }
  else if (lang === 'php') { for (const m of all(/\b(?:require|include)(?:_once)?\b[^;\n]{0,200}?["']\/?([\w./-]+\.php)["']/g)) first([at(dir, m[1])]); }
  else if (lang === 'shell') { for (const m of all(/^[ \t]*(?:source|\.|bash|sh)\s+["']?(?:\$\{?\w+\}?\/)?([\w./-]+)/gm)) first([at(dir, m[1]), m[1]]); }
  return [...o];
}

/** the files and folders here that a Markdown text links to */
export function mentions(text, path, there, ends = () => []) {
  const dir = path.split('/').slice(0, -1), o = new Set();
  for (const m of text.replace(/^[ \t]{0,40}(```|~~~)[\s\S]*?^[ \t]{0,40}\1.*$/gm, '').matchAll(/\]\(\s{0,9}<?([^)\s>]{1,500})>?(?:\s{1,9}["'(][^)]{0,300})?\)|^\[[^\]]{1,300}\]:[ \t]{0,9}(\S{1,500})|(?:href|src)="([^"]{1,500})"/gm)) {
    let u = (m[1] || m[2] || m[3]).split(/[?#]/)[0]; if (!u || /^[a-z][\w+.-]*:|^\/\//i.test(u)) continue;
    try { u = decodeURIComponent(u); } catch { continue; }
    const L = u[0] === '/' ? [] : [...dir]; let out = false; for (const x of u.split('/')) { if (x === '..') { if (!L.length) out = true; L.pop(); } else if (x && x !== '.') L.push(x); }
    const p = L.join('/'); if (out) continue; if (there(p)) { if (p !== path) o.add(p); continue; }
    if (u[0] === '/' && L.length > 1) { const P = ['.md', '.mdx', '/index.md', '/index.mdx'].flatMap(e => ends(p + e)); if (P.length === 1 && P[0] !== path) o.add(P[0]); }      // an address on the website that is made from these files: only where one file alone can be meant
  }
  return [...o];
}

/** the files and folders whose path is written out in a text, in a script, a workflow, a setting: only where it exists here, and only with a / in it */
export function names(text, path, there) {
  const dir = path.includes('/') ? path.slice(0, path.lastIndexOf('/') + 1) : '', o = new Set();
  for (const m of text.slice(0, 400000).matchAll(/[\w.@+\/:-]+/g)) {                     // whole words, and only then a look inside: a long one costs no more than its length
    if (m[0].length > 1000 || !m[0].includes('/') || m[0].includes('//')) continue;                                     // // stands in a web address
    for (const u of m[0].split(':')) {
      const p = u.replace(/^(?:\.?\/)+/, '').replace(/[./]+$/, ''); if (!p.includes('/')) continue;
      for (const q of [p, dir + p]) if (q !== path && there(q)) { o.add(q); break; }
    }
  }
  return [...o];
}

const dirs = p => p.split('/').slice(0, -1), PLAIN = new Set('src lib libs js ts test tests spec specs __tests__ unit integration main java app packages pkg internal'.split(' '));
/** the file that a test is about, by the name every test runner uses: test_x.py, x.test.js, x_test.go, XTest.java. Only if exactly one fits, and
    something besides the name speaks for it: it lies in the same folder, the test uses it, or both lie in folders of one name */
export function tested(path, ends, uses) {
  const f = path.slice(path.lastIndexOf('/') + 1), e = ending(path), b = f.slice(0, f.length - e.length - 1), m = /^test[_-](.+)$/i.exec(b) || /^(.+?)[._-](?:test|tests|spec)$/i.exec(b) || /^(.+)(?:Tests?|Spec)$/.exec(b) || /^Test(.+)$/.exec(b);
  if (!m || !language(path)) return null;
  const L = [...new Set([e, ...(language(path) === 'javascript' ? ['js', 'ts', 'jsx', 'tsx', 'mjs', 'vue', 'svelte'] : [])])].flatMap(x => ends(`${m[1]}.${x}`)).filter(p => p !== path && (dirs(p).join('/') === dirs(path).join('/') || uses.has(p) || dirs(p).some(x => !PLAIN.has(x) && dirs(path).includes(x)))); if (L.length < 2) return L[0] || null;
  const A = path.split('/'), near = p => { const B = p.split('/'); let i = 0; while (i < B.length && A[i] === B[i]) i++; return i; }, S = L.map(p => [near(p), p]).sort((a, b) => b[0] - a[0]); return S[0][0] > S[1][0] ? S[0][1] : null;
}

const BESIDE = /(^|\/)(tests?|__tests__|specs?|testing|test[-_]?data|fixtures?|__snapshots__|__mocks__|mocks|locales?|translations?|i18n|l10n|vendor|vendored|third[-_]party|dist|examples?|benchmarks?)(\/|$)|(^|\/)test_[^/]*$|[._-](test|tests|spec|stories|min)\.\w+$/i;
/** 1 for a test, a translation, an example or somebody else's code: a project needs them, but nobody looks for them first. 0 for what it is made of */
export const beside = path => +BESIDE.test(path.split('#')[0]);
