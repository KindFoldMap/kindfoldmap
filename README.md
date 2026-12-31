# KindFoldMap

KindFoldMap opens any repository or folder as one map: boxes inside boxes, from the whole down to a single function, with the lines between them. You zoom in, look around, and propose changes on the map.

**Work in progress.** Everything here can still change. The map: https://kindfoldmap.github.io/kindfoldmap/

It works with every repository as it is. It shows more when a folder says what it means: each folder and each file stands for one concept: a big picture, an action, a thought, a task, a part of a program, a function. You write down what it is and what it hangs together with. The program draws it, and the picture can answer questions.

## The map

Open https://kindfoldmap.github.io/kindfoldmap/ and write `owner/repository`, or only the name of an organisation or a person, or choose a folder of your own computer.

**Nothing moves, appears or vanishes unless you did it, and every step can be taken back.** Everything below goes by this rule.

**Find your way**

- **Two fingers, or a finger or the mouse that drags, move the map**; pinching, or the wheel with Ctrl or Cmd, takes you closer. It is one big poster: everything is always there, in the same place, every box as big as what is in it.
- **Tap a box** to read it. Tap it twice, and it fills the map.
- **The row above the map** says where you are, from the whole down to this box; the small arrow behind each name lists what lies in it. At its left end, arrows lead back to where you were and forth again; at its right end, buttons go one box out, fill the map with this box, or show the whole.
- **The list of folders** lies beside the map; the first button at the top opens and closes it. The list and the map always mean the same box.
- The key `/` leads to the search, the browser's Back button to the project before. **See it on GitHub** opens the folder or file itself.

**Follow one thing**

- **Rest on a line**, and a card beside it says what the two ends have to do with each other. **Tap it**, and the card stays: why, what goes across, and which other boxes to look at if the far end changes. Where the files don't say why, the map says so. Tap the line again, or empty ground, or press Escape: it is let go, and the map stays where it is.
- Lines take the gaps between the boxes, like roads between houses, so they cover no name and no text. Those that go the same way lie side by side, like a ribbon cable; a tap on the cable lists every line in it.

**Choose what you see:** three buttons above the map, and each says what is on.

- **Lines**: which sorts are drawn. All of them are, until you choose otherwise, and your browser remembers it.
- **Highlight**: which kinds of boxes stand out, while the others fade.
- **Questions**: one question to all boxes, for example "What happens if it fails?". Those that answer carry their answer. The button is there only when the project brings questions along.

**Say something, change something**

- The buttons at a box edit its text, make something new in it, rename or move it, delete it, or put a remark on it. What you change stands in its box at once, and no other box moves. A file opens over the whole map; the list of folders beside it leads from file to file, and what you have begun is kept. Code opens as plain text. A Markdown text is written where you read it: headings, lists and bold words look as they are, from left to right or from right to left, and what you don't touch stays letter by letter.
- What you did stands on the box as a word, and at the top of what the box says, with "Take it back". Undo and redo lie beside it, also as Ctrl+Z. Something deleted keeps its place with a dashed border: the file is there until somebody takes your proposal over.
- The green button lists all changes, before and after. You hand them on as a link, as a file for `git apply`, or as a suggestion on GitHub. Your files stay as they are, unless it is a folder of your own and you press "Write mine into my folder" and then, below the names of the files, once more.
- A box inside another repository is changed the same way. Each repository gets a proposal of its own.

**Open and come back**

- **Your own list** opens when you tap the project's name at the top left: what you pinned, under the names you give, and what you opened lately, each with the place it opens.
- Each repository, and each box in it, has an address of its own.
- **A whole organisation**: write its name alone and every public repository is a box, with its description. Up to six open by themselves. In a larger one you open those you want, and the browser remembers which. "Close", in the list of folders, puts one away again. Up to 100 repositories, those that were worked on last.
- **Another branch, tag or commit**: tap "latest" beside the name. A git submodule opens as its own map inside its box.
- **Several repositories, one design**: a link can name a box in another repository (`"../room//door"`). Where both lie in one map the line runs from box to box; where only one is open, the other stands dashed at its edge, and a tap opens it.

