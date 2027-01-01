"""The list of imports: [uses] in the first about.toml names libraries of forms, as code imports modules. map/uses.js follows the same rules.

A library is any folder with forms/ in it, open or hidden (home.py), whose about.toml says what it gives: gives = ["part", "talks_to"]. Only these forms are read; nothing in it is ever run.
Inside a library its own words hold, so another project can't bend it by accident: this is what makes several at once safe."""
import os, re, shutil, subprocess, sys, tempfile, tomllib
from .home import HOME

DEEP, MANY, FORMS_IN_ONE, SIZE = 8, 60, 500, 200000        # libraries in libraries, libraries in all, forms in one, bytes of a file
WHERE = re.compile(r'([\w-]+)/([\w.-]+)((?:/[\w. -]+)*)(?:@([\w.+-]+))?', re.A)
ALIAS = re.compile(r'[\w-]+', re.A)
NAME = re.compile(r'[^\W_][\w .-]{0,99}')                    # of a form: a file name on every computer
FIXED = re.compile(r'v?\d[\w.+-]*|[0-9a-f]{40}', re.A)        # a tag, or a whole commit
FROM = ('https://github.com/{}.git', 'git@github.com:{}.git')
ONE, SOME = ('like', 'back'), ('holds', 'to', 'of', 'shows', 'lines')          # words of a form that name other forms; must, drop and look can name a link, too


def step(at, written):
    """where a library lies, seen from a folder. A place is (repository, version, path); repository '' is the opened one, and there a path may begin with .. once: the folder beside it"""
    repo, version, path = at
    if written in ('.', '..') or written.startswith(('./', '../')):
        L = path.split('/') if path else []
        for x in written.split('/'):
            if x in ('', '.'): continue
            if x != '..' or not L or L[-1] == '..': L.append(x)
            else: L.pop()
        if L[:1] != ['..']: return repo, version, '/'.join(L)
        if len(L) < 2 or L[1] == '..': raise ValueError('leads further away than the folder beside this repository')
        return ('', '', '/'.join(L)) if not repo else beside(repo, '/'.join(L))
    m = WHERE.fullmatch(written)
    if not m or any(set(x) <= {'.'} for x in [m[2], m[4] or 'x', *m[3].split('/')[1:]]): raise ValueError('write owner/repository/folder@version, or a path that begins with ./ or ../')
    return moved(f'{m[1]}/{m[2].removesuffix(".git")}'), m[4] or '', m[3][1:]


def beside(repo, path):
    """../kindfold-library/ideas, on GitHub: the repository beside this one, of the same owner"""
    _, name, *rest = path.split('/')
    if not re.fullmatch(r'[\w.-]+', name, re.A) or set(name) <= {'.'}: raise ValueError(f'"{name}" is no name of a repository')
    return moved(f'{repo.split("/")[0]}/{name}'), '', '/'.join(rest)


def moved(repo):
    """our own libraries lived under another owner before; the old address and the new one are the same library, not two"""
    return re.sub(r'(?i)^YoraiLeviAIAgentBot/kindfold$', 'KindFoldMap/kindfoldmap', re.sub(r'(?i)^YoraiLeviAIAgentBot(?=/kindfold-(?:library|example)$)', 'KindFoldMap', repo))


def listed(uses, wrong):
    """[(name, from, take, leave)] of a list; what has another shape is named"""
    out = []
    for n, v in uses.items():
        d = {'from': v} if isinstance(v, str) else v
        names = lambda x: isinstance(x, list) and all(isinstance(y, str) for y in x)
        if not ALIAS.fullmatch(n): wrong(n, 'the name of a library is made of letters, digits, - and _')
        elif not isinstance(d, dict) or not isinstance(d.get('from'), str) or any(k in d and not names(d[k]) for k in ('take', 'leave')) or 'take' in d and 'leave' in d or set(d) - {'from', 'take', 'leave'}:
            wrong(n, 'is written "owner/repository/folder@version", or {from = "...", take = ["..."]}, or leave = ["..."] in place of take')
        else: out.append((n, d['from'], d.get('take'), d.get('leave') or []))
    return out


