"""The website of this repository: the map as first page, README.md as about.html, and KindFoldMap itself and its forms as one long page each."""
import hashlib, json, os, re, shutil, tomllib
from . import border, text
from .built import VERSION, alike, tags_of
from .draw import CSS, draw, e, only, q
from .home import CLOSED, HOME
from .live import BIGGEST, HUB, MAP, MOST, Here, Live, Trouble, every, stamped
from .read import HERE
from .uses import DEEP, MANY, SIZE, beside, found, given, listed, raw, step, written

CARD = '<a class="card" href="{0}/index.html"><b>{1}</b><span>{2}</span><small>{3}</small></a>'
MORE = ('.piece{background:#fff;border:1px solid #c4c4cc;border-radius:12px;padding:10px 18px 14px;margin:0 0 14px;max-width:900px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px;max-width:900px;margin:0 0 18px}'
        '.card{display:block;background:#1f5fbf;color:#fff;border-radius:12px;padding:14px 18px;text-decoration:none}.card b{display:block;font-size:21px}.card span{display:block;margin:4px 0}')


def site(out, folder=HERE):
    os.makedirs(out, exist_ok=True); cards = []; at = os.environ.get('FOLDERS_AT', '').rstrip('/')
    for n, there in (('itself', ''), ('forms', 'forms')):
        w = draw(os.path.join(folder, there), os.path.join(out, n), at and f'{at}/{there}'.rstrip('/'), run=True, fetch=True)
        name, says = (w.root.name, w.root.data.get('promise', '')) if n != 'forms' else ('The vocabulary', 'all forms, drawn by the same program')
        k = sum(1 for _ in w.all()); st = str(w.root.data.get('status', ''))
        cards.append(CARD.format(q(n), e(name), e(says), f'{k} concepts' + (f' · {e(st)}' if st else '')))
    cards = ''.join(cards)

    def where(m):                                          # a link in the README, as it has to be on the website
        t, to = m[1], m[2]
        if re.match(r'https?://', to): return m[0]
        if to == 'LANGUAGE.md': return f'[{t}](language.html)'
        return f'[{t}]({at.replace("/tree/", "/blob/")}/{to})' if at else t
    B = text.md(re.sub(r'(?<!!)\[([^\]]+)\]\(([^)\s]+)\)', where, open(os.path.join(folder, 'README.md'), encoding='utf8').read()), folder)
    page = lambda t, body: f'<!doctype html><html lang="en"><meta charset="utf-8">{only()}<meta name="viewport" content="width=device-width,initial-scale=1"><title>{t}</title><style>{CSS}{MORE}</style>{body}</html>'
    piece = lambda t, x: f'<div class="piece"><h2>{e(t)}</h2>{x}</div>'
    has_map = os.path.isfile(os.path.join(folder, 'map', 'index.html'))
    if has_map: the_map(out, folder, 'KindFoldMap')
    with open(os.path.join(out, 'about.html' if has_map else 'index.html'), 'w', encoding='utf8') as f:
        f.write(page(B[0][0], f'<h1>{e(B[0][0])}</h1>' + ('<p><a href="index.html">← to the map</a></p>' if has_map else '') + f'<div class="piece">{B[0][1]}</div><h2>KindFoldMap itself, each as one long page</h2><div class="cards">{cards}</div>' + ''.join(piece(t, x) for t, x in B[1:])))
    with open(os.path.join(out, 'language.html'), 'w', encoding='utf8') as f:
        L = text.md(open(os.path.join(folder, 'LANGUAGE.md'), encoding='utf8').read(), folder)
        f.write(page(L[0][0], '<p><a href="about.html">← back</a></p>' + ''.join(piece(t, x) for t, x in L)))


LONG, PICTURE = 400000, ('.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.bmp', '.ico')       # a text longer than that is read only on a tap (map/read.js), so it lies in a file of its own; as a picture does


