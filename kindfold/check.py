"""Says every broken promise: what a form asks for and a concept does not keep, with the file and the field."""
import difflib, os, re, tomllib
from . import built, home
from .home import HOME, plain_file
from .read import DOES, SHAPE, TAKEN, listed, load, shaped, toml
from .uses import NAME, near

SHOWS = ('text', 'list', 'count', 'pairs', 'files', 'table', 'bars', 'code', 'hidden')
TOGETHER = ('cable', 'apart')              # how several lines lie: side by side as one cable, or each by itself
AS, LINES, KIDS, FACES = ('box', 'row', 'steps', 'chip', 'hidden'), ('arrow', 'line', 'dashed', 'way', 'none'), ('down', 'right', 'bag', 'list', 'flow', 'grid'), ('idea', 'design', 'code')
FORMS = ('kind', 'link', 'view', 'shape', 'technology')
EVERYWHERE = {'is', 'name', 'version', 'order', 'draw'}            # what every concept may say
EMPTY = (None, '', [], {})
REMARK = 'remark'                                       # worth a look, but no broken promise
HOLES = {'name', 'kind', 'fields', 'links', 'text', 'inside'}


def file_of(c): return c.file or (c.path if c.found else os.path.join(c.path, 'about.toml'))


def a(kind): return f'{"an" if kind[:1] in "aeiou" else "a"} {kind}'


def several(w, name, c):
    *up, key = name.split('/')
    return len([k for k in w.by.get(key, []) if k is not c and w._under(k, up)]) > 1


def fits(value, show):
    """what is wrong with the shape of a value, or None"""
    if show == 'pairs' and not isinstance(value, dict): return 'is drawn as pairs, so it has to be a table: name = "text"'
    if show == 'files' and not isinstance(value, dict): return 'is drawn as files, so it has to be a table: file = "text"'
    if show in ('list', 'table') and not isinstance(value, list): return f'is drawn as a {show}, so it has to be a list'
    if show == 'bars' and not (isinstance(value, list) and all(isinstance(r, dict) and all(isinstance(r.get(x), (int, float)) for x in ('from', 'to')) and r['from'] <= r['to'] for r in value)): return 'is drawn as bars, so each row needs numbers: from, to'
    if show == 'count' and not isinstance(value, (list, dict)): return 'is counted, so it has to be a list'


def misspelt(rows):
    """(row, its field, the field meant) where one row says twise and lacks the twice that every other row has"""
    for i, row in enumerate(rows, 1):
        others = [r for r in rows if r is not row]
        if not others or not all(isinstance(r, dict) for r in rows): return
        for x in row:
            m = difflib.get_close_matches(x, [y for y in others[0] if y not in row and all(y in r for r in others)], 1, 0.7)
            if m and not any(x in r for r in others) and (len(rows) > 2 or i == 2): yield i, x, m[0]


def unknown(w, name, among, what='form'):
    """why a name means nothing here: it stands in two libraries, the list leaves it out, it lies in a folder that isn't on the list, or it is misspelt"""
    n, W = str(name), w.words; s = f'no {what} is called "{n}"'
    if W.several(n): return f'"{n}" comes from {" and from ".join(W.several(n))}: write {" or ".join(f"{x}:{n}" for x in W.several(n))}, or take it from one alone'
    if n in among: return s                                                              # there, but of another sort
    if W.left_out(n): return s + f'; {" and ".join(W.left_out(n))} has one, but the list in the first about.toml doesn’t take it'
    at = lying(w).get(n.rpartition(':')[2])
    if at and ':' not in n: return s + f'; one lies in {at[0]}/forms, but {at[0]} isn’t on the list ([uses] in the first about.toml)'
    if ':' in n and n.split(':')[0] not in W.first.uses and n.split(':')[0] not in W.absent: return s + f'; no library is called "{n.split(":")[0]}" on the list{near(n.split(":")[0], W.first.uses)}'
    return s + (near(n, among) or (f'; perhaps it comes from {" or ".join(W.absent)}, which could not be read' if W.absent else ''))


