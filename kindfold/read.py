"""Reads a folder of concepts, and the forms that say what each kind of concept is."""
import functools, os, re, tomllib
from . import border, built, home
from .home import HOME, plain_file
from .uses import Words, near, texts, top_of

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FORMS = next(p for p in (os.path.join(HERE, 'kindfold', 'forms'), os.path.join(HERE, 'forms')) if os.path.isdir(p))     # packed along, or beside the program


class Concept:
    file = of = ''                                       # file: where its description lies, '' without one; of: the file that a hidden one speaks about

    repo = None                                          # another repository, seen from here: owner/name, '' when nobody knows it. Its inside is its own matter; dir: where it lies, '' when it isn't here
    dir = ''

    def __init__(self, path, key, data, text=(), up=None, found=False):
        self.path, self.key, self.data, self.text = path, key, data, list(text)
        self.library = ''                                # where its kind comes from: the name of a library on the list, or '' for own forms and those of the language
        self.kind, self.name = data.get('is', 'thing'), data.get('name', key.replace('-', ' ').replace('_', ' '))
        self.up, self.kids, self.found = up, [], found   # found: read out of a text, has no file of its own
        self.files = []                                  # [(name, text)]: its body in a technology, such as add.py

    def __repr__(self): return f'<{self.kind} {self.path}>'

    def above(self):
        c = self.up
        while c: yield c; c = c.up

    def all(self):
        yield self
        for k in self.kids: yield from k.all()


def over(a, b, gone=None):
    """form b laid over form a: what b says itself counts, and what it drops it needn't say. gone: b is several laid together already, and this is all that they drop. It stands beside the form and never in it: there any word is somebody's own"""
    drop = set(b.get('drop', []) if gone is None else gone); own = [m for m in b.get('must', []) if gone is not None or m not in drop]; o = {**a, **b}
    for t in ('fields', 'draw'): o[t] = {**a.get(t, {}), **b.get(t, {})}
    if 'does' in a or 'does' in b:                          # what one can do is taken over one by one, and taken away by its name or all at once
        o['does'] = {**{x: v for x, v in a.get('does', {}).items() if 'does' not in drop and 'does.' + x not in drop}, **{x: v for x, v in b.get('does', {}).items() if gone is not None or 'does.' + x not in drop}}
    o['must'] = list(dict.fromkeys([*(m for m in a.get('must', []) if m not in drop), *own])); return o


def circled(L):
    """forms that are like each other in a circle: each takes over from all the others, once around. What lies before a place and what lies behind it is laid together only once, so that a large circle costs no more than a long row"""
    one = lambda d: (over({}, d), d.get('drop', [])); two = lambda a, b: (over(a[0], *b), list(dict.fromkeys([*a[1], *b[1]])))      # (several laid together, all that they drop)
    if len(L) < 2: return [over(L[0], L[0])]
    near = {len(L) - 1: one(L[-1])}
    for i in range(len(L) - 2, 0, -1): near[i] = two(near[i + 1], one(L[i]))
    first = L[-1]
    for d in reversed(L[:-1]): first = over(first, d)
    out, past = [first], None
    for i in range(1, len(L)):
        d = L[i - 1]; out.append(over(over(d, *past) if past else d, *near[i])); past = two(one(d), past) if past else one(d)
    return out


