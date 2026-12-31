"""Across the border of a repository: a link may name a box in another one, "owner/repository//name", or "../repository//name" for the one beside this one. map/border.js follows the same rules.

Which repository a submodule is, its address in .gitmodules says; which commit is meant, the outer repository says. So the name in a link carries no version; what this side was built for stands beside it, as built_for (built.py)."""
import os, re, subprocess
from .uses import calm, moved, top_of

HUB = re.compile(r'(?:https?://(?:[^/@]*@)?(?:www\.)?github\.com/|git://github\.com/|(?:ssh://)?[\w-]+@github\.com[:/])([\w-]+/[\w.-]+?)(?:\.git)?/*', re.A | re.I)


def dots(s): return set(s) <= {'.'}


def owner(repo): return (repo or './').split('/')[0]


def outside(written, own):
    """(repository, name) of a link that leaves the repository own (owner/name, '' when nobody knows it), or None when it names something in here. An owner nobody knows is written ."""
    at, cut, name = written.partition('//'); m = cut and re.fullmatch(r'(\.\.|[\w-]+)/([\w.-]+)', at, re.A)
    if not m or dots(m[2]): return None
    return (f'{owner(own)}/{m[2]}' if m[1] == '..' else moved(at)), name


def repo_at(url, outer=''):
    """which repository an address means: on GitHub, beside the outer one, or a folder of this computer, which counts with its last two parts. '': somewhere else"""
    m = HUB.fullmatch(url)
    if m: return '' if dots(m[1].split('/')[1]) else moved(m[1])
    m = re.fullmatch(r'\.\./([\w.-]+?)(?:\.git)?/?', url, re.A)
    if m: return '' if dots(m[1]) else moved(f'{owner(outer)}/{m[1]}')
    m = re.fullmatch(r'(?:file://)?/(?:.*/)?([\w-]+)/([\w.-]+?)(?:\.git)?/?', url, re.A); return f'{m[1]}/{m[2]}' if m and not dots(m[2]) else ''


def same(a, b):
    """the same repository? Where one owner is not known, the name decides"""
    if not a or not b: return False
    (p, q), (r, s) = a.lower().split('/'), b.lower().split('/'); return q == s and (p == r or '.' in (p, r))


def origin(top):
    """the repository that a clone on this computer says it is, or ''"""
    if not os.path.lexists(os.path.join(top, '.git')): return ''
    try: return repo_at(subprocess.run(['git', '-C', top, 'config', '--get', 'remote.origin.url'], capture_output=True, text=True, timeout=20, env=calm()).stdout.strip())
    except (OSError, subprocess.TimeoutExpired): return ''


def modules(folder, own):
    """{path of a submodule, seen from this folder: its repository or ''}"""
    top, at = top_of(folder); f = os.path.join(top, '.gitmodules'); out = {}
    if not os.path.isfile(f) or os.path.islink(f): return out
    try: got = subprocess.run(['git', 'config', '-z', '-f', f, '--get-regexp', r'^submodule\..*\.(path|url)$'], capture_output=True, text=True, timeout=20, env=calm()).stdout
    except (OSError, subprocess.TimeoutExpired, UnicodeDecodeError): return out
    S = {}
    for x in got.split('\0'):
        k, cut, v = x.partition('\n')
        if cut: name, _, what = k.rpartition('.'); S.setdefault(name, {})[what] = v
    for d in S.values():
        p = d.get('path', '').rstrip('/')
        if not p or 'url' not in d or p.startswith('/') or '..' in p.split('/') or at and not p.startswith(at + '/'): continue
        out[p[len(at) + 1:] if at else p] = repo_at(d['url'], own)
    return out
