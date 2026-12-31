"""The map in the browser reads a folder as read.py does: the same concepts, order, colours and links"""
import json, os, re, shutil, subprocess, unittest
from kindfold.read import HERE, load, words
from kindfold.uses import written

AT, PACKED = os.path.join(HERE, 'forms'), os.path.join(HERE, 'map', 'forms.json')
NODE = os.environ.get('NODE') or shutil.which('node')
PLACES = ['.', 'forms']
ASKS = re.compile(r'''(?:from|import) ?['"]\./([\w./-]+)['"]|new URL\(['"]([\w./-]+)['"], import|(?:src|href)=["']([\w./-]+\.(?:js|css))["']''')


class Map(unittest.TestCase):
    def both(self, p):
        """the folder as Python reads it and as the page does. The page gets the libraries that Python has read: they may lie beside this repository, or come from GitHub"""
        w = load(os.path.join(HERE, p), fetch=True); self.assertEqual(w.words.absent, [], w.wrong)
        L = json.dumps({written(at): {'uses': uses, 'forms': forms} for at, (uses, forms) in w.libraries.seen.items()}, default=str)
        o = subprocess.run([NODE, 'tests/read.mjs', p, 'map/forms.json', '-'], input=L, cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)
        return w, json.loads(o.stdout)

    def test_the_forms_packed_along_are_the_forms(self):
        self.assertEqual(json.loads(words(PACKED)), forms(), 'forms/ was changed: python3 -m tests.test_map packs it again')

    @unittest.skipUnless(NODE, 'no Node here')
    def test_same_concepts_and_links(self):
        for p in PLACES:
            with self.subTest(p):
                w, there = self.both(p); there = {c['path']: c for c in there['concepts']}
                here = {c.path: dict(path=c.path, kind=c.kind, library=c.library, name=c.name, colour=w.kinds.get(c.kind, {}).get('draw', {}).get('colour'), kids=[k.path for k in c.kids],
                                     links=[[n, z.path, x] for n, _, x, z, _ in w.ends(c) if z], lost=[[n, x] for n, _, x, z, _ in w.ends(c) if not z]) for c in w.all()}
                self.assertEqual(set(here), set(there))
                for k in here: self.assertEqual({**here[k], 'links': sorted(here[k]['links']), 'lost': sorted(here[k]['lost'])}, {**there[k], 'links': sorted(there[k]['links']), 'lost': sorted(there[k]['lost'])})

    @unittest.skipUnless(NODE, 'no Node here')
    def test_same_answers(self):
        """a question asked on the map gets from every concept what World.answer gives"""
        def told(v): return ' · '.join(f'{k.replace("_", " ").replace("-", " ")}: {told(x)}' for k, x in v.items()) if isinstance(v, dict) else ' · '.join(map(told, v)) if isinstance(v, list) else 'yes' if v is True else 'no' if v is False else str(v)
        for p in PLACES:
            w, there = self.both(p); there = there['asked']; here = {}
            for n, v in w.views.items():
                if not (v.get('look') or v.get('words') or v.get('back')): continue
                L = here[n] = {}
                for c in w.all():
                    if not (c.kind in v.get('of', []) if c.found else w.is_a(c.kind, v.get('of'))): continue
                    a = w.answer(v, c)
                    if a and v.get('missing') or not a and v.get('silent') == '': continue
                    L[c.path] = [True, told(a[1]) + ('' if a[2] is c else f' (from “{a[2].name}”)')] if a else [False, v.get('silent', 'says nothing yet')]
            for n in here:
                with self.subTest(p, asks=n): self.assertEqual(here[n], there.get(n, {}))

    def test_every_part_of_the_page_is_there(self):
        """each file that index.html or another file of the map asks for lies in map/"""
        at = os.path.join(HERE, 'map'); todo, seen = ['index.html'], set()
        while todo:
            f = todo.pop()
            if f in seen: continue
            seen.add(f); self.assertTrue(os.path.isfile(os.path.join(at, f)), f'{f} is missing')
            if f.endswith(('.js', '.html')): todo += [next(filter(None, m)) for m in ASKS.findall(words(os.path.join(at, f)))]
        self.assertGreater(len(seen), 15)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_all_modules_are_asked_for_at_once(self):
        """index.html names each module that the page takes in, so that a phone doesn't find them one behind the other"""
        at = os.path.join(HERE, 'map'); self.assertEqual(sorted(re.findall(r'<link rel="modulepreload" href="([^"]+)">', words(os.path.join(at, 'index.html')))), sorted(f for f in os.listdir(at) if f.endswith('.js') and f != 'app.js'))

    def test_a_token_goes_to_github_alone(self):
        o = subprocess.run([NODE, 'tests/github.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_what_is_proposed_stands_on_the_map_and_moves_no_box(self):
        o = subprocess.run([NODE, 'tests/shows.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    def test_the_list_of_folders_and_the_page_on_github(self):
        o = subprocess.run([NODE, 'tests/tree.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    def test_a_kind_decides_its_sidebar(self):
        o = subprocess.run([NODE, 'tests/side.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_a_text_that_nobody_touched_stays_letter_by_letter(self):
        o = subprocess.run([NODE, 'tests/prose.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_only_what_is_ticked_goes_along(self):
        o = subprocess.run([NODE, 'tests/pick.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_lines_take_the_gaps(self):
        o = subprocess.run([NODE, 'tests/ways.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_lines_lie_side_by_side(self):
        o = subprocess.run([NODE, 'tests/cables.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_how_much_room_each_box_gets(self):
        o = subprocess.run([NODE, 'tests/room.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_what_taps_and_keys_do(self):
        o = subprocess.run([NODE, 'tests/hands.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_a_silent_download_ends(self):
        o = subprocess.run([NODE, 'tests/net.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_versions_and_repositories_inside(self):
        o = subprocess.run([NODE, 'tests/versions.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_repositories_that_lie_here(self):
        o = subprocess.run([NODE, 'tests/inside.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_a_whole_organisation(self):
        o = subprocess.run([NODE, 'tests/org.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_a_library_comes_alone(self):
        o = subprocess.run([NODE, 'tests/library.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_a_picture_is_measured_first(self):
        o = subprocess.run([NODE, 'tests/picture.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_a_proposal_is_written_whole_or_not_at_all(self):
        o = subprocess.run([NODE, 'tests/write.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)

    @unittest.skipUnless(NODE, 'no Node here')
    def test_no_line_can_stop_the_page(self):
        o = subprocess.run([NODE, 'tests/slow.mjs'], cwd=HERE, capture_output=True, text=True, timeout=60); self.assertEqual(o.returncode, 0, o.stderr)


def forms(): return {f[:-5]: words(os.path.join(AT, f)) for f in sorted(os.listdir(AT)) if f.endswith('.toml')}


if __name__ == '__main__':
    with open(PACKED, 'w', encoding='utf8') as o: o.write(json.dumps(forms(), ensure_ascii=False, indent=0) + '\n')