class World:
    def __init__(self, folder, own, packed, fetch=False):
        """own, packed: folders with forms, the first place wins; own ones go before the libraries on the list, packed ones come after"""
        self.folder, self.wrong, self.remarks = folder, [], []           # wrong: (file, what); remarks: the same, but no broken promise
        first = home.about(folder) or 'about.toml'; uses = (toml(os.path.join(folder, first), []) or {}).get('uses')
        own = [*home.forms(folder)[:1], *own] if home.forms(folder)[:1] == [os.path.join(folder, HOME, 'forms')] else own
        top, at = top_of(folder); self.libraries = texts(top, fetch); mine = self._forms(own); self.ways, self.apart = home.ways(folder) if home.speaks(folder) else ((), ())
        self.words = Words(mine, self._forms(packed), uses if isinstance(uses, dict) else {}, ('', '', at), self.libraries, lambda d, f: shaped(d, FORM, f, self.wrong))
        for L, M in ((self.words.wrong, self.wrong), (self.words.remarks, self.remarks)): M += [(first, f'uses.{n} {what}' if n else what) for n, what in L]
        self.wrong += [(self.form(L[0] + '.toml') if not at else first, (f'uses.{at} ' if at else '') + round_(L)) for at, L in self.words.rounds]
        A, here = self.words.all, sorted(self.words.open)                # A: with what a library keeps to itself
        made = {}; self.kinds = {n: self._like(A, n, made) for n in here if A[n].get('is') == 'kind'}
        self.links = {n: A[n] for n in here if A[n].get('is') == 'link'}
        self.views = {n: A[n] for n in here if A[n].get('is') == 'view'}
        self.forms = {n: A[n] for n in here}; self.own = [n for n in here if n in self.words.first.forms]
        self.shapes = {n: A[n] for n in here if A[n].get('is') == 'shape'}      # ways of drawing; only the page runs them, locked in
        self.templates = {}                              # forms/part.html: how a kind is drawn, when a shape isn't enough; only one's own
        for at in reversed(own):
            for f in self._own(at):
                if f.endswith('.html'): self.templates[f[:-5]] = self._text(os.path.join(at, f))
        self.top, self.fetch = top, fetch; self.modules = border.modules(folder, self.repo) if os.path.isfile(os.path.join(top, '.gitmodules')) else {}
        self.others = {}; self.root = self._read(folder, '', None); self._others(); self.by = {}
        for c in [c for c in self.all() if c.repo is None]:       # add.py is found as add, too, as if it were described in add.toml
            for k in dict.fromkeys([c.key, *([c.key.split('.')[0]] if c.of else [])]): self.by.setdefault(k, []).append(c)
        for c in list(self.all()):                       # what lies outside and is named here stands at the edge
            for _ in self.ends(c): pass

    def form(self, f):
        """where a file of one's own forms lies: part.toml → forms/part.toml"""
        return next((f'{at}/{f}' for at in (f'{HOME}/forms', 'forms') if plain_file(os.path.join(self.folder, at, f))), f'forms/{f}')

    def _forms(self, places):
        F = {}
        for at in reversed(places):
            inner = at == os.path.join(self.folder, HOME, 'forms'); say = f'{HOME}/forms/' if inner else 'forms/'
            for f in self._own(at, say):
                if not f.endswith('.toml'): continue
                if inner and plain_file(os.path.join(self.folder, 'forms', f)): self.wrong.append((f'forms/{f}', twice(say + f)))
                if ':' in f: self.wrong.append((os.path.join(at, f), 'has a colon in its name; that stands between a library and its form')); continue
                d = toml(os.path.join(at, f), self.wrong)
                if d is not None: F[f[:-5]] = shaped(d, FORM, os.path.join(at, f), self.wrong)
        return F

    def concept(self, path, key, data, text=(), up=None, found=False):
        """a concept, its kind and its links under the names they have here: "doing:needs" is needs, if no other library has one"""
        c = lambda n: self.words.called(n) if isinstance(n, str) and ':' in n else n
        def link(v): return [link(x) for x in v] if isinstance(v, list) else {c(m): y for m, y in v.items()} if isinstance(v, dict) else v
        data = {c(n): link(v) if c(n) in self.links else v for n, v in data.items()}
        if isinstance(data.get('draw'), dict): data['draw'] = {n: c(v) if n in ('opens', 'shape') else v for n, v in data['draw'].items()}
        o = Concept(path, key, data, text, up, found)
        if isinstance(o.kind, str): o.kind = self.words.called(o.kind); o.library = self.words.source.get(o.kind, '')
        return o

    def _like(self, F, n, M):
        """a form with all it takes over from the one it is like, and from those before that one. M: those worked out already, so a long row of them costs as much as it has forms"""
        way, k = {}, n                                      # in the order they come
        while k not in M and k not in way:
            way[k] = len(way); up = F[k].get('like')
            if not up or up not in F: M[k] = F[k]; break
            k = up
        if k not in M: L = list(way)[way[k]:]; M.update(zip(L, circled([F[x] for x in L])))
        for x in reversed(way):
            if x not in M: M[x] = over(M[F[x]['like']], F[x])
        return M[n]

    def _own(self, p, say=None):
        """what lies in this folder itself. A symbolic link isn't followed: it could bring a file from anywhere into the page"""
        L = sorted(os.listdir(p)); away = {f for f in L if os.path.islink(os.path.join(p, f))}
        if say is not None: self.wrong += [(say + f, 'is a symbolic link; links are not followed') for f in sorted(away)]
        odd = {f for f in L if f not in away and not os.path.isfile(os.path.join(p, f)) and not os.path.isdir(os.path.join(p, f))}
        if say is not None: self.wrong += [(say + f, 'is neither a file nor a folder') for f in sorted(odd)]      # a pipe, a device: reading it might never end
        return [f for f in L if f not in away | odd]

    def _text(self, p):
        try: return words(p)
        except UnicodeDecodeError: self.wrong.append((p, 'is not UTF-8 text')); return ''

    def _read(self, p, rel, up):
        names = self._own(p, rel + '/' if rel else '')
        pre = rel + '/' if rel else ''; H = [f for f in self._own(os.path.join(p, HOME), f'{pre}{HOME}/') if f.endswith('.toml') and plain_file(os.path.join(p, HOME, f))] if HOME in names and os.path.isdir(os.path.join(p, HOME)) else []
        about = f'{HOME}/about.toml' if 'about.toml' in H else 'about.toml' if 'about.toml' in names else ''
        if about and 'about.toml' in names and 'about.toml' in H: self.wrong.append((pre + 'about.toml', twice(pre + about)))
        d = toml(os.path.join(p, about), self.wrong) or {} if about else {}
        md = sorted((f for f in names if f.endswith('.md')), key=lambda f: (f != 'README.md', f))
        shaped(d, SHAPE, os.path.join(p, about), self.wrong)
        c = self.concept(rel, os.path.basename(os.path.abspath(p)), d, [(f, self._text(os.path.join(p, f))) for f in md], up); c.file = about and pre + about
        own, told = set(), {}                            # told: the files that the hidden folder speaks about
        for f in H:
            n = f[:-5]; q = os.path.join(p, n)
            if f == 'about.toml': continue
            if n in names and os.path.isfile(q): told[n] = f
            else: self.wrong.append((f'{pre}{HOME}/{f}', f'speaks about "{n}", and that is a folder: a folder speaks for itself, in {n}/{HOME}/about.toml' if n in names else f'speaks about a file "{n}", and none lies beside {HOME}{near(n, names)}'))
        for f in names:
            q, r = os.path.join(p, f), (rel + '/' if rel else '') + f
            if os.path.isdir(q):
                if r in self.modules or os.path.lexists(os.path.join(q, '.git')):         # another repository begins here
                    if r in self.modules or home.speaks(q): self.others[r] = q
                elif f != HOME and (r in self.ways or home.speaks(q) and not home.apart(self.folder, r)): c.kids.append(self._read(q, r, c))
            elif f.endswith('.toml') and f != 'about.toml':
                k = toml(q, self.wrong)
                if k and 'is' in shaped(k, SHAPE, q, self.wrong):
                    B = [f] if f in told else [b for b in names if b.split('.')[0] == f[:-5] and body(b) and os.path.isfile(os.path.join(p, b))]
                    if B and all(b in told for b in B): self.wrong.append((r, twice(', '.join(f'{pre}{HOME}/{told[b]}' for b in B)))); continue
                    c.kids.append(self.concept(r, f[:-5], k, (), c)); c.kids[-1].file = r; own.add(f[:-5])
        spoken = {}
        for n, f in told.items():
            q, r = os.path.join(p, HOME, f), f'{pre}{HOME}/{f}'; k = toml(q, self.wrong)
            if k is None: continue
            spoken[n] = o = self.concept(r, n, shaped(k, SHAPE, q, self.wrong), (), c); o.file, o.of = r, pre + n
            if 'name' not in o.data: o.name = n
            c.kids.append(o)
        for f in names:                                  # add.py beside add.toml belongs to add, every other file to the folder
            q = os.path.join(p, f); stem = f.split('.')[0]
            if f not in spoken and not body(f) or not os.path.isfile(q): continue
            who = spoken.get(f) or next((k for k in c.kids if k.key == stem and stem in own and not k.of), c)
            try: who.files.append((f, words(q)))
            except UnicodeDecodeError: pass
        self._find(c)
        c.kids.sort(key=lambda k: (k.data.get('order', 999), k.name.lower() if not k.found else ''))
        return c

    @functools.cached_property
    def repo(self):
        """owner/name of the repository this folder lies in, or ''"""
        return border.origin(self.top)

    def _others(self):
        """each repository inside this one is one box: what it says about itself, and nothing of what is in it"""
        for r in sorted({*self.modules, *self.others}):
            if any(r.startswith(x + '/') for x in self.others): continue
            q = os.path.join(self.folder, r); d = toml(os.path.join(q, home.about(q) or 'about.toml'), []) or {} if home.plain_folder(q) else {}
            up = self.root
            while k := next((k for k in up.kids if not k.found and k.repo is None and r.startswith(k.path + '/')), None): up = k
            self._other(r, up, os.path.basename(r), self.modules.get(r) or border.origin(q), d, q if os.path.lexists(os.path.join(q, '.git')) else '')

    def _other(self, path, up, key, repo, d, at):
        o = Concept(path, key, {'is': 'another repository', **{k: d[k] for k in ('name', 'promise') if isinstance(d.get(k), str)}}, (), up); o.repo, o.dir = repo, at
        if not o.data.get('promise'): o.data['promise'] = f'another repository: {repo or path}'
        up.kids.append(o); return o

    def over(self, repo, c):
        """the box here that stands for another repository: the nearest one, or a new one at the edge"""
        L = [k for k in self.all() if k.repo and border.same(k.repo, repo)]; A = [c, *c.above()]
        if L: return min(L, key=lambda k: (next(i for i, a in enumerate([*A, None]) if a is None or a in k.above()), k.path))
        return self._other(f'//{repo}', self.root, repo.split('/')[1], repo, {}, '')

    def outside(self, name): return border.outside(name, self.repo if name.startswith('../') else '') if '//' in name else None

    def to(self, name, c):
        """whom a link means, in here or across the border"""
        o = self.outside(name)
        if not o: return self.find(name, c) if not name.startswith('https://') else None      # a page on the web is no box: see page()
        return (self.find(o[1], c) if o[1] else self.root) if border.same(o[0], self.repo) else self.over(o[0], c)

    def page(self, name, c):
        """a link to the web: (address, host, '') or ('', '', why it is refused); None when it names something else"""
        p = built.page(name); return p if p and (p[0] or not self.to(name, c)) else None

    def named(self, name):
        """the one concept of this name, asked from outside; None when there is none, or more than one"""
        *up, key = name.split('/'); L = [k for k in self.by.get(key, []) if self._under(k, up)]; return L[0] if len(L) == 1 else None

    def _find(self, c):
        """a kind may say how it is found inside a text: [found] of, in, pattern"""
        for n, k in self.kinds.items():
            w = k.get('found')
            if not w or not self.is_a(c.kind, w.get('of')): continue
            for f, t in c.text:
                if f not in w.get('in', [f]): continue
                try: rx = re.compile(w.get('pattern', ''), re.M)
                except re.error: continue                # check says what is wrong with it
                if 'name' not in rx.groupindex: continue
                for m in rx.finditer(t):
                    g = {a: b.strip() for a, b in m.groupdict().items() if b}
                    if 'name' not in g: continue
                    end = rx.search(t[m.end():])
                    g['_body'] = t[m.end():m.end() + end.start()] if end else t[m.end():]
                    c.kids.append(self.concept(c.path + '/' + f + '#' + g['name'], g['name'], {'is': n, **g, 'order': 500}, (), c, True))

    def all(self): return self.root.all()

    def is_a(self, kind, others):
        """is this kind one of these, or like one of them? None = any"""
        if others is None: return True
        seen = set()
        while kind and kind not in seen:
            if kind in others: return True
            seen.add(kind); kind = self.words.all.get(kind, {}).get('like')
        return False

    def find(self, name, c):
        """whom a link means: the nearest one of that name; parent/name when there are several"""
        *up, key = name.split('/')
        L = [k for k in self.by.get(key, []) if k is not c and self._under(k, up)]
        if len(L) < 2: return L[0] if L else None
        A = [c, *c.above()]
        def far(k):
            for i, a in enumerate(A):
                if a is k or a in k.above(): return i
            return 999
        L.sort(key=far)
        return L[0] if far(L[0]) < far(L[1]) else None

    def _under(self, k, up):
        for n in reversed(up):
            k = k.up
            if not k or k.key != n: return False
        return True

    def twice(self, name, c): return len([k for k in self.by.get(name.split('/')[-1], []) if k is not c]) > 1

    def ends(self, c):
        """(link name, its form, name as written, the concept or None, what the link says) for each link of c.
        What it says is a table: {} for a bare name. A link inside a link counts, too: {to = "oven", keeps = "the-agreement"}"""
        for n, l in self.links.items():
            for x in listed(c.data.get(n)):
                d = x if isinstance(x, dict) else {'to': x}; to = str(d.get('to', ''))
                yield n, l, to, self.to(to, c), {k: v for k, v in d.items() if k != 'to'}
                for m in d:
                    if m in self.links and m != 'to':
                        for y in map(str, listed(d[m])): yield m, self.links[m], y, self.to(y, c), {'with': to}

    def face(self, c): return self.kinds.get(c.kind, {}).get('face', '')

    def answer(self, view, c):
        """what c, or for above = true a folder above it, says to a view: (field, value, who) or None"""
        for a in [c, *(c.above() if view.get('above') else ())]:
            for f in view.get('look', []):
                if a.data.get(f) not in (None, '', [], {}): return f, a.data[f], a
                L = [v for n in self.links for x in listed(a.data.get(n)) if isinstance(x, dict) for v in listed(x.get(f))]
                if L: return f, L, a
            L = list(self._with_words(view['words'], a)) if view.get('words') else []
            if L: return 'words', L, a
            if view.get('back'):                   # answered by others that point here with that link
                L = [k.name for k in self.all() for n, _, _, z, _ in self.ends(k) if n == view['back'] and z is a]
                if L: return view['back'], list(dict.fromkeys(L)), a

    def _with_words(self, words, c):
        """the sentences of c, in its fields or its texts, that hold one of these words"""
        rx = re.compile(r'(?<!\w)(' + '|'.join(re.escape(w) for w in words) + r')(?!\w)', re.I)
        def lines(v):
            if isinstance(v, dict):
                for a, b in v.items(): yield from (f'{a}: {x}' for x in lines(b))
            elif isinstance(v, list):
                for x in v: yield from lines(x)
            else: yield str(v)
        for f, v in c.data.items():
            if f not in ('is', 'draw', 'name'): yield from (bare(x) for x in lines(v) if rx.search(x))
        for _, t in c.text:
            for x in re.split(r'\n|(?<=[.!?]) ', t):
                if rx.search(x): yield bare(x)


