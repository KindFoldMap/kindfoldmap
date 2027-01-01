// What an import in Python means: looked for where Python looks. For tests/test_map.py
import assert from 'node:assert/strict'; import { imports, pieces } from '../map/code.js';
const uses = (P, path, text) => imports(text, path, p => P.includes(p), x => P.filter(p => p === x || p.endsWith('/' + x))).sort();
const click = ['pyproject.toml', ...['__init__', '_compat', 'core', 'types', 'testing'].map(f => `src/click/${f}.py`), 'tests/conftest.py', 'tests/test_a.py', 'examples/repo/repo.py', 'examples/repo/pyproject.toml'];
// inside a package a name without a dot is never the file beside it: that is Python's own "types"
assert.deepEqual(uses(click, 'src/click/_compat.py', 'import types\nfrom types import TracebackType\nimport core\n'), []); assert.deepEqual(uses(click, 'src/click/core.py', 'from . import types\nfrom .types import X\nfrom ._compat import a, \\\n  b\n'), ['src/click/_compat.py', 'src/click/types.py']);
// the package itself lies in src/, and tests and examples show that they use it
for (const p of ['tests/test_a.py', 'examples/repo/repo.py']) { assert.deepEqual(uses(click, p, 'import click\n'), ['src/click/__init__.py']); assert.deepEqual(uses(click, p, 'from click.testing import CliRunner\nimport click.core as c, os\n'), ['src/click/core.py', 'src/click/testing.py']); } assert.deepEqual(uses(click, 'tests/test_a.py', 'import conftest\nimport repo\n'), ['examples/repo/repo.py', 'tests/conftest.py']);
// folders without __init__.py are roots themselves, but what comes with Python stays its own
const app = ['app/main.py', 'app/logging.py', 'app/helpers.py', 'app/deep/x.py', 'vendor/pip/_vendor/requests.py', 'vendor/pip/_vendor/__init__.py', 'vendor/pip/__init__.py', 'tools/yaml.py'];
assert.deepEqual(uses(app, 'app/main.py', 'import logging, helpers\nimport requests\nimport yaml\nfrom deep import x\n'), ['app/deep/x.py', 'app/helpers.py']); assert.deepEqual(uses(app, 'app/deep/x.py', 'import helpers\nfrom app.logging import log\n'), ['app/helpers.py', 'app/logging.py']);
// two of one name: the nearer one; none where both are as near
const two = ['a/setup.py', 'a/same/__init__.py', 'a/run/x.py', 'b/setup.py', 'b/same/__init__.py', 'c/x.py']; assert.deepEqual(uses(two, 'a/run/x.py', 'import same'), ['a/same/__init__.py']); assert.deepEqual(uses(two, 'c/x.py', 'import same'), []);
// an example in a long text is no import, and an apostrophe in such a text doesn't hide its end
const text = `"""A tool that doesn't ask.\n\nimport click\n"""\nimport click\ndef one():\n    """it's one's own"""\n    return 'a'\nclass Two: pass\n`; assert.deepEqual(uses(click, 'tests/test_a.py', text.replace('\nimport click\ndef', '\ndef')), []); assert.deepEqual(uses(click, 'tests/test_a.py', text), ['src/click/__init__.py']); assert.deepEqual(pieces(text, 'a.py').map(p => p.name), ['one', 'Two']);
console.log('ok');
