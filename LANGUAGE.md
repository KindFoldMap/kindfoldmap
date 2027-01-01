# The language

Work in progress. Everything here can still change.

KindFoldMap is a language with two faces.

- **A concept** is anything worth a name: a big picture, a thing somebody does, a question, a task, a part of a program, one function.
- **Its body** is a folder or a file. That is where the concept lies, what it holds, and what it says about itself.

Between both stands the **form**: what this *kind* of concept is, what it must say, what may lie inside it, and how it is drawn. A project's own forms lie side by side in one flat folder, `forms/`; more come from the libraries on its list. The drawing program knows no kind by name. A new kind is a new file in `forms/`, never a change in the program.

## A concept

A folder with an `about.toml`, or a single `NAME.toml` beside it. Both mean the same. A file can grow into a folder when it gets something inside, and nobody who points at it has to change.

```toml
is      = "part"                 # its kind: a file in forms/
name    = "wait for a gap to speak"
promise = "finds the moment when I can be heard"
talks_to = ["notice-who-is-speaking"]     # a link: the folder or file name of another concept
```

- **Inside** = lies in its folder. Nesting is never written down a second time.
- **Links** go across: one name, or a list of names. A name that stands twice in the tree is written with its parent, `parent/name`.
- **A link can speak:** `{to = "oven", says = "if the dough is too wet"}` instead of the bare name. It can say more, if its form knows the fields: `{to = "adapter", says = "messages", over = "a socket"}`. And a link may stand inside a link: `keeps = "the-agreement"` in there says which agreement holds for *this* connection.
- **A link can cross the border of a repository:** `"our-shared-world/room//door"` is the box `door` in the repository `our-shared-world/room`; behind the `//` stands a name as above, `parent/name` too, and with nothing behind it the whole repository is meant. `"../room//door"` is the same for the repository of the same owner beside this one: written so, a design in several repositories never names its owner.
  ```toml
  talks_to = [{ to = "../room//door", says = "somebody wants to come in" }]
  ```
  In a map that holds both, each as a git submodule, the line runs to the box itself. Opened alone, a project shows the other one at its edge as a dashed box. Which commit is meant is never part of the name: the outer repository says it. `kindfold check` follows such a link into every repository that lies inside this one or beside it.
- **A link can say which version of the other end this side was built for:** `built_for`, on every link, in one repository or across two.
  ```toml
  makes_real = { to = "../contract//terms", built_for = "1.2" }
  ```
  It is text, in quotes: a version, a tag or a commit (7 signs of it or more). The other end says what it is now with `version = "1.4"` in its own `about.toml` or `NAME.toml`; without one, the nearest box around it in its repository that gives a version speaks for it. If none does, the tags of its repository are compared with the commit it stands at. A commit is always compared with that commit. `v1.2` and `1.2` are the same; which of two versions is newer is never worked out.
  If they differ, the line carries a "!" and it and its box say "built for 1.2, now 1.4". Where the newer version stands in another box than the one the link names, that box is named too, "now 1.4 (in The contract)"; a tap on the sign at the box leads there. What can't be found out carries a "?" and says "not known", with the reason; nothing is guessed. `kindfold check` lists both as remarks: they are worth a look, but no broken promise.
- **A link can name a page on the web:** `"https://example.org/spec"` in place of a name, also as `{ to = "https://example.org/spec", says = "the rules it follows" }`. It is no box and has no line: it stands as a small sign, "↗ example.org", at the lower edge of the box that names it, and opens in a new tab after a tap. The map never fetches it, so nobody checks whether the page is there. Only a plain `https://` address is taken, without a name or password before the host; `http:`, `javascript:`, `data:` and every other scheme are a broken promise. `built_for` says nothing about a page on the web.
- **The body in a technology** is any other file: `add.py` beside `add.toml` belongs to `add`; every other file belongs to the folder it lies in. It is shown as code, word by word.
- **Long text** stands in `.md` files in the same folder. README.md comes first.
- `version` says which version a concept is, as text. It holds for everything inside that gives none of its own.
- `order` sorts brothers; without it, by name.

## Words that nobody sees

A folder of ordinary code can have all of this without one more file to be seen. In any folder, `.kindfoldmap/` may hold:

| File | What it speaks about |
|---|---|
| `.kindfoldmap/about.toml` | this folder |
| `.kindfoldmap/add.py.toml` | the file `add.py` beside `.kindfoldmap/`; always the whole file name |
| `.kindfoldmap/forms/` | the project's own kinds, as in `forms/` |