def lying(w):
    """{form: [folders]}: forms in a folder further down, which count only where they stand on a list"""
    if not hasattr(w, 'lying'):
        w.lying = {}
        for p, dirs, files in os.walk(w.folder):
            dirs[:] = sorted(d for d in dirs if not d.startswith('.')); at = os.path.relpath(p, w.folder)
            for q in home.forms(p) if at != '.' else ():
                for f in os.listdir(q):
                    if f.endswith('.toml'): w.lying.setdefault(f[:-5], []).append(at.replace(os.sep, '/'))
    return w.lying


def libraries(w):
    """a folder with forms/ in it can be a library: what its about.toml gives has to lie there, and what lies there can be given"""
    for c in w.all():
        if c.found or c.repo is not None or c.path.endswith('.toml'): continue
        f = file_of(c); has = home.forms(os.path.join(w.folder, c.path)); g = c.data.get('gives')
        if isinstance(c.data.get('uses'), dict) and c.up is not None and not has: yield f, 'uses', 'counts only in the first about.toml, and in that of a library', REMARK
        if not has or not isinstance(g, list): continue
        L = {x[:-5] for at in has for x in os.listdir(at) if x.endswith('.toml') and plain_file(os.path.join(at, x))}
        for x in g:
            if not isinstance(x, str) or not NAME.fullmatch(x): yield f, 'gives', 'is a list of names of forms'
            elif x not in L: yield f, 'gives', f'there is no forms/{x}.toml{near(x, L)}'
        for x in sorted(L - {y for y in g if isinstance(y, str)}): yield f, 'gives', f'leaves out "{x}", so nobody who uses this library sees forms/{x}.toml', REMARK


def said(w, kind, data):
    """what a box of this kind says, held against its form: (field, what is wrong)"""
    k = w.kinds[kind]; fields = k.get('fields', {})
    for m in k.get('must', []):
        if data.get(m) in EMPTY: yield m, f'{a(kind)} must say it: {fields.get(m, {}).get("says", "")}'.rstrip(': ')
    for n, v in data.items():
        if n in EVERYWHERE or n in w.links or n in ('uses', 'gives') and n not in fields and isinstance(v, (dict, list)): continue     # a list of libraries, a list of forms: see libraries()
        if n not in fields and (':' in n or w.words.several(n) or w.words.left_out(n)): yield n, unknown(w, n, w.links, 'link'); continue
        if n not in fields and n in k.get('must', []): continue
        if n not in fields: yield n, f'the form {kind} knows no such field{near(n, [*fields, *w.links])}', REMARK; continue
        bad = fits(v, fields[n].get('show', 'text'))
        if bad: yield n, bad
        for i, x, y in misspelt(v) if fields[n].get('show') == 'table' and not bad else (): yield f'{n}.{x}', f'stands only in row {i}; is "{y}" meant, as in the others?', REMARK
        may = fields[n].get('one_of')
        if may and v not in may: yield n, f'"{v}" is none of: {", ".join(map(str, may))}'


def untappable(k, data):
    """where a tap on the map would delete what somebody wrote, so it does nothing: (field, which line to call what). The map says the same in the card, see map/does.js"""
    D = [s for s in k.get('does', {}).values() if bool(s.get('flips')) != bool(s.get('sets'))]
    for n in dict.fromkeys(s['flips'] for s in D if s.get('flips')):
        if data.get(n) in EMPTY or isinstance(data[n], bool): continue
        S = list(dict.fromkeys(s['sets'] for s in D if s.get('sets') and s['sets'] != n)); to = S[0] if len(S) == 1 else None
        yield n, f'says more than yes, so a tap on the map doesn’t change it: {f"move that into the line {to}" if to and data.get(to) not in EMPTY else f"call that line {to}" if to else "give that line another name"}, and add a line {n} = true'