class Library:
    def __init__(self, at, forms): self.at, self.forms, self.uses = at, forms, {}     # uses: name → (library, take, leave)

    def gives(self, n, f):
        """does the library named n hand over the form f?"""
        lib, take, leave = self.uses[n]; return f in lib.forms and (take is None or f in take) and f not in leave


class Words:
    """the forms of a folder and of everything on its list. all: by the name each has here; open: those one can write; called(): what a written name means"""
    def __init__(self, own, packed, uses, place, texts, shape):
        """texts(place) gives (its list, {name: form as a table, or None if it isn't there}), or a LookupError that says why not"""
        self.wrong, self.absent, self.remarks = [], [], []            # (name on the list, what); absent: libraries that could not be read
        self.packed, self.first = packed, Library('', {**packed, **own}); self.all = {}
        libs = {place: self.first}; todo = [(self.first, place, uses, 0)] if uses else []; self.count = 0
        while todo:
            u, at, uses, deep = todo.pop(0); path = lambda n: f'{u.at}:{n}' if u.at else n
            for n, written, take, leave in listed(uses, lambda n, x: self.wrong.append((path(n), x))):
                a = path(n)
                try: to = step(at, written)
                except ValueError as x: self.wrong.append((a, f'"{written}" {x}' if str(x).startswith('leads') else str(x))); self.absent.append(a); continue
                if to not in libs:
                    if deep >= DEEP or len(libs) > MANY: self.wrong.append((a, f'is one library too many: at most {MANY}, and {DEEP} inside each other')); self.absent.append(a); continue
                    try: list_, forms = texts(to)
                    except LookupError as x: self.wrong.append((a, x.args[0])); self.absent.append(a); continue
                    for f in sorted(set(forms) & set(packed)): self.remarks.append((a, f'has a form "{f}", and that word belongs to the language itself: it is not taken'))
                    self.wrong += [(a, f'says that it gives "{f}", and there is no forms/{f}.toml') for f, d in forms.items() if d is None]
                    forms = {f: shape(d, f'{a}: forms/{f}.toml') for f, d in forms.items() if d is not None and f not in packed}
                    for f in [f for f, d in forms.items() if d.get('is') == 'technology']: del forms[f]; self.wrong.append((a, f'has a technology, "{f}", and it is not taken: it names programs that kindfold try starts, so it has to lie in your own forms/'))
                    libs[to] = Library(a, forms)
                    if list_: todo.append((libs[to], to, list_, deep + 1))
                u.uses[n] = libs[to], take, leave
                for f in [*(take or []), *leave]:
                    if f not in libs[to].forms: self.wrong.append((a, f'has no form "{f}"{near(f, libs[to].forms)}'))
                if to[0] and not deep and not FIXED.fullmatch(to[1]):
                    self.remarks.append((a, (f'"{to[1]}" may be a branch' if to[1] else 'has no version') + ', so its words can change under you; a tag (@v1.0) or a whole commit stays'))
        self.count = len(libs) - 1
        for x in self.circle(self.first, []): self.remarks.append((x, 'uses, in the end, itself: a circle'))
        for u in libs.values():
            for n, d in u.forms.items(): self.all[self.name(u, n)] = self.told(u, d)
        self.source = {self.name(u, n): u.at for u in libs.values() for n in u.forms}
        self.rounds, done = [], set()                      # (library, [names]): forms that are like each other in a circle
        for n in sorted(self.all):
            way = []
            while n in self.all and n not in done and n not in way: way.append(n); n = self.all[n].get('like')
            if n in way: self.rounds.append((self.source[n], way[way.index(n):]))
            done.update(way)
        self.open = {*self.first.forms, *(self.name(self.first.uses[a][0], f) for a in self.first.uses for f in self.first.uses[a][0].forms if self.first.gives(a, f))}
        for f, L in sorted(self.clashes().items()): self.remarks.append((L[0], f'has a form "{f}", and {" and ".join(L[1:])} has one, too: write {" or ".join(f"{a}:{f}" for a in L)}, or take it from one alone'))

    def where(self, u, n):
        """(library, form) that a name means in u; None: nothing; a list: the names of several libraries that have it"""
        a, _, b = n.partition(':')
        if b: return (u.uses[a][0], b) if a in u.uses and u.gives(a, b) else None
        if n in u.forms: return u, n
        L = {id(u.uses[a][0]): a for a in reversed(u.uses) if u.gives(a, n)}
        if len(L) > 1: return [a for a in u.uses if a in L.values()]
        for a in L.values(): return u.uses[a][0], n
        return (self.first, n) if n in self.packed else None

    def name(self, u, n):
        """the shortest name of a form here: service where it is clear, else software:service"""
        return n if u is self.first or self.where(self.first, n) == (u, n) else f'{u.at}:{n}'

    def told(self, u, d):
        """a form with every name in it as it is called here"""
        def to(n): w = self.where(u, n); return self.name(*w) if isinstance(w, tuple) else n if u is self.first else f'{u.at}:{n}'
        def link(n, what='link'): w = self.where(u, n); return self.name(*w) if isinstance(w, tuple) and w[0].forms[w[1]].get('is') == what else n
        o = dict(d)
        for k in ONE:
            if o.get(k) and (k == 'like' or d.get('is') == 'view'): o[k] = to(o[k])          # the back of a link is a sentence
        for k in SOME:
            if k in o: o[k] = [to(x) for x in o[k]]
        for k in ('must', 'drop', 'look'):
            if k in o: o[k] = [link(x) for x in o[k]]
        if o.get('draw', {}).get('shape'): o['draw'] = {**o['draw'], 'shape': link(o['draw']['shape'], 'shape')}
        if 'of' in o.get('found', {}): o['found'] = {**o['found'], 'of': [to(x) for x in o['found']['of']]}
        return o

    def called(self, n): w = self.where(self.first, n); return self.name(*w) if isinstance(w, tuple) else n
    def several(self, n): w = self.where(self.first, n); return w if isinstance(w, list) else []
    def left_out(self, n):
        """the libraries on the list that have this form, but do not hand it over"""
        a, _, b = n.rpartition(':'); return [x for x in self.first.uses if (not a or a == x) and b in self.first.uses[x][0].forms and not self.first.gives(x, b)]

    def clashes(self):
        out = {}
        for a in self.first.uses:
            for f in self.first.uses[a][0].forms:
                L = self.several(f)
                if L: out[f] = L
        return out

    def circle(self, u, way):
        if u in way: yield u.at or way[-1].at; return
        if u in (done := self.__dict__.setdefault('done', [])): return
        for lib, _, _ in u.uses.values(): yield from self.circle(lib, way + [u])
        done.append(u)


