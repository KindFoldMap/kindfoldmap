"""Where the words about a folder lie: open, as about.toml, NAME.toml and forms/, or all of them in one hidden folder. map/home.js follows the same rules.

In any folder, HOME/about.toml speaks about the folder, HOME/add.py.toml about the file add.py beside it, and HOME/forms/ holds the project's own kinds.
What is hidden wins over the open one that says the same."""
import os, tomllib

HOME = '.kindfoldmap'                                      # the one place in this program where the name stands
CLOSED = 'node_modules __pycache__ .venv venv .next .nuxt .cache .tox .mypy_cache .pytest_cache .gradle .terraform'.split()   # made by programs; as in map/files.js


def plain_file(p):
    """may this be opened? Not a link, which could lead anywhere, and not a pipe or device, which might never end"""
    return os.path.isfile(p) and not os.path.islink(p)


def plain_folder(p): return os.path.isdir(p) and not os.path.islink(p)


def hidden(folder):
    """the names of the descriptions in the hidden folder of this one"""
    at = os.path.join(folder, HOME); return sorted(f for f in os.listdir(at) if f.endswith('.toml') and plain_file(os.path.join(at, f))) if plain_folder(at) else []


def about(folder):
    """the file that speaks about a folder, seen from it, or None"""
    return next((f for f in (f'{HOME}/about.toml', 'about.toml') if plain_file(os.path.join(folder, f)) and (f == 'about.toml' or plain_folder(os.path.join(folder, HOME)))), None)


def speaks(folder): return bool(about(folder) or hidden(folder))


def forms(folder):
    """the folders with its own forms, the one that wins first"""
    at = os.path.join(folder, HOME); return [p for p in (*([os.path.join(at, 'forms')] if plain_folder(at) else []), os.path.join(folder, 'forms')) if plain_folder(p)]


def begins(folder):
    """does it bring its own kinds or its own list? Below a folder that says nothing about itself (words about a file in it don't count), such a one is a project of its own, not a part of the outer one"""
    a = about(folder); L = forms(folder)
    if any(f.endswith('.toml') and plain_file(os.path.join(p, f)) for p in L if a or p != os.path.join(folder, 'forms') for f in os.listdir(p)): return True
    try:
        with open(os.path.join(folder, a or ''), 'rb') as o: return isinstance(tomllib.load(o).get('uses'), dict)
    except (OSError, ValueError, RecursionError): return False           # none, or one that can't be read: read.py says so


def apart(folder, r):
    """is the folder r, as seen from this one, a project of its own?"""
    up = r.rpartition('/')[0]; return up != '' and not about(os.path.join(folder, up)) and begins(os.path.join(folder, r))


def ways(folder):
    """(the folders on the way to a hidden description, each as seen from here: they are in the picture though they say nothing; the projects of their own that were met)"""
    out, others = set(), set()
    for p, dirs, _ in os.walk(folder):
        if p != folder and os.path.lexists(os.path.join(p, '.git')): dirs[:] = []; continue          # another repository
        if HOME in dirs and hidden(p):
            r = os.path.relpath(p, folder).replace(os.sep, '/')
            while r not in ('', '.') and r not in out:
                if apart(folder, r): others.add(r); break
                out.add(r); r = r.rpartition('/')[0]
        dirs[:] = [d for d in dirs if d not in ('.git', HOME, *CLOSED)]
    return out, others


def beside(path):
    """where the hidden description of a file lies; None for one called just "about": there the words about the folder lie"""
    d, n = os.path.split(path); return None if n == 'about' else os.path.join(d, HOME, n + '.toml')


def place(path):
    """where a new description goes. For a file it is hidden. For a folder it is as the nearest folder above it has it; with none above, open for a new folder and hidden for one that holds something already"""
    if os.path.isfile(path): return beside(path)
    at = os.path.dirname(os.path.abspath(path))
    while True:
        f = about(at)
        if f or at == os.path.dirname(at) or os.path.lexists(os.path.join(at, '.git')): break
        at = os.path.dirname(at)
    return os.path.join(path, *(f or (f'{HOME}/about.toml' if os.path.isdir(path) and os.listdir(path) else 'about.toml')).split('/'))