- **Where it lies.** In the folder it speaks about, not in one place at the top: what changes together lies together. A folder speaks for itself, in its own `.kindfoldmap/about.toml`, never from the folder above.
- **What stands in it** is the same as in the open files, `[uses]` too. A file without `is` is a `thing`.
- **Links** find such a file by its name, `add.py`, and as `add` where only one is meant.
- **Folders on the way** need no words. When the first folder has some, `src/api/.kindfoldmap/` is found, and `src` is drawn as a plain box.
- **A project inside a project.** Below a folder that says nothing about itself, a folder with its own kinds or its own `[uses]` begins anew: it keeps its own words, hidden or open, as if it were opened alone. One that only describes stays a part of the outer project.
- **One name is taken.** A file called just `about`, without an ending, can have no hidden description: `.kindfoldmap/about.toml` is the folder's.
- **Safari's folder chooser** hands over no hidden files, so these words are missing there, and the map says so. `kindfold open` and GitHub show them.
- **Both ways go together.** A `.toml` that *is* the thing, an idea or a task, stays open: there the file is the content. If an open and a hidden file say the same thing, the hidden one counts, and `check` names the other. It also names words about a file that is gone.
- **`kindfold new KIND src/add.py`** writes `src/.kindfoldmap/add.py.toml`. For a folder it does as the nearest folder above does, open or hidden.

## A form

`forms/part.toml`

```toml
is       = "kind"
says     = "a piece inside one program, with one promise"
like     = "thing"               # takes over everything of that form, and may change it
face     = "design"              # idea, design or code: how close to a machine
holds    = ["class", "function"] # which kinds may lie inside; missing = any
must     = ["promise"]           # without it, check says so

[fields.tests]                   # a field that this kind knows
says  = "names of its tests"
show  = "count"                  # text, list, count, pairs, files, table, bars, code, hidden
label = "tests"
one_of = ["yes", "no"]           # left out: anything

[draw]
as     = "box"                   # box, row, steps, chip, hidden
colour = "#1f5fbf"
kids   = "bag"                   # how its inside lies: down (one below the other), right (one after the other), bag (things without an order)
columns = 3                      # at most so many side by side, fewer where it is narrow; left out: as many as fit
```

**What one can do with a box.** A kind can say what somebody may do with such a box on the map, each with a name of its own:

```toml
[does.finish]
label = "Tick it"                # what stands on the button
undo  = "Open it again"          # the same button, once it is done
says  = "it is done"             # explains it, for whoever looks at the library
flips = "done"                   # the one field it changes: says nothing, or yes

[does.say_why]
label = "Say what you saw"
asks  = "What did you see?"      # stands above the line one writes in
sets  = "saw"                    # another field: it gets what somebody writes
```

- Each names one field, with `flips` or with `sets`. The field has to be one that the kind knows. What belongs to the language, a relationship, and what programs are tried by can't be changed that way; `check` names it, and the map looks again at the moment of the tap, with the words of the project.
- The button stands in the card of the box. Where a drawing shows a field as a tick, a tap on the tick does what `flips` that field, as long as the tick is large enough on the screen for a finger; where it is smaller, the tap opens a card, as anywhere else on a box. The drawing only names the field; the map says whether the tick is set.
- A tap is a proposal like any other change, and ↶ takes it back. Two taps one after the other leave the file as it was.
- **A tap never deletes what somebody wrote.** It changes a field that says nothing, `false` or `true`. Where that field holds a sentence, a date, a number or a list, the box counts as ticked, a tap changes nothing, and the card says which line to call what. So give the sentence a field of its own, as above: writing there never ticks, and a tick never touches it. `check` names the files and the kinds where it isn't so. A remark behind the value (`done = true  # paid in cash`) stays, too: opened, the line says `false`.
- A kind that is `like` another one can do the same. `drop = ["does.finish"]` takes one away, `drop = ["does"]` all of them.
- What came with a link and would change what a tap does waits until somebody says “Load it”.
- A word that this version doesn't know: that one thing isn't offered, and the card says so.

**Bars.** `show = "bars"` draws rows of `{who, from, to, what, why}` on one scale, one line for each `who`; `unit = "s"` writes the unit beside the numbers.

**Being like another one.** `must` adds up (`drop = [...]` takes one away), `fields` and `does` join one by one, `draw` is overwritten value by value. Wherever a form names kinds (`holds`, `to`, `of`, `shows`), every kind that is like them counts, too. So a new kind never changes an old file.

**The sidebar.** `side = ["chosen", "because", "links", "inside"]` says what one reads beside the map after a tap on a box of this kind, and in which order. Each word is a field, a relationship (both ends of it) or a question, or one of these: `fields`, `links` and `questions` for all of them, `inside`, `texts`, `lay`, `libraries`, and `kind` for what the form itself says about the kind. What the list leaves out stands below it under "Also in here"; only a field with `show = "hidden"` stays away. A form of your own with `like` and another `side` changes the order that a library gives.

