#!/usr/bin/env node
// Builds the branch `andy` again: the newest main with every open pull request of Andy's on top. See README.md here.
// It works on git's data only, so it never touches your files, and it never changes a pull request or its branch.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { clearBlocks, joinFile } from "./join.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), REPO = "william-wei-zhu/opencities", WHO = "andyszy", MARK = "Built-by: .andy/build.mjs", push = process.argv.includes("--push"), local = process.argv.includes("--tools-from-here");
const TOP = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: HERE, encoding: "utf8" }).trim();
const run = (args, o = {}) => spawnSync("git", args, { cwd: TOP, maxBuffer: 1e9, ...o });
const git = (args, o) => { const r = run(args, o); if (r.status) throw new Error(`git ${args[0]}: ${r.stderr}`); return r.stdout.toString().trim(); };
const stop = (why) => { console.error(why); process.exit(1); };

const remote = git(["remote"]).split("\n").find((r) => new RegExp(`${REPO}(\\.git)?$`).test(git(["remote", "get-url", r])));
if (!remote) stop(`No remote here is ${REPO}. This may be the old fork's folder.`);
let list;
if (process.env.PRS) list = JSON.parse(readFileSync(process.env.PRS));
else list = JSON.parse(execFileSync("gh", ["api", `repos/${REPO}/issues?creator=${WHO}&state=open&per_page=100`, "--jq", "[.[]|select(.pull_request)|{number,title,draft}]"], { encoding: "utf8" }));
if (list.length === 100) stop("There are 100 or more open pull requests, so this needs to read a second page.");
// The order: `first` in order.json, then the rest by number, then `last`.
const order = JSON.parse(readFileSync(join(HERE, "order.json"))), place = (n) => (order.first.includes(n) ? order.first.indexOf(n) - 1e6 : order.last.includes(n) ? order.last.indexOf(n) + 1e9 : n);
list = list.filter((p) => !order.leaveOut[p.number]).sort((a, b) => place(a.number) - place(b.number));
const old = run(["ls-remote", "--exit-code", remote, "refs/heads/andy"]).status === 0;
git(["fetch", "-q", remote, "+refs/heads/main:refs/andy/main", ...(old ? ["+refs/heads/andy:refs/andy/old"] : []), ...list.map((p) => `+refs/pull/${p.number}/head:refs/andy/pr/${p.number}`)]);
const main = git(["rev-parse", "refs/andy/main"]), before = old && !process.argv.includes("--fresh") ? git(["rev-parse", "refs/andy/old"]) : null;
if (before) {
  const own = git(["log", "--first-parent", "--format=%H%x09%s%x09%(trailers:key=Built-by,separator=%x20)", "-30", before]).split("\n").map((l) => l.split("\t")), built = own.findIndex((l) => l[2]);
  const loose = own.slice(0, Math.max(0, built)).filter(([sha]) => git(["diff-tree", "--no-commit-id", "--name-only", "-r", "-m", sha]).split("\n").some((f) => f && !f.startsWith(".andy/")));
  if (built < 0 || loose.length) stop(`Somebody committed straight to andy, and building again would lose it. Move these to a branch with a pull request of their own first:\n${(built < 0 ? own : loose).map((l) => `  ${l[0].slice(0, 9)} ${l[1]}`).join("\n")}`);
}

