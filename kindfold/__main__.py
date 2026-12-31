"""python3 -m kindfold open WHERE | check FOLDER | try FOLDER | draw FOLDER OUT | site OUT [FOLDER] | new KIND PATH"""
import sys
if __name__ == '__main__' and sys.path and sys.path[0] != __file__.rsplit('/kindfold/', 1)[0]: sys.path.pop(0)   # python3 -m looks into the current folder first: a json.py lying there would run
import json, os
from . import home
from .home import HOME
from .read import FORMS, load, toml

HELP = '''python3 -m kindfold open  WHERE        the map of a folder, host:path or owner/repository in your browser, with everything not committed yet; --no-browser only tells the address, --port N chooses it; at most five tabs at once
python3 -m kindfold check FOLDER       every broken promise, with file and field
python3 -m kindfold draw  FOLDER OUT   one page: OUT/index.html; with --try behind it, what try sees stands in the picture
python3 -m kindfold site  OUT          the website of this repository: the map, the README, KindFoldMap itself, the vocabulary
python3 -m kindfold site  OUT FOLDER   the map of your own folder as a website to hand over, with every repository checked out inside it; only what is committed
python3 -m kindfold try   FOLDER       runs each program against the examples of its idea (runs code from FOLDER)
python3 -m kindfold get   FOLDER       fetches the libraries on its list, [uses], again; the others fetch only what isn't here yet
python3 -m kindfold new                which kinds, links and views there are
python3 -m kindfold new   KIND PATH    an empty concept: a folder, or one file if PATH ends with .toml; for a file that is there already, its description in the hidden folder beside it'''


OPEN = '''kindfold open WHERE [--no-browser] [--port N]     the map in your browser; what is not committed yet stands on it as proposed
  .  or  ~/work/thing                  a folder of this computer; inside a repository the whole of it is shown
  me@host:work/thing                   a folder on another computer, over your own ssh; also ssh://me@host:22/home/me/thing
  owner/repository                     from GitHub, also a private one, with your own git; a copy that goes away at the end
It only looks. The address works on this computer alone, for five tabs at most; Ctrl+C or closing the window ends it.
To look from a phone or another computer: here  kindfold open . --no-browser --port 8123 , there  ssh -L 8123:127.0.0.1:8123 me@here , then open the address there.'''


def forms_for(path):
    """the forms that hold at this place: its own, from the nearest folder with forms/ above it, and the base forms"""
    at = os.path.dirname(os.path.abspath(path)); has = lambda: home.about(at) and (home.forms(at) or 'uses' in (toml(os.path.join(at, home.about(at)), []) or {}))
    form = os.path.basename(at) == 'forms'                             # a form is being made
    if form: at = os.path.dirname(at)
    if os.path.basename(at) == HOME: at = os.path.dirname(at)
    if not form:
        while not has() and at != os.path.dirname(at): at = os.path.dirname(at)
        if not has(): at = FORMS
    return load(at if os.path.isdir(at) else FORMS, True)


def kinds():
    w = forms_for('x')
    for what, L in (('kinds', w.kinds), ('links: a field that names another concept', w.links), ('views: a question to all of them', w.views)):
        print(f'\n{what}'); wide = max(map(len, L), default=0)
        for n, d in sorted(L.items()): print(f'  {n:{wide}}  {d.get("says") or d.get("asks", "")}')
    if not w.words.first.uses: print('\nThese are the words of the language itself. More come from your own forms/, or from the libraries on the list in the first about.toml:\n  [uses]\n  software = "owner/repository/folder@version"')
    for f, x in w.wrong: print(f'{f}: {x}', file=sys.stderr)
    print('\nkindfold new KIND PATH makes one; kindfold new kind forms/NAME.toml makes a new kind (or link, or view)')


def ordinary(path):
    """a .toml that somebody else's program reads, such as pyproject.toml: something to speak about, no concept itself"""
    d = toml(path, []); return d is not None and 'is' not in d and os.path.basename(path) != 'about.toml'


def new(kind, path):
    w = forms_for(path)
    if kind not in w.kinds:
        from .check import unknown
        return f'{unknown(w, kind, w.kinds)}. kindfold new shows all there are'
    k = w.kinds[kind]; f = path if path.endswith('.toml') and not ordinary(path) else home.place(path)
    if not os.path.isfile(path) and os.path.isdir(path) and home.about(path): f = os.path.join(path, home.about(path))
    if f is None: return f'{path}: a file called just "about" can have no hidden words, because {HOME}/about.toml speaks about the folder; nothing was written'
    if os.path.lexists(f): return f'{f} is there already; nothing was written'
    empty = {'list': '[]', 'table': '[]', 'bars': '[]', 'count': '[]', 'pairs': '{}', 'files': '{}'}
    fields = k.get('fields', {}); must = k.get('must', []); more = k.get('starts', '').strip('\n')
    rows = [('is', json.dumps(kind), k.get('says', ''))]
    name = os.path.basename(os.path.abspath(path)); name = name if f == home.beside(path) else name.removesuffix('.toml').replace('-', ' ')
    if not more: rows.append(('name', json.dumps(name, ensure_ascii=False), ''))
    for n in [*must, *(x for x in fields if x not in must and not more and fields[x].get('show') != 'hidden')]:
        s = fields.get(n, {}); rows.append((('' if n in must else '# ') + n, s.get('example') or empty.get(s.get('show'), '""'), s.get('says', '')))
    a = max(len(r[0]) for r in rows); b = max(len(r[1]) for r in rows)
    os.makedirs(os.path.dirname(os.path.abspath(f)), exist_ok=True)
    with open(f, 'x', encoding='utf8') as o:
        o.write('\n'.join(f'{n:{a}} = {v:{b}}{"   # " + s if s else ""}'.rstrip() for n, v, s in rows) + '\n' + (more + '\n' if more else ''))
    print(f'{f}: fill in {", ".join(must) or "what you like"}')


