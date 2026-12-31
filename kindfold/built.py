"""Two things a link can say about its other end: which version of it this side was built for (built_for = "1.2"), and that it is a page on the web (to = "https://…"). map/built.js follows the same rules.

Nothing here works out which of two versions is the newer one, and nothing is guessed: what can't be found out is "not known", with the reason."""
import os, re, subprocess
from . import border, home
from .uses import calm

COMMIT = re.compile(r'[0-9a-f]{40}|[0-9a-f]{64}|(?=[0-9]*[a-f])[0-9a-f]{7,39}')
SCHEME = re.compile(r'[a-z][a-z0-9+.-]*:', re.I | re.A)
PLACE = re.compile(r'https://([a-z0-9-]+(?:\.[a-z0-9-]+)*)(?::[0-9]{1,5})?(?:[/?#][!-~]*)?', re.I | re.A)
VERSION = re.compile(r'v?[0-9][\w.+-]*', re.A)          # a name that looks like a version: only such a tag is called one


def bare(v): return re.sub(r'^v(?=[0-9])', '', v)


def alike(a, b): return bare(a) == bare(b)


def page(to):
    """a link that names an address: (address, host, ''), or ('', '', why it is refused); None when it is none"""
    if not SCHEME.match(to): return None
    m = len(to) <= 2000 and not re.search(r'["<>\\^`{|}]', to) and to.startswith('https://') and PLACE.fullmatch(to)
    if m: return to, m[1].lower(), ''
    return '', '', ('is no plain https address: other signs than those of an address are written as %20 and so on, and no name or password stands before the host' if to.startswith('https://') else 'is refused: a link to the web begins with https://')


def fits(want, said='', stands='', tags=None, lack=''):
    """want: what this side was built for. said: the version the other end gives itself; stands: the commit it stands at; tags: {name: commit}, or None; lack: why something is missing.
    Gives (what it is now, True, False or None when that is not known, why)"""
    if said and alike(want, said): return said, True, ''
    if COMMIT.fullmatch(want): return ('', None, lack or 'nobody knows the commit it stands at') if not stands else (stands[:7], stands.startswith(want), '')
    if said: return said, False, ''
    if tags is None or not stands: return '', None, lack or 'it says no version, and its tags could not be read'
    same = [t for t in tags if alike(want, t)]
    if not same: return '', None, f'it says no version, and has no tag {want}'
    at = [t for t in same if tags[t] == stands]
    if at: return at[0], True, ''
    return next(iter(sorted((t for t in tags if tags[t] == stands and VERSION.fullmatch(t)), key=lambda t: (-len(t), t))), stands[:7]), False, ''


def told(want, r):
    """the sentence that the line and its box say"""
    now, ok, why, *at = r; where = f' (in {at[0]})' if at and at[0] else ''; return f'built for {want}' + ('' if ok else f', now {now}{where}' if ok is False else f'; what it is now is not known: {why}')


def tags_of(git):
    """{name: commit} of a repository. git(*words) gives what git answers, as text"""
    out = {}
    for l in git('for-each-ref', '--format=%(refname) %(objecttype) %(objectname) %(*objecttype) %(*objectname)', 'refs/tags').splitlines():
        n, kind, oid, *more = l.split(' ')
        if kind == 'commit': out[n[10:]] = oid
        elif len(more) == 2 and more[0] == 'commit': out[n[10:]] = more[1]
    return out


def state(top):
    """(the commit a repository on this computer stands at, its tags)"""
    def git(*w):
        r = subprocess.run(['git', '-C', top, *w], capture_output=True, text=True, timeout=20, env=calm())
        if r.returncode: raise OSError(r.stderr)
        return r.stdout
    if not os.path.lexists(os.path.join(top, '.git')): return '', None
    try: return git('rev-parse', '--verify', '--quiet', 'HEAD^{commit}').strip(), tags_of(git)
    except (OSError, subprocess.TimeoutExpired, UnicodeDecodeError): return '', None


def version(c):
    """(the version that holds for a concept, the box that gives it): its own, or that of the nearest box around it that gives one"""
    return next(((v, a) for a in [c, *c.above()] if isinstance(v := a.data.get('version'), str) and v), ('', None))


class Others:
    """the repositories that links can lead into and that are on this computer: the opened one, those inside it at every depth, and those beside it"""
    def __init__(self, w):
        from .read import load
        self.w, self.load, self.states, self.seen = w, load, {}, {}      # seen: where a repository lies → (which one it is, as it is read by itself, the way to it or None)
        self.seen[os.path.realpath(w.folder)] = w.repo if w.modules or any(c.repo is not None for c in w.all()) else '', w, ''; self.inside(w, '')

    def inside(self, w, at):
        for c in w.all():
            if c.dir and os.path.realpath(c.dir) not in self.seen:
                try: o = self.load(c.dir, self.w.fetch)
                except OSError: continue
                self.seen[os.path.realpath(c.dir)] = c.repo, o, f'{at}{c.path}/'; self.inside(o, f'{at}{c.path}/')

    def lies(self, repo):
        """the repository of this name, as it is read by itself, or None"""
        for r, o, _ in self.seen.values():
            if border.same(r, repo): return o
        q = os.path.join(os.path.dirname(self.w.top), repo.split('/')[1])
        if home.plain_folder(q) and os.path.lexists(os.path.join(q, '.git')) and border.same(border.origin(q), repo):
            o = self.load(q, self.w.fetch); self.seen[os.path.realpath(q)] = repo, o, None; return o

    def built(self, o, c, x, z, want):
        """is what c, a concept of the world o, was built for what the other end z of its link x is now? As fits() gives it, and with it the name of the box where that stands, when it is another one than z"""
        if z.repo is None: there = o
        else:
            repo, name = o.outside(x); there = self.lies(repo)
            if there is None: return '', None, f'{repo} is not on this computer beside or inside this one'
            z = there.named(name) if name else there.root
            if z is None: return '', None, f'nothing in {repo} is called "{name}"'
        if there.top not in self.states: self.states[there.top] = state(there.top)
        stands, tags = self.states[there.top]; said, at = version(z); r = fits(want, said, stands, tags, '' if stands else 'it says no version, and nothing of it is committed')
        at = at if said and r[0] == said else there.root; return (*r, '' if at is z else at.name)