It runs in your browser. There is no server of ours, and what you open goes nowhere. A public repository comes straight from GitHub, which answers about 60 questions an hour without a login; each opening takes two, and one more for each git submodule that opens along with it, eight at most; the list of an organisation takes one. When they are used up, the map takes the latest release from jsDelivr, a free public copy of GitHub, and says so.

**You decide how a box lies inside.** In its `about.toml` a folder says `kids = "down"` (one below the other), `"right"` (one beside the other; a long row goes on in the next line or column, unless `fold = false` stands beside it) or `"bag"` (no order) under `[draw]`. A form says it for all concepts of its kind. [An evening out](https://kindfoldmap.github.io/kindfoldmap/#KindFoldMap/kindfold-example) is a bag, and the evening in it goes to the right. Without a word it is a bag.

On the map: tap a box and choose "down", "right" or "as a bag". The map obeys at once, and your choice is a proposal like any other. This works in every repository, also in one that knows nothing of KindFoldMap. It writes that one line and nothing else.

### Your own folder, private or on another computer

With Python 3.11 and git, inside a copy of this repository:

```
python3 -m kindfold open my-folder
python3 -m kindfold open ssh://me@my-server/path/to/folder
python3 -m kindfold open owner/repository
```

It opens the same map in your browser, on your own computer only. Every git submodule checked out in the folder comes along, at every depth, with its own changes marked on it. It uses the git and SSH access you already have. For a folder, here or over SSH, the map follows every change, and whatever isn't committed yet stands on it as proposed. A repository from GitHub is fetched once, when you open it. The other computer needs git and the usual commands of Linux or a Mac. Tried so far on Linux only, and over SSH only to the same computer.

To hand the map over as a page, `python3 -m kindfold site OUT my-folder` writes a small website into `OUT`: what is committed, with every committed submodule that is checked out, and nothing else: no change that waits, no name of a new file, no address on your computer. A submodule comes at the commit it stands at; the command says so when the repository around it names another one. It also names each library whose forms came along, and where they are from. A library beside the folder comes only when its remote says that it is the one meant; one without a remote only when your folder has none either. `my-folder` is a whole repository, not a folder inside one. Whoever has the page can read all these files, so look first at what is in them. It needs a web server, any will do: `python3 -m http.server -d OUT`.

The website alone opens a private GitHub repository too, also on a phone: tap the name at the top left, then "A private repository", and type in a token of yours that may only read that repository's contents. The token goes only to GitHub and is gone when you reload. Tried so far against a made-up GitHub, not with a real token.

## Two faces

From the example “An evening out”:

| The concept | Its body |
|---|---|
| "Split the bill evenly, and lose no cent" | `thoughts/split-evenly.toml` |
| a kind of thing: a rule | `forms/rule.toml`: what a rule must say, and how it is drawn |
| the same rule in Python, and in JavaScript | `shares.py`, `shares.js`, both saying `makes_real = "split-evenly"` |

An idea stands once. It can have many bodies, in any language or technology, and each of them says which idea it serves. If the idea gives examples as values, `kindfold try` runs every body against them. A language is a form, too: `forms/python.toml` says how a program in Python is called.

## The forms lie apart

A project's own kinds lie side by side in one flat folder, `forms/`. More come from libraries: a project lists the ones it uses, as a program lists its imports, and [says which words it takes](LANGUAGE.md). A form says what this kind of thing is, what it must say, and how it is drawn. **The program knows no kind by name**, and no way of drawing beyond boxes, small tables and lines: swimlanes, a time scale or a choice side by side come from a [library](https://github.com/KindFoldMap/kindfold-library), too. Such drawing code runs locked in: it reaches no file and no address, and after a few seconds it is stopped. Do you need a kind that nobody thought of? Add a file to `forms/`, and it is drawn. The forms are concepts, too, so the same program draws them.

**You decide which libraries a project uses.** At the foot of the list of folders stands how many libraries are imported. A tap shows each one, where it is from, and which project takes how many of its words. Tap a project to change its list: take one off, put one on, or leave out single words. The map obeys at once, and it is only a proposal. A library that comes with somebody else's link waits for your "Load it" when a private repository or a folder of your own is open.

## On your own computer

The map needs nothing of this. The program checks a folder against its forms, runs its examples, and draws the folder as one long page.

It needs Python 3.11 or newer, and nothing else.

```
git clone https://github.com/KindFoldMap/kindfoldmap && cd kindfoldmap
python3 -m kindfold draw . out      # then open out/index.html
python3 -m kindfold check .         # which promises are broken?
python3 -m kindfold try .           # do the programs do what their idea says?
python3 -m kindfold new                                    # which kinds, links and questions there are
python3 -m kindfold new idea my-folder/my-first-thought   # an empty concept with all it must say
```

A folder of your own begins with one file:

```
my-folder/about.toml

is      = "picture"
name    = "our summer"
promise = "everybody comes, and nobody plans alone"

[uses]
thinking = "KindFoldMap/kindfold-library/thinking"
```

The words "picture" and "idea" come from that library; the program fetches it once. Any other library, or your own `forms/`, does as well.

In a repository of ordinary code none of this has to be seen: the same files may lie in a hidden folder, `.kindfoldmap/`, in each folder they speak about ([how](LANGUAGE.md#words-that-nobody-sees)). Only a file called just `about` can't be described so.

To use it anywhere, not only inside this repository: `pip install .` here, and then `kindfold draw my-folder out`. Take this way for folders of other people, too: `python3 -m` looks for programs in the folder you stand in first, the installed command doesn't.

**Your own folder as a website.** Copy [website-of-your-own-folder.yml](website-of-your-own-folder.yml) into your repository as `.github/workflows/pages.yml` and change the one name at its top, that of your folder. GitHub then checks and draws your folder at every push. This repository is drawn the same way at every push. The file to copy itself has not run on GitHub yet.

The whole language is described in [LANGUAGE.md](LANGUAGE.md).

## What is new, and what isn't

Own kinds, links and questions exist elsewhere: LikeC4 has them for software diagrams, JetBrains MPS for whole languages. If boxes and arrows for software are all you need, take LikeC4. What we didn't find on the pages we read, and what this is about: the folder itself is the nesting; a kind says what must be said; and one idea, with its examples, stands above its bodies in several languages.

## Maps to begin with

- **KindFoldMap itself** is this repository, and the map opens with it: what must stay true, what was weighed, the program, the website, and what is left to do. `read.toml` lies beside `read.py` and says what it is for.
- [**An evening out**](https://kindfoldmap.github.io/kindfoldmap/#KindFoldMap/kindfold-example): 24 concepts, from friends who share a bill down to one function in two languages. Begin here. [Its repository](https://github.com/KindFoldMap/kindfold-example)
- [**Our shared world**](https://kindfoldmap.github.io/kindfoldmap/#our-shared-world/our-shared-world): how an AI agent can take part in a chat or a call like everybody else. A design only; nothing of it is built or tried. It shows how far a folder carries: ideas, evenings told as stories, parts, contracts, experiments, a plan. [Its repository](https://github.com/our-shared-world/our-shared-world)

Each lies in a repository of its own. The map opens them like any other.

## What it can't do

- It doesn't check whether a design is good. It only sees what is missing, misspelt, or points at nothing.
- `try` calls one function with plain values: numbers, texts, lists. A program that waits, listens or talks to others needs tests of its own.
- `try` runs the code that lies in the folder. Use it only on folders you trust. `check` and `draw` never run anything, unless you write `--try` behind `draw`: then the results stand in the picture. The page tells the browser to run only its own script, so a picture or template from the folder can't bring one along. Symbolic links aren't followed.
- The map writes only into a folder of your own, only after a second press, and never commits. Boxes can't be moved by dragging them yet.
- The map reads classes and functions from the text, without running it. In unusual code it can miss some.
- Lines in ordinary repositories are the ones that can be read from the files: what imports what, and which text links to which file.
- The map was tried in Chrome and in WebKit, the engine of Safari, on Linux; an earlier version in Firefox, too. It opens on an iPhone, but not every button was tried there.
- Drawing code from a library can still fill the computer's memory within its few seconds and so end the browser's tab. Import only what you would open.
