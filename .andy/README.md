# Andy's branch

`andy` is the newest `main` with every open pull request of Andy's joined on top, drafts included. `STATE.md` lists them, and what was left out. This folder and the note at the top of `AGENTS.md` exist only on this branch.

## Run it

```sh
git fetch origin && git switch andy && git pull
npm install
PREPARE_ONLY="us/san-francisco us/berkeley" npm run dev
```

`PREPARE_ONLY` makes only the places you name. Without it the first start makes all of them, which takes long.

## Build something on it

1. `git switch andy && git pull && git switch -c my-change`. A branch can't be called `andy/something`, because git keeps `andy` as a file.
2. Work and commit there.
3. `node .andy/propose.mjs` puts only your own change on the newest main. It says when the change needs a pull request that isn't in main yet, and which ones change the same files.
4. Test that version, then add `--push`. It pushes `my-change-pr`.
5. Open the pull request from `my-change-pr` to `main`. Merge trains refuse one whose base was ever another branch.
6. After more commits on `my-change`, run it with `--push` again. The pull request's branch only moves forward.

Once the pull request is open, the next build has it too.

## Build the branch again

```sh
node .andy/build.mjs          # only looks
node .andy/build.mjs --push
```

- It reads the open pull requests of `andyszy` from GitHub, with one request, and never changes them or their branches.
- It moves forward only, so `git pull` always works. A closed pull request disappears from the files.
- **It stops if somebody committed straight to `andy`,** so nothing is lost. Move that work to a branch.
- **Clashes:** it joins lists in JSON row by row, trees one by one, and long lines word by word. Where only a person can tell, it leaves that pull request out and writes the clash to `open/NUMBER.json`. Write the right text to `resolutions/KEY.txt`, with the key of the clash, and build again.
- **A plain block under a 3D model** goes by itself, when one pull request draws the landmark and another one the block.
- `fixes/NUMBER.json` holds what git joined without a clash and still got wrong.
- `order.json` says which pull requests go first and last, and which stay out, as in `"leaveOut": { "1540": "why" }`.
- A pull request in `squash` in `order.json` comes in as files only, because its history holds something that must not travel on.
- After changing files in this folder, add `--tools-from-here`, or the build keeps the ones on the branch.

After a build, run `npm run typecheck -w site`, `npm test` and `npm run check`. A clean join can still be wrong.