def the_map(out, folder, name=''):
    """the map in the browser, with this folder beside it, so that the first map asks nobody. Each repository checked out inside, at every depth, lies in a file of its own.
    What goes along is read out of commits and nowhere else: the files, the repositories inside, the list of libraries and what these give. The folder as it lies here is only counted, for whoever calls this; and nothing says where on this computer it lies.
    Gives (repositories, files, bytes of the first page and of the rest, [what is closed], how much is not committed, [(repository inside, the commit named for it, the one it stands at)], [(library, how many forms came along, from where)], [(library, why it didn't come along)])"""
    at = Here(folder); live = Live(at); here = os.environ.get('GITHUB_REPOSITORY') if name else None; more = os.path.join(out, 'in'); size, count, closed, other, came, stayed, stand, wanted = [0, 0], [0, 0], [], [], {}, {}, {}, set()
    def put(b, end=''):
        f = hashlib.sha256(b).hexdigest()[:24] + end; os.makedirs(more, exist_ok=True); size[1] += len(b)
        with open(os.path.join(more, f), 'wb') as o: o.write(b)
        return 'in/' + f
    def one(v, commit, way, wrong=()):
        a = v.at; stand[way] = a, commit; files, _, w, ids = v.tree(commit); F, others, left, subs, wrong = {}, {}, set(), [], [*w, *wrong]; count[0] += 1; count[1] += len(files); pre = way + '/' * bool(way)
        for p, (oid, n, _) in files.items():
            L = p.split('/'); shut = next((i for i, x in enumerate(L) if x in CLOSED), None)
            if shut is not None: left.add('/'.join(L[:shut + 1])); continue
            if n > BIGGEST: others[p] = [n]; continue
            b = live.texts.get(oid)
            try: t = b.decode('utf8')
            except UnicodeDecodeError: t = None
            if t is not None and len(b) <= LONG: F[p] = t; wanted.update(x for m in re.finditer(r'''built_for\s*=\s*(?:"([^"\n]+)"|'([^'\n]+)')''', t if p.endswith('.toml') else '') for x in m.groups() if x)
            else: others[p] = [len(b), put(b)] if t is not None or p.lower().endswith(PICTURE) else [len(b)]
        for p, oid in sorted(ids.items()):
            if any(x in CLOSED for x in p.split('/')): continue
            try:
                if a.bare: raise Trouble(HUB)
                g = a.door(p); u = Live(a.inner(p, g), live.texts); live.texts.add(g); c = head(u.at)
                if not c: raise Trouble('is another repository, and nothing is committed in it yet')
                u.tree(c)
            except (Trouble, OSError) as x:                # what git says about it can name folders of this computer
                why = str(x) if str(x).startswith('is ') else 'is another repository, and git can’t read it'; subs.append({'path': p, 'id': oid, 'why': why}); closed.append((pre + p, why)); continue
            if c != oid: wrong.append([p, f'stands at another commit ({c[:7]}) than the one named here ({oid[:7]}); the map shows the one it stands at']); other.append((pre + p, oid, c))
            o = one(u, c, pre + p); b = json.dumps(o, ensure_ascii=False, default=str).encode()
            subs.append({'path': p, 'id': oid, 'file': put(b, '.json'), 'many': len(o['files']) + len(o['others']), 'size': len(b)})
        url = address(a); origin = border.repo_at(url) if border.HUB.fullmatch(url) else ''      # another address can be a folder of this computer, with somebody's name in it
        title = a.name if way else name or origin.split('/')[-1] or a.name; called = lambda p: written(beside(here, p[2]) if here and p[2].startswith('../') else p)
        return {'name': title, 'at': f'github:{here}@{commit}' if here and not way else 'folder:' + ('kindfold' if name and not way else title), 'origin': origin, 'commit': commit, 'files': F, 'others': others, 'left': sorted(left), 'wrong': wrong, 'cut': len(files) >= MOST, 'subs': subs,
                'libraries': {called(p): {'uses': uses, 'forms': forms} for p, (uses, forms) in libraries(v, files, came, stayed).items() if p[0] or p[2].startswith('../')}}      # the others lie in this repository
    try:
        if not at.gitdir: raise Trouble(f'{folder} is no repository of git: a page to hand over holds what is committed, and nothing else')
        if at.start: raise Trouble(f'{folder} is a folder inside the repository {at.top}, and a page to hand over holds a whole repository: name that one, or make this folder a repository of its own')
        commit = head(at)
        if not commit: raise Trouble(f'nothing is committed in {folder} yet, so there is nothing to hand over')
        os.makedirs(out, exist_ok=True)
        for f in os.listdir(more) if os.path.isdir(more) else ():          # of the time before: what is no longer shown must not be handed over
            if re.fullmatch(r'[0-9a-f]{24}(\.json)?', f): os.remove(os.path.join(more, f))
        size[0] += the_parts(out)
        o = one(live, commit, '')
        if wanted:                                         # a tag that nobody asks for is nobody's business: it may be of this computer alone
            o['tags'] = {way: T for way, (a, c) in stand.items() if (T := {n: x for n, x in tags_of(lambda *w: a.git(*w).decode('utf8', 'replace')).items() if x == c and VERSION.fullmatch(n) or any(alike(n, y) for y in wanted)})}
        b = json.dumps(o, ensure_ascii=False, default=str).encode(); size[0] += len(b)
        with open(os.path.join(out, 'own.json'), 'wb') as f: f.write(b)
        return (*count, size, closed, sum(len(x['changed']) for _, x in every(live.fresh())), other, sorted((n, k, at) for (n, at), k in came.items()), sorted(stayed.items()))
    finally: live.texts.close(); at.close()


PART = re.compile(r'page-[0-9a-f]{12}')