def near(word, words):
    import difflib
    m = difflib.get_close_matches(word, list(words), 1, 0.7); return f'; is "{m[0]}" meant?' if m else ''


# ---- where the texts come from ----
def kept(): return os.environ.get('KINDFOLD_KEPT') or os.path.join(os.environ.get('XDG_CACHE_HOME') or os.path.join(os.path.expanduser('~'), '.cache'), 'kindfold', 'libraries')


def top_of(folder):
    """(the repository around a folder, the way from there to it); without git the folder itself"""
    at = p = os.path.realpath(folder)
    while not os.path.lexists(os.path.join(p, '.git')):
        if p == os.path.dirname(p): return at, ''
        p = os.path.dirname(p)
    r = os.path.relpath(at, p).replace(os.sep, '/'); return p, '' if r == '.' else r


def owner(top):
    """owner/repository on GitHub that this one says it comes from, or None"""
    try: return named(subprocess.run(['git', '-C', top, 'config', '--get', 'remote.origin.url'], capture_output=True, text=True, timeout=20, env=calm()).stdout)
    except (OSError, subprocess.TimeoutExpired): return None


def around(top):
    """the repositories that this one is checked out in, the nearest first, as long as they have the same owner or say none: what lies beside them is beside this one, too"""
    from .border import origin
    own = origin(top).split('/')[0].lower()
    while True:
        up, _ = top_of(os.path.dirname(top))
        if not own or not os.path.lexists(os.path.join(up, '.git')) or origin(up).split('/')[0].lower() not in ('', own): return
        yield up; top = up