def concepts(w):
    for c in w.all():
        if c.repo is not None: continue                     # another repository: check it by itself
        f, k = file_of(c), w.kinds.get(c.kind)
        if c.up is not None and not c.file and not c.found: continue                       # a folder on the way to a hidden description says nothing, and need not
        if k is None:
            yield f, 'is', unknown(w, c.kind, w.kinds); continue
        if c.up is not None:
            holds = w.kinds.get(c.up.kind, {}).get('holds')
            if holds is not None and not c.found and not w.is_a(c.kind, holds): yield f, 'is', f'{a(c.up.kind)} holds only {", ".join(holds) or "nothing"}, and this {c.kind} lies in one ({c.up.path or "the first folder"})'
        if c.found: continue
        opens = c.data.get('draw', {}).get('opens')
        if opens is not None and not (isinstance(opens, str) and opens in w.views): yield f, 'draw.opens', unknown(w, opens, w.views, 'view')
        lie = c.data.get('draw', {}).get('together')
        if lie is not None and lie not in TOGETHER: yield f, 'draw.together', f'"{lie}" is none of: {", ".join(TOGETHER)}'
        shape = c.data.get('draw', {}).get('shape')
        if shape is not None and shape not in w.shapes: yield f, 'draw.shape', unknown(w, shape, w.shapes, 'shape')
        if c.up is None and not c.data: yield 'about.toml', '', 'is missing: the first folder doesn’t say what the whole is', REMARK; continue
        for n, x, *soft in said(w, c.kind, c.data): yield f, n, x, *soft
        for n, x in untappable(k, c.data): yield f, n, x, REMARK
        crooked = set()
        for n in w.links:
            v = c.data.get(n, [])
            if any(not isinstance(x, str) and not (isinstance(x, dict) and isinstance(x.get('to'), str)) for x in (v if isinstance(v, list) else [v])):
                crooked.add(n); yield f, n, 'is a link: a name, {to = "name", says = "..."}, or a list of these'
        if crooked: continue
        for n, l in w.links.items():
            for x in listed(c.data.get(n)):
                for y in x if isinstance(x, dict) else ():
                    if y == 'built_for' and not (isinstance(x[y], str) and x[y].strip()): yield f, f'{n}.{y}', 'has to be text, in quotes: a version, a tag or a commit, such as "1.2"'
                    if y not in ('to', 'says', 'built_for', *l.get('fields', {}), *w.links): yield f, f'{n}.{y}', f'the form {n} knows no such field{near(y, [*l.get("fields", {}), *w.links])}', REMARK
        for n, l, x, z, _ in w.ends(c):
            if z is not None and z.repo is not None: continue                             # see across()
            p = w.page(x, c)
            if p:
                if p[2]: yield f, n, f'"{x}" {p[2]}'
                continue
            if z is None and '//' in x and not w.outside(x): yield f, n, f'"{x}" is no name: write owner/repository//name, or ../repository//name, without a version'; continue
            if z is None: yield f, n, f'"{x}" stands more than once; write parent/{x}' if several(w, x, c) else f'nothing is called "{x}"{near(x, w.by)}'
            elif not w.is_a(z.kind, l.get('to')): yield f, n, f'"{x}" is {a(z.kind)}; {n} may point only at {", ".join(l["to"])}'


def across(w):
    """the links that leave the repository, in here and in each repository inside: tested where the other one is on this computer, in here or beside it"""
    others = built.Others(w); lies = others.lies
    away = {}
    for own, o, at in list(others.seen.values()):
        for c in o.all():
            if c.repo is not None: continue
            for n, _, x, z, s in o.ends(c):
                f = at + file_of(c); want = s.get('built_for')
                if z is not None and isinstance(want, str) and want.strip():
                    r = others.built(o, c, x, z, want)
                    if not r[1]: yield f, n, f'"{x}": {built.told(want, r)}', REMARK
                if z is None or z.repo is None: continue
                repo, name = o.outside(x); there = lies(repo)
                if there is None: away.setdefault(repo, (f, n, x)); continue
                if not name: continue
                *up, key = name.split('/'); L = [k for k in there.by.get(key, []) if there._under(k, up)]
                if len(L) != 1: yield f, n, f'"{x}" stands more than once in {repo}; write parent/{key} behind the //' if L else f'nothing in {repo} is called "{name}"{near(name, there.by)}'
    for repo, (f, n, x) in away.items(): yield f, n, f'"{x}" leads into {repo}, which is not on this computer beside or inside this one, so nobody looked whether it is there', REMARK


