#!/usr/bin/env node
// Turns a branch that was built on `andy` into a pull request branch on the newest main, with only its own change. See README.md here.
//   node .andy/propose.mjs            tries it with the current branch and says what it finds
//   node .andy/propose.mjs --push     also pushes it, as NAME-pr or as --to NAME
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const run = (...a) => spawnSync("git", a, { encoding: "utf8", maxBuffer: 1e9 });
const git = (...a) => { const r = run(...a); if (r.status) throw new Error(`git ${a[0]}: ${r.stderr}`); return r.stdout.trim(); };
const stop = (why) => { console.error(why); process.exit(1); };
const at = process.argv.indexOf("--to"), branch = git("rev-parse", "--abbrev-ref", "HEAD"), to = at > 0 ? process.argv[at + 1] : `${branch}-pr`, REPO = "william-wei-zhu/opencities";
if (["HEAD", "andy", "main"].includes(branch)) stop("Work on a branch of your own first: git switch -c my-change");
if (["andy", "main", "slim"].includes(to) || !to) stop("Choose another name for the pull request's branch.");
if (git("status", "--porcelain", "--untracked-files=no")) stop("Commit your changes first.");
const remote = git("remote").split("\n").find((r) => new RegExp(`${REPO}(\\.git)?$`).test(git("remote", "get-url", r)));
if (!remote) stop(`No remote here is ${REPO}. This may be the old fork's folder.`);
git("fetch", "-q", remote, "+refs/heads/main:refs/andy/main", "+refs/heads/andy:refs/andy/old");

const from = git("merge-base", "refs/andy/old", "HEAD"), files = git("diff", "--name-only", "--no-renames", from, "HEAD").split("\n").filter(Boolean);
if (!run("log", "-1", "--format=%(trailers:key=Built-by)", from).stdout.trim()) stop("This branch wasn't started from andy, so open its pull request as usual.");
if (!files.length) stop("This branch changes nothing.");
if (files.some((f) => f.startsWith(".andy/"))) stop("This branch changes .andy, which must never reach main. Take that out first.");
/** Which pull requests on andy also change these files. */
const main = git("merge-base", "refs/andy/main", from), others = (fs) => {
  const hits = new Map();
  for (const l of git("log", "--format=%H%x09%s", `${main}..${from}`).split("\n")) {
    const [, sha, n] = /^(\w+)\tJoin (#\d+)/.exec(l) ?? [];
    if (!sha || hits.has(n)) continue;
    const own = new Set(git("diff", "--name-only", "--no-renames", `${sha}^1`, sha).split("\n")), both = fs.filter((f) => own.has(f));
    if (both.length) hits.set(n, both);
  }
  return [...hits].map(([n, both]) => `  ${n}: ${both.slice(0, 4).join(", ")}${both.length > 4 ? ` and ${both.length - 4} more` : ""}`);
};
const r = run("merge-tree", "--write-tree", "--name-only", "--no-messages", `--merge-base=${from}`, "refs/andy/main", "HEAD"), [tree, ...clash] = r.stdout.trim().split("\n");
if (r.status > 1) throw new Error(r.stderr);
if (r.status) stop(`It doesn't fit on main alone, because it builds on work that isn't there yet:\n${clash.map((c) => `  ${c}`).join("\n")}\nThese pull requests change the same files:\n${others(clash).join("\n") || "  none"}\nWait until they are in main and andy was built again, or write the change without them.`);

const was = run("ls-remote", "--exit-code", remote, `refs/heads/${to}`).stdout.split("\t")[0], parents = [];
if (was) { git("fetch", "-q", remote, was); if (tree === git("rev-parse", `${was}^{tree}`)) { console.log(`${to} already holds this.`); process.exit(); } parents.push(was); if (run("merge-base", "--is-ancestor", "refs/andy/main", was).status) parents.push(git("rev-parse", "refs/andy/main")); }
else parents.push(git("rev-parse", "refs/andy/main"));
const words = git("log", "--reverse", "--no-merges", "--format=%B", `${from}..HEAD`), commit = git("commit-tree", tree, ...parents.flatMap((p) => ["-p", p]), "-m", words || branch);
git("update-ref", "refs/andy/proposed", commit);
console.log(`${files.length} files fit on main:\n${files.slice(0, 20).map((f) => `  ${f}`).join("\n")}${files.length > 20 ? `\n  and ${files.length - 20} more` : ""}`);
const near = others(files);
if (near.length) console.log(`These open pull requests change the same files, so check that yours works without them:\n${near.join("\n")}`);
console.log(`\nIt fits as text, which doesn't prove that it works. Test it alone: git worktree add ../opencities-${to.replaceAll("/", "-")} refs/andy/proposed`);
if (process.argv.includes("--push")) { git("push", remote, `${commit}:refs/heads/${to}`); console.log(`Pushed. Open the pull request from ${to} to main, never to andy.`); } else console.log("Not pushed. Run it again with --push.");