def lies(top, path):
    """where the library ../name/... of this repository is checked out: beside a repository around this one, or anywhere inside the outermost of them. What counts is which repository it is, as its own origin and .gitmodules say; None if it isn't here"""
    from .border import modules, origin, same
    own = origin(top)
    if not own: return None
    try: want, _, rest = beside(own, path)
    except ValueError: return None
    last = top; name = path.split('/')[1]
    for up in around(top):
        last, r = up, os.path.join(os.path.dirname(up), name)
        if os.path.isdir(r) and same(origin(r) or want, want) and os.path.isdir(d := os.path.normpath(os.path.join(r, rest))): return d
    todo = [last]
    while todo:
        at = todo.pop(0)
        for p, repo in sorted(modules(at, origin(at)).items()):
            r = os.path.join(at, p)
            if not os.path.lexists(os.path.join(r, '.git')) or os.path.realpath(r) != os.path.join(os.path.realpath(at), p): continue
            if same(repo, want) and same(origin(r) or want, want) and os.path.isdir(d := os.path.normpath(os.path.join(r, rest))): return d
            todo.append(r)


def named(url): m = re.search(r'github\.com[:/]([\w-]+/[\w.-]+?)(?:\.git)?/?$', url.strip(), re.A); return m and m[1]


def calm(): return {**{k: v for k, v in os.environ.items() if not k.startswith('GIT_')}, 'GIT_TERMINAL_PROMPT': '0', 'GIT_SSH_COMMAND': 'ssh -o BatchMode=yes', 'GIT_NO_LAZY_FETCH': '1', 'LC_ALL': 'C'}


def given(read):
    """(its list, {name: form or None}) of a library: read(path in it) gives the bytes of a file, or None if it isn't there. Its forms are looked for first where its about.toml lies, hidden or open"""
    about = read(f'{HOME}/about.toml'); places = ('', f'{HOME}/') if about is None else (f'{HOME}/', '')
    if about is None: about = read('about.toml')
    def form(f, end='.toml'): return next((b for at in places if (b := read(f'{at}forms/{f}{end}')) is not None), None)
    def table(b, f):
        try: return tomllib.loads(b.decode())
        except (UnicodeDecodeError, tomllib.TOMLDecodeError, RecursionError) as x: raise LookupError(f'its {f} cannot be read: {x}')
    d = table(about, 'about.toml') if about is not None else {}; g = d.get('gives')
    if not isinstance(g, list) or not all(isinstance(x, str) for x in g): raise LookupError('is no library: its about.toml doesn’t say gives = ["...", "..."], the names of its forms' if about is not None else 'is no library: there is no about.toml that says what it gives')
    if len(g) > FORMS_IN_ONE: raise LookupError(f'gives more than {FORMS_IN_ONE} forms')
    L = {f: form(f) if NAME.fullmatch(f) else None for f in dict.fromkeys(g)}      # a name that no form can have is never looked for
    F = {f: None if b is None else table(b, f'forms/{f}.toml') for f, b in L.items()}
    for f, x in F.items():                                 # a way of drawing brings its code, for the page alone: nothing here ever runs it
        if x and x.get('is') == 'shape':
            x.pop('code', None)                            # only out of a file of its own
            if (b := form(f, '.js')) is not None: x['code'] = b.decode('utf8', 'replace')
    return d['uses'] if isinstance(d.get('uses'), dict) else {}, F


def found(top, path):
    """the folder of a library that this repository names by a path, or None; not through a symbolic link"""
    real = os.path.normpath(os.path.join(top, path))
    if path.startswith('../') and not os.path.isdir(real): real = lies(top, path) or real
    if not os.path.isdir(real): return None
    if os.path.realpath(real) != real: raise LookupError(f'{path} is a symbolic link, or lies behind one; links are not followed')
    return real


def raw(place, top, fetch=False, tried=None, origin=None):
    """the folder of a library, as a function: path in it → bytes, or None if nothing lies there. fetch: from GitHub if it isn't here yet; 'again': also when it is, and has no fixed version.
    top: the repository around the opened folder, or None if that one lies on another computer; origin: its owner/repository there"""
    repo, version, path = place; tried = {} if tried is None else tried
    if not repo:
        real = found(top, path) if top else None
        if real: return lambda f: look(real, f)
        O = path.startswith('../') and (owner(top) if top else origin)
        if not O: raise LookupError(f'there is no folder {path}')
        repo, version, path = beside(O, path)
    at = os.path.join(kept(), *repo.lower().split('/'), '@' + version if version else 'newest'); there = os.path.isdir(at)
    if fetch and (not there or fetch == 'again' and not FIXED.fullmatch(version)):
        if at not in tried:
            try: tried[at] = bring(repo, version, at)
            except LookupError as x: tried[at] = x
        if tried[at] and not there: raise tried[at]
    if not os.path.isdir(at): raise LookupError(f'{repo}{"@" + version if version else ""} is not here yet: kindfold get FOLDER fetches it')
    if not os.path.isdir(os.path.join(at, path)): raise LookupError(f'{repo} has no library in {path or "its first folder"}')
    return lambda f: look(os.path.join(at, path), f)