def main(a):
    if a[:1] != ['open'] and {'--help', '-h'} & set(a) or a[:1] == ['site'] and a[1:2] and a[1].startswith('-'): a = []              # a folder called --help is never meant
    if len(a) >= {'check': 2, 'try': 2, 'get': 2, 'draw': 3}.get(a[0] if a else '', 99) and not os.path.isdir(a[1]):
        print(f'there is no folder {a[1]}', file=sys.stderr); return 2
    if len(a) == 2 and a[0] == 'check':
        from .check import check
        w = load(a[1], True); bad, remarks = check(w)
        for L, sign in ((remarks, 'remark: '), (bad, '')):
            for f, field, what in L: print(f'{sign}{f}: {field + ": " if field else ""}{what}')
        n = sum(1 for _ in w.all()); many = lambda k, x: f'{k} {x}' + ('' if k == 1 else 's')
        print(f'{many(len(bad), "broken promise")} in {many(n, "concept")}' if bad else f'{many(n, "concept")}, no broken promise')
        return 1 if bad else 0
    if len(a) == 2 and a[0] == 'get':
        w = load(a[1], 'again'); W = w.words
        for n in W.first.uses: print(f'{n}: {", ".join(f for f in W.first.uses[n][0].forms if W.first.gives(n, f)) or "nothing"}')
        for f, x in w.wrong: print(f'{f}: {x}', file=sys.stderr)
        if not W.first.uses and not w.wrong: print('no library stands on its list: [uses] in the first about.toml')
        return 1 if W.wrong else 0
    if len(a) == 2 and a[0] == 'try':
        from .tries import tries
        L = list(tries(load(a[1], True)))
        for c, idea, r, seen in L: print(f'{r}: {c.name} → {idea.name}: {seen}')
        n = {r: sum(1 for x in L if x[2] == r) for r in ('right', 'wrong', 'not tried')}
        print(', '.join(f'{v} {r}' for r, v in n.items()) if L else 'no program points at an idea with examples')
        return 1 if n['wrong'] else 0
    if len(a) in (3, 4) and a[0] == 'draw' and a[3:] in ([], ['--try']):
        from .draw import draw
        w = draw(a[1], a[2], run=len(a) == 4, fetch=True)
        for f, what in w.wrong: print(f'left out: {os.path.relpath(f, a[1]) if os.path.isabs(f) or f.startswith(a[1]) else f}: {what}', file=sys.stderr)
        print(f'{os.path.join(a[2], "index.html")}: {sum(1 for _ in w.all())} concepts'); return 0
    if len(a) == 2 and a[0] == 'site':
        from .site import site
        if not all(map(os.path.exists, ('README.md', 'LANGUAGE.md', 'map'))): print('site draws the repository of kindfold itself, from inside it; for a folder of your own: site OUT FOLDER', file=sys.stderr); return 2
        site(a[1], os.getcwd()); return 0
    if len(a) == 3 and a[0] == 'site':
        from .live import Trouble
        from .site import the_map
        if not os.path.isdir(a[2]): print(f'there is no folder {a[2]}', file=sys.stderr); return 2
        try: n, k, (first, rest), shut, loose, other, came, stayed = the_map(a[1], a[2])
        except Trouble as x: print(x, file=sys.stderr); return 1
        print(f'{os.path.join(a[1], "index.html")}: {k} files in {n} {"repository" if n == 1 else "repositories"}, {(first + rest) / 1e6:.1f} MB; the page itself {first / 1e6:.1f}')
        for n, k, at in came: print(f'library {n}: {k} {"form" if k == 1 else "forms"} came along, from {at}')
        for n, why in stayed: print(f'library {n} did not come along: {why}', file=sys.stderr)
        for p, why in shut: print(f'closed: {p} {why}', file=sys.stderr)
        for p, named, taken in other: print(f'{p} stands at commit {taken[:7]}, and the repository around it names {named[:7]}: the page shows {taken[:7]}', file=sys.stderr)
        if loose: print(f'{loose} files are not committed as they lie in the folder: the page shows the committed ones', file=sys.stderr)
        return 0
    if a == ['new']: kinds(); return 0
    if a[:1] == ['open'] and (len(a) == 1 or {'--help', '-h'} & set(a)): print(OPEN); return 0
    if a[:1] == ['open']:
        b, port, quiet = a[1:], 0, False
        while b[1:]:                                           # WHERE stands first
            if b[1] == '--no-browser' and not quiet: quiet = True; del b[1]
            elif b[1] == '--port' and not port and len(b) > 2 and b[2].isascii() and b[2].isdecimal() and 1024 <= int(b[2][:9]) < 65536: port = int(b[2]); del b[1:3]
            else: print(OPEN, file=sys.stderr); return 2
        from .live import Trouble, go
        try: go(b[0], not quiet, port); return 0
        except Trouble as x: print(x, file=sys.stderr); return 1
        except KeyboardInterrupt: return 130
    if len(a) == 3 and a[0] == 'new':
        bad = new(a[1], a[2])
        if bad: print(bad, file=sys.stderr)
        return 1 if bad else 0
    print(HELP if sys.argv[0].endswith('.py') else HELP.replace('python3 -m kindfold', 'kindfold'), file=sys.stderr); return 2


def run(): sys.exit(main(sys.argv[1:]))


if __name__ == '__main__': run()