def bare(s):
    """a sentence without the signs of Markdown"""
    return re.sub(r'\s*\|\s*', ' · ', re.sub(r'\*\*|`', '', s).strip(' |-*#'))


def round_(L): return f'is like itself in a circle: {" → ".join([*L, L[0]])}'


def listed(v): return v if isinstance(v, list) else [] if v in (None, '', {}) else [v]


def words(p):
    with open(p, encoding='utf8') as f: return f.read()


def body(f):
    """can this file be the body of a concept, add.py of add.toml?"""
    return not f.startswith('.') and not f.endswith(('.md', '.toml', '.svg'))


def twice(other): return f'is not read, because {other} says the same thing; keep one of them'


def toml(p, wrong):
    if not plain_file(p): return None
    try:
        with open(p, 'rb') as f: return tomllib.load(f)
    except (tomllib.TOMLDecodeError, RecursionError) as e: wrong.append((p, f'cannot be read: {e}'))
    except UnicodeDecodeError: wrong.append((p, 'is not UTF-8 text'))
    except FileNotFoundError: pass


TEXT, NUMBER, YES, NAMES, LIST = 'text', 'a number', 'true or false', 'a list of names', 'a list'
IS = {TEXT: str, NUMBER: (int, float), YES: bool, NAMES: list, LIST: list}
DRAW = {**dict.fromkeys(('columns', 'kid_width', 'size'), NUMBER), **dict.fromkeys(('as', 'kids', 'line', 'together', 'colour', 'shape', 'of', 'tick', 'chosen', 'unit'), TEXT), 'cells': NAMES, 'fold': YES}
SHAPE = {'is': TEXT, 'name': TEXT, 'version': TEXT, 'order': NUMBER, 'draw': DRAW}                       # the words every concept shares
FIELD = {**dict.fromkeys(('says', 'show', 'label', 'unit'), TEXT), 'one_of': LIST}
DOES = dict.fromkeys(('label', 'says', 'undo', 'asks', 'flips', 'sets'), TEXT)
TAKEN = frozenset('is name promise says version order draw uses gives example inside built_for to with takes calls _body'.split())      # what the language and its programs read in a box by themselves: no tap changes it. The same list stands in map/does.js
FORM = {**SHAPE, **dict.fromkeys(('like', 'says', 'why', 'asks', 'face', 'back', 'silent', 'starts', 'example'), TEXT), **dict.fromkeys(('above', 'missing', 'brief'), YES),
        **dict.fromkeys(('must', 'drop', 'holds', 'to', 'of', 'look', 'words', 'shows', 'faces', 'lines', 'side'), NAMES),
        'fields': FIELD, 'does': DOES, 'found': {'in': NAMES, 'of': NAMES, 'pattern': TEXT}}


def shaped(d, shape, p, wrong, at=''):
    """d without the words whose value has another shape than the program needs; each is named, and the rest is drawn"""
    for n, s in shape.items():
        if n not in d: continue
        if s is NAMES and isinstance(d[n], str): d[n] = [d[n]]                           # one name needs no list
        if isinstance(s, dict):
            if not isinstance(d[n], dict): wrong.append((p, f'{at}{n} has to be a table')); del d[n]
            elif s is FIELD or s is DOES: shaped(d[n], dict.fromkeys(d[n], {}), p, wrong, f'{n}.'); [shaped(x, s, p, wrong, f'{n}.{f}.') for f, x in d[n].items()]
            else: shaped(d[n], s, p, wrong, f'{n}.')
        elif not isinstance(d[n], IS[s]) or s is not YES and isinstance(d[n], bool) or s is NAMES and not all(isinstance(x, str) for x in d[n]): wrong.append((p, f'{at}{n} has to be {s}')); del d[n]
    return d


def load(folder, fetch=False):
    """fetch: may a library that isn't here yet be fetched from GitHub? 'again' fetches also those that can have changed"""
    own = os.path.join(folder, 'forms')
    return World(folder, [own] if home.plain_folder(own) else [], [FORMS], fetch)