**Why.** `why = "..."` in a form says once, for every concept of that kind, why the kind is worth having. The sidebar shows it where `kind` stands.

**The other end.** `back = "comes before"` in the form of a link is what the sidebar calls it when one looks from the other side.

**A good start.** `example = '...'` in a field shows `new` the shape of its value. `starts = '''...'''` is what `new` writes into an empty concept of that kind.

**An example to look at.** `example = '''...'''` in the form of a kind, above its first table, is one such box, written as its own file would say it, without `is` and without `draw`:

```toml
example = '''
name    = "Split the bill evenly"
promise = "nobody has to do sums at the table"
who     = "Mira"
'''
```

Whoever taps on “What it brings” beside a library sees it drawn there, before a box of their own is of that kind. `check` holds it against the form like any other box. It counts for this kind alone, not for those that are `like` it.

**When a shape isn't enough.** Beside `forms/recipe.toml` may lie `forms/recipe.html`, a piece of page with holes: `{name}`, `{kind}`, `{fields}`, `{links}`, `{text}`, `{inside}`, or the name of any field. What people wrote is put in as text, never as page. There is no logic in it.

**Forms are concepts, too.** `forms/kind.toml`, `link.toml` and `view.toml` say what a form has to say. So the program can check and draw `forms/` like any other folder.

**Many lines.** `line` says how one line looks, `together` how many of them lie. With `"cable"`, which holds when nobody says anything, each is a thin strand, and those that go the same way lie side by side and leave one after the other. The streets between the boxes are laid out wide enough for the lines inside a folder that stand in its files. A folder can say it in the `[draw]` of its `about.toml` for all lines between the things in it, and a kind for every box of its sort; the innermost box around both ends that says it wins, then the form of the link.

A single concept may have a `[draw]` of its own, too: it changes only what it names, for instance `kids = "down"` for this one alone. On the map a long row or column goes on in the next line, like a text, and an arrow leads there; `fold = false` beside `kids` keeps it in one. The first folder can say there which question its picture opens with, `opens = "what-comes-first"` (the name of a view); left out, it opens with the first one in order.

**Found, not written.** Some concepts lie in a text already, such as the functions in pseudocode. A form can say how to find them; then nobody writes them down twice.

```toml
[found]
in      = ["inside.md"]          # in which texts
of      = ["part", "class"]      # inside which kinds
pattern = '^def (?P<name>\w+)\((?P<takes>.*?)\)'    # each named group becomes a field
```

## The list of imports

A few words belong to the language itself, as a grammar does: `kind`, `link`, `view`, `shape`, `technology`, `thing`, `like`, and two technologies, `python` and `javascript`. Every other word a project makes itself, in its `forms/`, or takes from a **library**. Its list stands in its first `about.toml`:

```toml
[uses]
software = "ada/words/software@v1.2"                                        # owner/repository/folder@version, on GitHub
kitchen  = "./kitchen"                                                     # a folder of this repository
thinking = {from = "../more-words/thinking", take = ["idea", "question"]}  # only these; the repository beside this one
telling  = {from = "ada/words/telling@v1.2", leave = ["timeline"]}         # all but these
```

- **Only what is on the list is there.** No library comes by itself, also not the one we made; it is a suggestion like any other. A folder without a list and without `forms/` is still drawn: folders and files.
- **Which one is meant.** Your own form first, then the list, then the language. If two libraries bring the same word, the bare word means nothing: `check` names both, and you either take it from one alone, or write `is = "software:part"`. That way of writing always works, for links and views, too.
- **Inside a library its own words hold.** Its `part` stays its `part`, whatever you call so. What a library uses itself is not handed on to you. Only the words of the language are shared: if you make a `thing` of your own, everything is like yours.
- **Versions.** `@v1.2` is a tag, or write a whole commit. Without one you get the newest, and `check` remarks that it can change under you.
- **Beside.** `../more-words/thinking` is the folder beside your repository on a computer, and where it isn't there, or on GitHub, the repository `more-words` of the same owner. Further away no path leads.

**A library** is a folder with `forms/` in it, open or hidden, whose `about.toml` says what it gives. What isn't named there, nobody else sees:

```toml
gives = ["part", "talks_to"]
```

It may have a list of its own, and lie anywhere in a repository; several can lie side by side. From a library only these forms are read, and nothing in it is ever run by `check`, `draw` or `try`: a technology from a library is refused, because it names programs to start.

`check`, `draw`, `try`, `new` and `open` fetch what isn't here yet with your own git, and keep it in `~/.cache/kindfold/libraries` (or where `KINDFOLD_KEPT` says). `kindfold get FOLDER` fetches again what has no fixed version, and shows what each library gives. The map on the website reads libraries straight from GitHub, only those that everybody may see, and never sends a token along.

## A link

`forms/talks_to.toml`; its name is the field in the concept.