const work = mkdtempSync(join(tmpdir(), "andy-build-")), env = { ...process.env, GIT_INDEX_FILE: join(work, "index") }, report = [], left = [], openDir = join(HERE, "open");
rmSync(openDir, { recursive: true, force: true });
const known = (key) => { const f = join(HERE, "resolutions", `${key}.txt`); return existsSync(f) ? readFileSync(f, "utf8") : null; };
let tip = main;
try {
  for (const p of list) {
    const sha = git(["rev-parse", `refs/andy/pr/${p.number}`]), r = run(["merge-tree", "--write-tree", "-z", "--no-messages", tip, sha]);
    if (r.status > 1) { left.push({ ...p, why: r.stderr.toString().trim() }); continue; }
    const [tree0, ...entries] = r.stdout.toString().split("\0").filter(Boolean), files = new Map(), notes = [], open = [];
    let tree = tree0;
    for (const e of entries) { const [, mode, blob, stage, path] = /^(\d+) (\w+) ([123])\t([^]+)$/.exec(e); files.set(path, { ...files.get(path), [stage]: { mode, blob } }); }
    if (files.size) {
      git(["read-tree", tree], { env });
      for (const [path, f] of files) {
        if (!f[2] || !f[3]) { // One side took the file away, and it stays away.
          git(["update-index", "--force-remove", "--", path], { env }); notes.push(`${path}: one side deleted it`); continue;
        }
        const read = (s) => (f[s] ? run(["cat-file", "blob", f[s].blob]).stdout : null), j = joinFile(path, read(1), read(2), read(3), known);
        notes.push(...j.notes.map((n) => `${path}: ${n}`)); open.push(...j.open.map((o) => ({ path, ...o })));
        const blob = git(["hash-object", "-w", "--no-filters", "--stdin"], { input: j.bytes });
        git(["update-index", "--add", "--cacheinfo", `${f[3].mode},${blob},${path}`], { env });
      }
      if (open.length) {
        mkdirSync(openDir, { recursive: true }); writeFileSync(join(openDir, `${p.number}.json`), JSON.stringify(open, null, 2));
        left.push({ ...p, why: `clashes in ${[...new Set(open.map((o) => o.path))].join(", ")}` }); continue;
      }
      tree = git(["write-tree"], { env });
      for (const path of [...files.keys()].filter((f) => /^places\/[^/]+\/[^/]+\/scene\.json$/.test(f))) {
        const read = (f) => run(["show", `${tree}:${f}`]).stdout.toString(), names = git(["ls-tree", "--name-only", tree, path.replace("scene.json", "models/")]).split("\n").filter((f) => f.endsWith(".json")), text = read(path);
        const cleared = names.length && text && clearBlocks(JSON.parse(text), names.map((f) => JSON.parse(read(f)))); if (!cleared) continue;
        git(["update-index", "--cacheinfo", `100644,${git(["hash-object", "-w", "--no-filters", "--stdin"], { input: JSON.stringify(cleared.scene) + (text.endsWith("\n") ? "\n" : "") })},${path}`], { env });
        notes.push(`${path}: took out the plain blocks under 3D models: ${cleared.taken.join(", ")}`);
      }
      tree = git(["write-tree"], { env });
    }
    // Where git joined two changes without a clash and the result is still wrong. A line that is gone needs no fix anymore.
    const fixes = join(HERE, "fixes", `${p.number}.json`);
    if (existsSync(fixes)) {
      git(["read-tree", tree], { env });
      for (const { path, find, put: by } of JSON.parse(readFileSync(fixes))) {
        const text = run(["show", `${tree}:${path}`]).stdout.toString();
        if (text.split(find).length !== 2) { notes.push(`${path}: a fix in .andy/fixes/${p.number}.json no longer applies`); continue; }
        git(["update-index", "--cacheinfo", `100644,${git(["hash-object", "-w", "--no-filters", "--stdin"], { input: text.replace(find, () => by) })},${path}`], { env });
        tree = git(["write-tree"], { env }); // so that the next fix of the same file sees this one
      }
      tree = git(["write-tree"], { env });
    }
    if (tree === git(["rev-parse", `${tip}^{tree}`])) { report.push({ ...p, sha, inside: true, notes }); continue; }
    // One in `squash` has something in its history that must not travel on, so only its files come.
    tip = git(["commit-tree", tree, "-p", tip, ...(order.squash.includes(p.number) ? [] : ["-p", sha]), "-m", `Join #${p.number}: ${p.title}`]);
    report.push({ ...p, sha, notes });
  }
  // The tools, and the lines for agents, live only on this branch.
  const from = local || !before ? null : `${before}:.andy`;
  git(["read-tree", tip], { env });
  git(["rm", "-rq", "--cached", "--ignore-unmatch", ".andy"], { env });
  const put = (path, bytes) => git(["update-index", "--add", "--cacheinfo", `100644,${git(["hash-object", "-w", "--no-filters", "--stdin"], { input: bytes })},${path}`], { env });
  if (from) git(["read-tree", "--prefix=.andy/", from], { env });
  else for (const f of ["build.mjs", "join.mjs", "propose.mjs", "README.md", ".gitignore", "agents.md", "order.json", ...["resolutions", "fixes"].flatMap((d) => (existsSync(join(HERE, d)) ? readdirSync(join(HERE, d)).map((x) => `${d}/${x}`) : []))]) put(`.andy/${f}`, readFileSync(join(HERE, f)));
  const words = [`main: ${main.slice(0, 9)}`, "", ...report.map((p) => `#${p.number}${p.inside ? " (came in with another one)" : ""} ${p.sha.slice(0, 9)} ${p.title}${p.notes.map((n) => `\n    ${n}`).join("")}`), ...(left.length ? ["", "Left out:", ...left.map((p) => `#${p.number} ${p.title}: ${p.why}`)] : [])].join("\n");
  put(".andy/STATE.md", Buffer.from(`# What is in this build\n\n${words}\n`));
  const lines = run(["show", from ? `${from}/agents.md` : ""]), agents = from ? lines.stdout.toString() : readFileSync(join(HERE, "agents.md"), "utf8");
  put("AGENTS.md", Buffer.from(git(["show", `${tip}:AGENTS.md`]).replace(/^(# .*\n)/, `$1\n${agents}`) + "\n"));
  const tree = git(["write-tree"], { env });
  if (before && tree === git(["rev-parse", `${before}^{tree}`])) { console.log("andy is up to date."); process.exitCode = 0; }
  else {
    // The old build is the first parent, so everybody's `git pull` moves forward, also when a pull request was closed.
    const commit = git(["commit-tree", tree, ...(before ? ["-p", before] : []), "-p", tip, "-m", `Build andy: main and ${report.length} pull requests`, "-m", words, "-m", MARK]);
    git(["update-ref", "refs/andy/new", commit]);
    console.log(`${words}\n\nBuilt ${commit}`);
    if (push) { git(["push", ...(!before && old ? [`--force-with-lease=refs/heads/andy:${git(["rev-parse", "refs/andy/old"])}`] : []), remote, `${commit}:refs/heads/andy`]); console.log("Pushed to andy."); } else console.log("Not pushed. Look at refs/andy/new, or run this again with --push.");
  }
  if (left.length) console.log(`\n${left.length} left out. Their clashes are in .andy/open/. For each, write the right lines to .andy/resolutions/KEY.txt.`);
} finally { rmSync(work, { recursive: true, force: true }); }