def the_parts(out):
    """index.html, and all it is made of in a folder named after what lies in it: a browser that still keeps the parts of an older page never puts them together with the new one. Gives their bytes"""
    parts = {}
    for f in sorted(os.listdir(MAP)):
        if f.endswith(('.html', '.css', '.js')) or f == 'forms.json':
            with open(os.path.join(MAP, f), 'rb') as o: parts[f] = o.read()
    first = parts.pop('index.html'); name = 'page-' + hashlib.sha256(b''.join(b'%s %d\n%s' % (f.encode(), len(b), b) for f, b in parts.items())).hexdigest()[:12]
    for old in os.listdir(out):                            # of the time before; what else lies there is somebody's own
        d = os.path.join(out, old)
        if old != name and PART.fullmatch(old) and os.path.isdir(d) and not os.path.islink(d):
            for f in os.listdir(d):
                if f.endswith(('.html', '.css', '.js')) or f == 'forms.json': os.remove(os.path.join(d, f))
            if not os.listdir(d): os.rmdir(d)
    first = re.sub(rb'\b(href|src)="([\w-]+\.(?:js|css))"', lambda m: b'%s="%s/%s"' % (m[1], name.encode(), m[2]), stamped(first)); os.makedirs(os.path.join(out, name), exist_ok=True)
    for f, b in [*((f'{name}/{f}', b) for f, b in parts.items()), *((f, parts[f]) for f in ('forms.json', 'lock.html')), ('index.html', first)]:      # the two at the top are for a page that was opened before the folders had names, and still asks for them there
        with open(os.path.join(out, f), 'wb') as o: o.write(b)
    return len(first) + sum(map(len, parts.values()))


def address(at): return at.git('config', '--get', 'remote.origin.url', may=(0, 1)).decode('utf8', 'replace').strip()


def head(at): return at.git('rev-parse', '--verify', '--quiet', 'HEAD^{commit}', may=(0, 1)).decode().strip()


def libraries(v, files, came, stayed):
    """{place: (its list, its forms)} of all libraries that the committed list of a repository names, and those that these name in turn. One that lies on this computer is read out of its last commit, too.
    came, stayed: what is to be told to whoever hands the page over: {(library, from where): how many forms}, {library: why not}"""
    top, own, seen, tried, closing, origins = v.at.top, border.origin(v.at.top), {}, {}, [], {}
    def text(texts, F, path):
        def read(f):
            x = F.get(f'{path}/{f}' if path else f)
            if x and x[1] > SIZE: raise LookupError(f'its {f} is too big')
            return texts.get(x[0]) if x and x[2].startswith('100') else None
        return read
    def reader(place):
        repo, _, path = place
        if repo: origins[place] = f'the repository {repo} on GitHub'; return raw(place, top, True, tried)
        if not path.startswith('../'): return text(v.texts, files, path)
        at = found(top, path)
        if at:
            u = Live(Here(at)); is_, want = border.origin(u.at.top), own and beside(own, path)[0]
            c = head(u.at) if u.at.gitdir else ''
            why = 'nothing of it is committed' if not c else f'{at} has no remote, so nothing says that it is the library meant' if address(v.at) and not address(u.at) else f'{at} is another repository, {is_ or "not on GitHub"}' if want and not border.same(is_, want) else ''
            if not why: closing.append(u.texts); origins[place] = f'{at}, commit {c[:7]}'; return text(u.texts, u.tree(c)[0], u.at.start)
        else: why = 'it lies neither beside the folder nor in it'
        if not border.HUB.fullmatch(address(v.at)): raise LookupError(why)
        origins[place] = f'the repository {beside(own, path)[0]} on GitHub'; return raw(beside(own, path), top, True, tried)
    def uses_of(f):
        try: d = tomllib.loads(text(v.texts, files, '')(f).decode()).get('uses')
        except (LookupError, UnicodeDecodeError, tomllib.TOMLDecodeError, RecursionError): return {}
        return d if isinstance(d, dict) else {}
    about = next((f for f in (f'{HOME}/about.toml', 'about.toml') if f in files), None); todo = [(('', '', ''), uses_of(about), 0)] if about else []
    try:
        while todo:
            at, uses, deep = todo.pop(0)
            for _, name, _, _ in listed(uses, lambda *_: None):
                try:
                    to = step(at, name)
                    if to in seen or deep >= DEEP or len(seen) >= MANY: continue
                    seen[to] = given(reader(to))
                except (LookupError, ValueError, Trouble) as x: stayed[name] = str(x.args[0] if x.args else x); continue      # it doesn't come along; the page says so when it misses it
                if to in origins: came[written(to), origins[to]] = len(seen[to][1])
                if seen[to][0]: todo.append((to, seen[to][0], deep + 1))
        return seen
    finally:
        for t in closing: t.close()
