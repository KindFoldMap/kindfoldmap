"""Words for the tests alone: kinds, links and views as a project could bring them. load(folder) reads a folder as if they were its own."""
import os, shutil
from kindfold.read import FORMS, World

AT = os.path.join(os.path.dirname(__file__), 'forms')


def load(folder):
    own = os.path.join(folder, 'forms'); return World(folder, ([own] if os.path.isdir(own) else []) + [AT], [FORMS])


def lend(folder):
    """these words as forms of the folder's own, for what is started as a program"""
    shutil.copytree(AT, os.path.join(folder, 'forms'), dirs_exist_ok=True)