```toml
is     = "link"
says   = "asks the other one while it works"
back   = "is asked by"           # how the other end reads it
to     = ["part", "project"]     # which kinds may stand at the other end; missing = any
[draw]
line   = "arrow"                 # arrow, line, dashed, way, none
together = "cable"               # how several lie: cable (side by side, like a ribbon cable), apart (each by itself)
colour = "#16161a"

[fields.over]                    # what a single link may say, besides says
says  = "what carries it"
label = "over"
```

`line = "way"` doesn't go from the concept to each name, but from the first name to the second, to the third, and so on: a route. The same stop may come twice. It is drawn in the colour of the concept that names the stops; tap that one, and the stops are numbered.

## A view

One question, asked of every concept at once. A view is a file in `forms/`, too.

```toml
is     = "view"
asks   = "What happens if it dies?"
of     = ["project", "part"]     # whom it asks; missing = all but what was found in texts
look   = ["if"]                  # it is answered when one of these fields says something
words  = ["proposed", "guess"]   # or: one of these words stands in any field or text
above  = true                    # an answer of the folder above counts
shows  = ["project", "part"]     # which kinds are drawn, too: a question draws whom it asks, with the names of the folders around them; without a question, missing = all
faces  = ["idea"]               # or by depth: idea, design, code
back   = "makes_real"            # or: it is answered when somebody points at it with this link
missing = true                   # turned round: only the ones without an answer
silent = "nobody has thought of it"      # what stands there in red without an answer; "" = nothing, it is no hole
brief  = false                 # boxes show everything; left out: name, promise and answer, and all of it when tapped
lines  = ["talks_to"]            # links whose lines are switched on with it
order  = 3
```

## The two faces, joined

One link is special only by its meaning, not in the program: **makes_real**. A design makes an idea real, a class makes a design real. So one idea can have several bodies, in several languages or technologies, and each of them says which idea it serves. An idea can say what has to be true for every body: `examples = [{given = "…", get = "…"}]`. "What makes this idea real?" is then an ordinary view.

**Tried, not only said.** When the examples are values and not words, `kindfold try FOLDER` runs each program against them:

```toml
# thoughts/split-evenly.toml, the idea
examples = [{ total = 1000, people = 3, shares = [334, 333, 333] }]

# in-python/about.toml, one of its bodies, with shares.py beside it
takes      = "total: int, people: int"      # these go in; the one field left over has to come out
makes_real = "split-evenly"
# calls    = "shares"                       # the function's name; left out: the name of the file
```

`forms/python.toml` and `forms/javascript.toml` say how a program in that language is called (`is = "technology"`: `files`, `run`, `call`). A further language is one more file there, never a change in KindFoldMap. Three answers are possible: *right*, *wrong* with the example that didn't come out, and *not tried* with the reason, such as "no node on this computer". *Right* means right for these examples, no more. If several programs lie in the folder, `calls` names the one that is meant, and the others are its helpers. `check` and `draw` never run anything; `try`, and `draw FOLDER OUT --try`, which shows the results in the picture, do run the code that lies in FOLDER, so use it on folders you trust.

## What the program does

```
python3 -m kindfold check FOLDER          every broken promise, with file and field; ends with 1 if there is one
python3 -m kindfold try   FOLDER          runs each program against the examples of its idea; ends with 1 if one comes out wrong
python3 -m kindfold draw  FOLDER OUT      one page, no server, no network
python3 -m kindfold get   FOLDER          fetches the libraries on its list again, and says what each gives
python3 -m kindfold new                    which kinds, links and views there are
python3 -m kindfold new   KIND PATH       an empty concept of that kind, with everything it must say; for a file that is there already, hidden beside it
```

It needs Python 3.11 or newer, and nothing else. A form in FOLDER wins over a library, and a library over nothing: the words of the language stay.

## Between read and the others

`kindfold.read.load(folder)` gives a `World`; with `fetch=True` it may fetch libraries:

- `world.root`: the first concept. Each concept: `path` (relative), `key` (folder or file name), `kind`, `name`, `library` (which one its kind comes from, or ""), `data` (all fields as written; links under the names they have here), `text` (list of (file name, text)), `files` (the same for its body in a technology), `kids`, `up`, `file` (where its words lie, or ""), `of` (the file that hidden words speak about, or "").
- `world.kinds`, `world.links`, `world.views`: the forms by name, `like` already worked in.
- `world.find(name, from_concept)`: the concept a link means, or None; `world.ends(concept)`: its links as (link, form, name as written, concept or None, what it says); `world.page(name, concept)`: a link to the web, as (address, host, why it is refused), or None; `world.is_a(kind, [kinds])`; `world.wrong`: what can't be read; `world.remarks`: what is worth a look; `world.all()`: every concept.