def look(folder, f):
    p = os.path.join(folder, *f.split('/'))
    if any(os.path.islink(os.path.join(folder, *f.split('/')[:i])) for i in range(1, f.count('/') + 1)) or not os.path.isfile(p) or os.path.islink(p): return None
    with open(p, 'rb') as o: b = o.read(SIZE + 1)
    if len(b) > SIZE: raise LookupError(f'its {f} is too big: more than {SIZE // 1000} KB')
    return b


def written(place):
    """a place as one line, as the page asks for it"""
    repo, version, path = place; return path or '.' if not repo else repo + (path and '/' + path) + (version and '@' + version)


def texts(top, fetch=False, origin=None):
    """how Words gets the libraries of a folder; each repository is fetched at most once"""
    tried = {}
    def of(place): read = raw(place, top, fetch, tried, origin); of.seen[place] = L = given(read); return L
    of.seen = {}; return of


def bring(repo, version, at):
    """fetches the forms of a repository with one's own git; only forms/*.toml, the .js of a way of drawing, and the about.toml beside each forms/ are kept, and nothing is run"""
    print(f'fetching {repo}{" " + version if version else ""} …', file=sys.stderr, flush=True); os.makedirs(os.path.dirname(at), exist_ok=True)
    t = tempfile.mkdtemp(prefix='.new-', dir=os.path.dirname(at)); g = os.path.join(t, 'git')
    git = lambda *a, **k: subprocess.run(['git', '-c', 'core.hooksPath=/dev/null', '--git-dir', g, *a], capture_output=True, env=calm(), timeout=120, **k)
    refs = [version] if re.fullmatch('[0-9a-f]{40}', version) else [f'refs/tags/{version}', f'refs/heads/{version}'] if version else ['HEAD']
    try:
        git('init', '-q', '--bare')
        if not any(git('fetch', '-q', '--depth', '1', '--no-tags', f'--filter=blob:limit={SIZE}', '--', u.format(repo), r).returncode == 0 for u in FROM for r in refs): raise LookupError(f'git could not fetch {repo}{"@" + version if version else ""}')
        rows = [(h.split(), p.decode('utf8', 'surrogateescape')) for h, _, p in (r.partition(b'\t') for r in git('ls-tree', '-r', '-z', '-l', 'FETCH_HEAD').stdout.split(b'\0') if r)]
        F = {p for (m, *_), p in rows if m.startswith(b'100') and re.fullmatch(r'(?:.*/)?forms/[^/]+\.(?:toml|js)', p, re.S)}; folder = lambda p: re.sub(rf'(?:^|/)(?:{re.escape(HOME)}/)?(?:forms/[^/]+|about\.toml)$', '', p); folders = set(map(folder, F))
        new = os.path.join(t, 'new'); os.makedirs(new)
        for (m, kind, oid, size), p in rows:
            if (p in F or p.rsplit('/', 1)[-1] == 'about.toml' and m.startswith(b'100') and folder(p) in folders) and size.isdigit() and int(size) <= SIZE and '\\' not in p:
                to = os.path.join(new, *p.split('/')); os.makedirs(os.path.dirname(to), exist_ok=True)
                with open(to, 'wb') as f: f.write(git('cat-file', 'blob', oid.decode()).stdout)
        old = os.path.join(t, 'old')
        if os.path.isdir(at): os.rename(at, old)
        try: os.rename(new, at)
        except OSError:                                    # another kindfold was faster
            if not os.path.isdir(at): raise
    except FileNotFoundError: raise LookupError('git is not installed here')
    except subprocess.TimeoutExpired: raise LookupError(f'git did not fetch {repo} within two minutes')
    finally: shutil.rmtree(t, ignore_errors=True)