def forms(w):
    def known(names, among, f, field, what):
        for x in names if isinstance(names, list) else [names]:
            if x not in among: yield f, field, unknown(w, x, among, what)
    def drawn(d, f, **may):
        for n, words in may.items():
            if n in d and d[n] not in words: yield f, 'draw.' + n, f'"{d[n]}" is none of: {", ".join(words)}'
    for n in w.own:                                         # those of a library are its own matter: check the library
        d = w.forms[n]; f = w.form(n + '.toml'); i = d.get('is')
        if i not in FORMS: yield f, 'is', 'a form is a kind, a link, a view, a shape or a technology'; continue
        if i == 'view':
            if not d.get('asks'): yield f, 'asks', 'a view must ask something'
            if not isinstance(d.get('words', []), list): yield f, 'words', 'is a list of words'
            for x in ('of', 'shows'): yield from known(d.get(x, []), w.kinds, f, x, 'kind')
            for x in ('back', 'lines'): yield from known(d.get(x, []), w.links, f, x, 'link')
            continue
        if not d.get('says'): yield f, 'says', f'a {i} must say what it means'
        if i == 'shape':
            if not plain_file(os.path.join(w.folder, w.form(n + '.js'))): yield f, '', f'a shape is drawn by its code, and there is no forms/{n}.js'
            continue
        if i == 'link':
            yield from known(d.get('to', []), w.kinds, f, 'to', 'kind'); yield from drawn(d.get('draw', {}), f, line=LINES, together=TOGETHER); continue
        if 'like' in d: yield from known(d['like'], w.kinds, f, 'like', 'kind')
        yield from known(d.get('holds', []), w.kinds, f, 'holds', 'kind')
        if 'face' in d and d['face'] not in FACES: yield f, 'face', f'"{d["face"]}" is none of: {", ".join(FACES)}'
        D = d.get('draw', {}); yield from drawn(D, f, **{'as': AS, 'kids': KIDS, 'together': TOGETHER}); yield from known(D.get('shape', []), w.shapes, f, 'draw.shape', 'shape'); has = [*w.kinds.get(n, d).get('fields', {}), *w.links]
        for x in ('of', 'tick', 'chosen'):
            if x in D and D[x] not in has: yield f, 'draw.' + x, f'the form {n} knows no such field: "{D[x]}"{near(D[x], has)}'
        for x, s in d.get('fields', {}).items():
            if s.get('show', 'text') not in SHOWS: yield f, f'fields.{x}.show', f'"{s["show"]}" is none of: {", ".join(SHOWS)}'
        seen = {}
        for x, s in d.get('does', {}).items():
            at = f'does.{x}'; S = [y for y in ('flips', 'sets') if s.get(y)]
            for y in s:
                if y not in DOES: yield f, f'{at}.{y}', f'the map knows no such word{near(y, DOES)}, so it doesn’t offer this', REMARK
            if len(S) != 1: yield f, at, 'has to name one field, either with flips or with sets'; continue
            y = s[S[0]]
            if y in TAKEN: yield f, f'{at}.{S[0]}', f'"{y}" belongs to the language itself, so a tap doesn’t change it'
            elif w.words.called(y) in w.links: yield f, f'{at}.{S[0]}', f'"{y}" is a relationship, so a tap doesn’t change it'
            elif any(l.get('tries') == y for l in w.links.values()): yield f, f'{at}.{S[0]}', f'programs are tried by what "{y}" says, so a tap doesn’t change it'
            elif y not in has: yield f, f'{at}.{S[0]}', f'the form {n} knows no such field: "{y}"{near(y, has)}'
            if S[0] == 'flips' and y in seen: yield f, f'{at}.flips', f'"{y}" is flipped by "{seen[y]}", too: a tap on a tick takes the first', REMARK
            if S[0] == 'flips': seen.setdefault(y, x)
            if S[0] == 'sets' and any(z.get('flips') == y for z in d['does'].values()): yield f, f'{at}.sets', f'"{y}" is flipped by a tap, too, and a tap never deletes a sentence: once somebody has written one, it can’t be ticked any more. Let the sentence have a field of its own', REMARK
        over = w.words.all.get(d.get('like'), {}) and w.kinds.get(d.get('like'), {}).get('does', {})
        for x in d.get('drop', []):
            if x.startswith('does.') and d.get('like') in w.kinds and x[5:] not in over: yield f, 'drop', f'"{x}": {a(d["like"])} can do no such thing{near(x[5:], over)}', REMARK
        if 'example' in d and n in w.kinds:
            wrong = []
            try: x = shaped(tomllib.loads(d['example']), SHAPE, f, wrong)
            except (tomllib.TOMLDecodeError, RecursionError) as e: yield f, 'example', f'cannot be read: {e}'
            else:
                for _, y in wrong: yield f, 'example', y
                for y in ('is', 'draw'):
                    if y in x: yield f, f'example.{y}', 'is not read: the example is one box of this kind, drawn as the form says', REMARK
                for y, z, *soft in said(w, n, x): yield f, f'example.{y}', z, *soft
        if 'found' in d:
            yield from known(d['found'].get('of', []), w.kinds, f, 'found.of', 'kind')
            try:
                if 'name' not in re.compile(d['found'].get('pattern', '')).groupindex: yield f, 'found.pattern', 'needs a group (?P<name>...)'
            except re.error as x: yield f, 'found.pattern', f'cannot be read: {x}'


