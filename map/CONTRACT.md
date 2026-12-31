# The map: who gives what to whom

The website opens any repository or folder in the browser and shows it as one nesting map. No server, no login, nothing to install. Plain JavaScript modules, no libraries. What was opened never leaves the browser.

## read.js: from files to a tree
- `fromGitHub("owner/repo", {branch, token, say})` → `Files`. With a `token` (typed in by the person, fine-grained, "Contents: Read-only") a private repository opens too: list and texts then come from `api.github.com` alone, no redirect is followed, nothing is cached, jsDelivr is never asked, and the token stands in no error, no address and no `Files`. An error with `private: true` means a (better) token could help. Without a token: The list comes from `api.github.com/repos/O/R/git/trees/BRANCH?recursive=1`, texts from `raw.githubusercontent.com`. `say(text)` reports progress.
- `fromPicker(handle)`, `fromInput(fileList)`, `fromDrop(dataTransfer)` → `Files`: a folder of one's own computer.
  With a `.git` in it (git.js reads it in the page, nothing is run) or through `kindfold open` (live.js), `Files` has more: `live` (the word of `kindfold open`, else true), `commit`, `changed: [{path, how: 'edit' | 'add' | 'remove' | 'move', to?, size?}]` against the last commit, `now(path)` → the text as it lies in the folder, and, if the browser can follow, `watch(fn)` → `stop()`: fn gets fresh `Files` after each change. What .gitignore names never appears; only a list of ignored files that lies outside the folder can't be seen by the page.
- A folder chosen or dropped in Chrome or Edge has `files.handle`, and with a .git also `files.ignores(path)`. Then write.js can put a proposal into it: `plan(proposal)` → `[{do: 'new' | 'change' | 'remove', path, before?, after?}]` for the button that names the files; `write(files.handle, proposal, files.ignores)` at once in the click → `{done: [path], left: [[path, why]]}`. An error means that nothing was written. Nothing is committed. After `done`, take the person's own steps out of the proposal: `watch` brings them back as changes in the folder.
- `Files = {name, at, list: [{path, size}], cut, text(path) → Promise<string>, bytes(path) → Promise<ArrayBuffer | Uint8Array>}`; `bytes` is for pictures (picture.js: measured before they are unpacked, an SVG only through an img and only if nothing in it repeats, moves or filters); `at` = "github:owner/repo@COMMIT" (the full commit, and texts come from it, so a link shows the same tomorrow) or "folder:name". `text` gives the file exactly (bytes read as strict UTF-8, a BOM kept) and rejects what is no text. `cut` = true when GitHub sent only a part of the list; the page says so, and also that GitHub answers about 60 questions an hour without a login. Left out: `.git`, `node_modules`, build output, whatever is no plain file.
- Branches and commits: `versions(files, {token})` → null, or `{now: {id, name?}, first, branches: [{name, id}], tags, more, commits(name or id) → Promise<[{id, says, when, who}]>}`. On GitHub it costs three questions, and one for each `commits`: only on a tap. Opening one: `fromGitHub(repo, {branch: id or name})`, or in a folder `files.version(id)` → `Files` of that commit alone, without `changed`, `watch` and `handle`.
- A repository inside this one: `Files.subs` = `[{path, id, open?, why?}]`. `openSubs(files, {most, say})` opens the first four, `openSub(files, path)` one; both give fresh `Files` for `read`. Its box then has `node.sub`, and its own forms and libraries. One question to GitHub each; what lies elsewhere stays closed and says why. "kindfold open" doesn't open them yet.
- `read(files, {say})` → `World`:
  `World = {name, at, files, root, nodes: [Node], forms: {kinds, links, views}, wrong: [[path, what]]}`
  `Node = {i, path, name, kind, colour, says, data, texts: [[file, text]], size, kids: [Node], up, links: [{name, to: Node, says, colour, dashed}]}`
- EVERY repository works: a folder is a node (kind "folder"), a file a node (kind "file"), and in a code file each class and function a node (kind "class", "function"). `says` = `promise` from about.toml, else the first plain sentence of the README, else of the docstring or head comment.
- With KindFoldMap files (`about.toml`, `NAME.toml` with `is`) the same rules hold as in read.py, forms and colours too.
- Hidden words (home.js, the one place with the folder's name): `HOME/about.toml`, `HOME/add.py.toml`, `HOME/forms/`. A described file is a concept whose `path` and `file` are those of its description, with the file itself as its only box inside; `node.of` is the path of that file. `describing(node)` is null where nothing can be written, also for a file called just `about`. To move, rename or remove it, propose that on `node.of`: the description goes along in the same step.
- `describing(node)` → the path of the file where the words about a box lie, or would go; null if nothing can be written about it. Is it there already? `proposal.now().has(path)`: then `edit`, else `add`.
- `links`: those written in TOML; and found ones: "imports" (between files of this repository), "mentions" (a Markdown link to a file here).
- `node.load()` → Promise: texts and code pieces that were not fetched yet. A big repository is first shown from the list alone.

## draw.js: from the tree to the map
- `new NestingMap(canvas, {onSelect(node), onOpen(node)})`; `.show(world)`, `.go(node)`, `.changed(node)`, `.lines(namesOrNull)`, `.marks(proposal)`, `.dim(set | null)`.
- The whole at once in the beginning; wheel, two fingers and double tap zoom, dragging moves. Zooming is distance only: at every distance the same things are drawn in the same places, each box as big as what is in it, its name in a strip of its own. How the inside lies comes from `n.lay` = down, right or bag.

## propose.js: changes that are proposed, not made
- `new Proposal(world)`; `.edit(path, newText)`, `.add(path, text)`, `.remove(path)`, `.move(path, newPath)`, `.note(path, text)`, `.list` = `[{do, path, to, before, after, note}]`.
- Undo and redo: `.canBack`, `.canForth` → the step that would go or come, or null; `.back()`, `.forth()` (a Promise); `.without(i)` takes one out of the middle. `.undone` holds what was taken back; hand it on when a new `Proposal` takes the place of the old one. `.undo()` drops the last step for good, for the page's own use. `said(step)` → "change README.md"; `undoKey(event)` → 'back', 'forth' or null.
- What changes, before and after (review.js): `review(proposal)` → Promise of `[{do, path, from?, said, notes, no?, places: [{line, now, before: [line], after: [line], cut?, ends?}]}]`. The form on GitHub says the same, and keeps the patch folded away at its end.
- Nothing is proposed on a repository inside this one: `put` refuses it with a sentence.
- `.patch()` → text for `git apply`; `.link()` → an address that opens the same map with the proposal on it (packed into the part behind `#`, no server); `.fromLink(hash)`; `.issue()` → address of a new GitHub issue with the proposal filled in, which the person sends themselves.
- `Proposal.where(hash)` → the `at` of a link, or null: what has to be opened first. A link looks like `#at=...&p=...`.
- Everything that needs a text returns a Promise: edit, add, remove, move, patch, link, fromLink, issue.
- It writes nothing itself; only write.js does, after the press on a button that names the files.

## index.html and app.js: the page around it
- Every foreign text goes in by textContent or onto the canvas, never as HTML. The page may talk only to itself, api.github.com, raw.githubusercontent.com and, only when GitHub's limit is reached, jsDelivr (data.jsdelivr.com, cdn.jsdelivr.net).
- `own.json` beside the page holds this repository, so the first map needs no question to GitHub.
