"""The map's proposals, through the real `git apply`. The cases stand in propose.mjs; without Node they are skipped."""
import os, shutil, subprocess, unittest

HERE = os.path.dirname(os.path.abspath(__file__))
NODE = os.environ.get('NODE') or shutil.which('node')


@unittest.skipUnless(NODE and shutil.which('git'), 'needs node and git')
class Propose(unittest.TestCase):
    def test_all(self):
        r = subprocess.run([NODE, os.path.join(HERE, 'propose.mjs'), os.path.join(HERE, '..', 'map', 'propose.js')], capture_output=True, text=True, timeout=100)
        self.assertEqual((r.returncode, r.stderr), (0, ''), r.stdout + r.stderr); self.assertNotIn('WRONG', r.stdout)

    def test_a_layout_changes_one_line(self):
        r = subprocess.run([NODE, os.path.join(HERE, 'lay.mjs')], capture_output=True, text=True, timeout=60); self.assertEqual(r.returncode, 0, r.stderr)

    def test_undo_redo_and_what_a_reader_sees(self):
        r = subprocess.run([NODE, os.path.join(HERE, 'review.mjs')], capture_output=True, text=True, timeout=60); self.assertEqual(r.returncode, 0, r.stderr)

    def test_what_was_opened_lately(self):
        r = subprocess.run([NODE, os.path.join(HERE, 'lately.mjs')], capture_output=True, text=True, timeout=60); self.assertEqual(r.returncode, 0, r.stderr)

    def test_what_is_saved_in_the_browser(self):
        r = subprocess.run([NODE, os.path.join(HERE, 'kept.mjs')], capture_output=True, text=True, timeout=60); self.assertEqual(r.returncode, 0, r.stderr)


if __name__ == '__main__': unittest.main()