def templates(w):
    for n, t in w.templates.items():
        f = w.form(n + '.html')
        if n not in w.kinds: yield f, '', f'no kind is called "{n}"{near(n, w.kinds)}'; continue
        fields = w.kinds[n].get('fields', {})
        for x in dict.fromkeys(re.findall(r'\{(\w+)\}', t)):
            if x not in HOLES and x not in fields and x not in w.links: yield f, x, f'the form {n} knows no such field{near(x, [*HOLES, *fields, *w.links])}'


def lost(w):
    """what lies in the folder but is not in the picture, and links in texts that lead nowhere"""
    here = {c.path for c in w.all() if not c.found}; named = {p for p, _ in w.wrong}
    for p, dirs, files in os.walk(w.folder):
        rel = os.path.relpath(p, w.folder); rel = '' if rel == '.' else rel
        if rel and (rel.replace(os.sep, '/') in w.modules or os.path.lexists(os.path.join(p, '.git'))): dirs[:] = []; continue      # another repository
        dirs[:] = sorted(d for d in dirs if not d.startswith('.') and not (rel == '' and d == 'forms'))
        if rel not in here and not home.speaks(w.folder) and home.hidden(p): yield os.path.join(rel, HOME), '', 'is not in the picture: the first folder has no about.toml, open or hidden'
        for f in sorted(files):
            r = os.path.join(rel, f)
            if not f.endswith('.toml') or r in here or r in named or (f == 'about.toml' and rel in here): continue
            if not plain_file(os.path.join(p, f)):
                if rel not in here: yield r, '', 'is a symbolic link, a pipe or a device, and is never opened'      # in a drawn folder it is named already
                continue
            d = toml(os.path.join(p, f), [])
            if d is None: continue                          # cannot be read: said already
            if os.path.basename(p) == 'forms' and d.get('is') in FORMS: continue      # a library that lies in this folder: see libraries()
            if 'is' not in d and 'promise' in d: yield r, 'is', 'has a promise but no kind, so it is not in the picture', REMARK
            elif isinstance(d.get('is'), str) and w.words.called(d['is']) in w.kinds: yield r, '', f'is not in the picture: {rel or "the folder"} or a folder above it has no about.toml'
    for r in sorted(w.apart): yield r, '', 'is a project of its own, with its own kinds or its own list: check it by itself', REMARK
    for c in w.all():
        for f, t in c.text:
            for x in re.findall(r'\]\((?!\w+:|#)([^)\s#]+)', re.sub(r'```.*?```', '', t, flags=re.S)):
                if not os.path.exists(os.path.join(w.folder, c.path, x)): yield os.path.join(c.path, f), x, 'this link leads to nothing'


def check(w):
    """([broken promises], [remarks]), each (file, field, what is wrong)"""
    bad, remarks = [], []
    for L, M in ((w.wrong, bad), (w.remarks, remarks)):
        for p, x in L: M.append((os.path.relpath(p, w.folder) if os.path.abspath(p).startswith(os.path.abspath(w.folder) + os.sep) else p, '', x))
    for part in (forms, templates, libraries, concepts, across, lost):
        for f, field, what, *soft in part(w): (remarks if soft else bad).append((f, field, what))
    return bad, remarks
