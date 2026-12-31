# Trains that leave continuously

Proposal only. Nothing here is built. **Measured** was read from GitHub, the Merge Marshal's status page or its code on December 28, 2026. **Calculated** follows from those numbers. **Assumed** is a judgment.

**Andy is right: trains should leave as soon as the last one finishes, with whatever is ready.** No timer and no minimum size. Copy the Marshal's rules, but don't run the program. Put them in OpenCities' own `auto-merge.mjs`, on GitHub's machines.

**No newer free tool is ready to replace that.** GitHub's own merge queue is the fallback, if the project moves to an organization. We don't recommend a paid queue.

One Marshal rule can't come along unchanged. It throws a train away when its base moves. Our `main` moves every 2.4 minutes, and a check takes 12.4 (both medians, measured).

## 1. How Marshal trains leave

Code is in rabbithole's `scripts/merge-marshal.mjs`, or `scripts/lib/mergeMarshal.mjs` where marked "lib".

| Question | What it does | Where |
| --- | --- | --- |
| When does a train leave? | At once, with everything admitted, up to 32. Between passes it waits 30 seconds, but not after a failure | `runDaemonLoop`, `onceInner` |
| How is it made? | `git merge-tree` and `commit-tree`, one merge commit per pull request. One that conflicts waits for the next train | `composeCandidate` |
| What if it fails? | The others are tried together, then the suspects alone. Without a suspect it tries half. A pull request is excluded only after failing alone | `selectCandidate`, `failedCandidateKeys` |
| What if anything moved? | The train is dropped and nobody is blamed. After three drops with nothing moved, it waits longer each time | `assertCandidateFresh`, `invalidationStreak` (lib) |
| What if the evidence is unclear? | It becomes `unknown-ci` or `unknown-merge`, never passed or failed | `mergeCandidate` |

In practice, from September 1 to December 26 (measured):

| | |
| --- | --- |
| Attempts | 2,140: 70% merged, 21% failed, 9% dropped |
| Pull requests per merged train | 1.22. 87% of trains carried one, and the largest 16 |
| Median day with merges | 11 trains, 11 pull requests |
| Busiest days | 56 trains on one, 101 pull requests on another |
| Median gate, last 50 | 10.7 minutes when it passes, 8.9 when it fails |

So continuous trains are mostly trains of one. They grow only when work arrives faster than the gate finishes. The Marshal has never shown 250 pull requests in a day.

## 2. What each part becomes here

| Marshal | OpenCities |
| --- | --- |
| Label `ready-to-merge` | Cleared by a lane or a person: `laneOf` in `lanes.mjs`, `reasonFor` in `auto-merge.mjs`. Bound to the exact version that was checked |
| Candidate | The same git steps, with one "Merge pull request #N" commit each, so the contributors page and certificates still work |
| `fullGate` on its own workers | `places`, `tests` and `build` on GitHub, run on the joined result |
| No equivalent | Viewer changes also need the timing from butter. The picture report stays advice for each pull request |
| Push, then read back | The same. One push per train, so one deploy per train |
| Slack messages | `thank()` in `thank.mjs`, once per pull request |
| Failed attempts | A label and a comment that names the version. A new push clears it |
| Paused queue | `stopped()`, when 2 of the last 10 were taken back, and the `AUTO_MERGE` switch |

This is also safer than today. `joinMain` pushes the joined result without testing it first.

## 3. No stranger's code on Andy's machines

**A controller alone can be safe.** `merge-tree` and `commit-tree` never check files out, so they run nothing from a pull request:

- **Hooks:** switch them off with `core.hooksPath=/dev/null`, as the Marshal's `git` function does.
- **Filters, LFS and merge drivers:** `.gitattributes` can only name them. The program itself must be set in git's configuration. Use a bare copy with empty global and system configuration.
- **Submodules:** never fetch them.

`composeCandidate` then makes a worktree, which does check files out. A controller must leave that step out.

### Why not a `train/<id>` branch

**Vercel would build it as trusted.** Every branch we looked at in our repository got a Vercel build. Pull requests from forks are stopped with "Authorization required to deploy" (both measured). Copying a fork's code to a branch here goes around that protection. A changed workflow file in that branch could also ask for the repository's secrets.

It could be made safe: Vercel off for those branches, no changes to `.github/`, and a new trigger in `check.yml`. But there is a simpler way.

### Three jobs in `auto-merge.yml`

| Job | Secrets | What it does |
| --- | --- | --- |
| `compose` | None, reads only | Picks what is cleared. Passes on the base, the versions and their order |
| `check` | None | Rebuilds that exact commit, confirms its id, runs the three checks. **Only this job runs pull request code** |
| `land` | The key in the `merge` environment | Rebuilds it again, confirms the id, pushes without force, labels and thanks |

- The workflow always comes from `main`, so a pull request can't change which checks run.
- No branch, no Vercel build and no new key. `check.yml` stays as it is.
- Trains refuse changes to `.github/`. The `check` job saves no cache, because `main` could read it later.
- **It leaves continuously.** `concurrency: auto-merge` allows one run and one waiting. The waiting one takes whatever is ready when it starts. Start it on a push to `main`, when Check or Claude's review finishes, and by schedule as a fallback. The schedule started only 1 of the last 85 runs (measured).

For viewer changes, a build job without secrets saves its finished files. Butter fetches them with a script from `main`, and opens them only in a sandboxed Chrome. That handover isn't built.

### When `main` moved during the check

Dropping every such train would stop us: only 13% of moments had 12.4 quiet minutes after them (measured over 100 pushes). So:

1. Join the train to the new `main`. If what moved was only documents or other places, with their drawing scripts, push it. No shared code moves 29% of the time (calculated from the same pushes).
2. Otherwise check again, at most twice.
3. Then small changes land as they do today, and the rest wait for a person.

**The lasting fix is that maintainers use the train too.** `npm run finish` would mark a pull request as cleared instead of pushing. William has to agree, because he made half of those pushes.

### Where it could run

| | GitHub Action | Controller on the mini | GitHub's merge queue |
| --- | --- | --- | --- |
| Possible today? | Yes | Yes, with a train branch | **No. It needs an organization, and this is a personal repository** |
| New credentials | None | A deploy key for this repository, and a token that reads checks and writes labels and comments | None |
| Leaves within | About a minute (assumed) | 30 seconds to 3 minutes | At once, or after a set wait |
| Only one at a time | `concurrency` | The Marshal's lease | Built in |
| Recovery | Start again from GitHub's labels and commits | Saved attempts | Built in |
| Status page | A run summary and a comment with the reasons | The Marshal's page, rewritten | Built in |
| Main worry | GitHub outages | A key to `main` beside rabbithole's secrets, on one machine | Everyone must stop pushing directly |

## 4. What we can reuse

About 700 of the 12,150 lines in the two main files matter, or 6% (calculated).

| | What |
| --- | --- |
| **Nearly as is,** about 280 lines (lib) | `parseCandidateMetadata`, `candidateIdentity`, `validateCandidateChain`, `assertCandidateFresh`, `describeIdentityDrift`, `invalidationStreak` |
| **Rewrite from,** about 410 lines | `selectCandidate`, `composeCandidate`, `createCandidateCommit`, `mergeCandidate`, `failedCandidateKeys` |
| **Leave behind** | `marshal-jobs.mjs`, `remote-exec.mjs` and its worker, `fullGate.mjs`, `marshal-deputy.mjs`, the status page, iOS, Slack, review follow-ups, Convex, testing the next train early |

| Option | Agent work (assumed) | Main risks |
| --- | --- | --- |
| (a) Extract a shared core | 4 to 6 days | Two projects to keep in step. A change for one breaks the other |
| (b) A second Marshal | 5 to 8 days | `admissionReasons` refuses every fork. Needs a new gate, user and key on the mini, and someone to run it |
| **(c) Grow `auto-merge.mjs`** | **2 to 4 days** | A busy `main`. No local history. Mistakes in new code that can push |
| (d) GitHub's merge queue | 1 to 2 days, after William moves the repository | Needs an organization, and an end to direct pushes. One check run for each pull request |

Every option also needs 2 to 3 days for butter's handover and sandbox (assumed). **We recommend (c).** It is free, can start now and adds no server. Copy the small functions with their tests, and say where they came from.

**OpenCities doesn't need the Marshal in its own repository,** because we copy only a few small functions. A separate repository is worth it for its own sake only once a second project will really run the Marshal.

Start with trains that only report what they would do. Then let small changes land, then the other lanes.

## 5. Existing tools

From the linked pages, read on December 28, 2026.

### Hosted

| Tool | What it does | Price | Why not |
| --- | --- | --- | --- |
| [GitHub's merge queue](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue) | Continuous. Tests several ahead at once, removes what fails, keeps merge commits | Free for public repositories | **Only for organizations.** No path rules found, so butter's status would be required for all, and pass at once when the viewer didn't change |
| [Trunk](https://docs.trunk.io/merge-queue/optimizations/batching) | Continuous batches. Splits one that fails | [$0](https://trunk.io/pricing) for up to 5 committers, or on the Team plan | Not clearly better. Closed, needs write access, and seems to merge each pull request by itself, so more deploys |
| [Aviator](https://docs.aviator.co/mergequeue/concepts/batching) | Batches. Splits one that fails | [$20 a developer a month](https://www.aviator.co/pricing) | Paid. No open-source plan found |
| [Graphite](https://graphite.com/docs/merge-queue-optimizations) | Batches in private beta | [$40 a person a month](https://graphite.com/pricing) | Paid. No open-source plan found |
| Mergify | Batches. Splits one that fails | [Lists $0 for open source](https://mergify.com/pricing), otherwise up to $21 a seat a month | Andy tried it, wasn't happy with it and found it expensive |

### Open source, on a server of our own

| Tool | License and state | Why not |
| --- | --- | --- |
| [Uber SubmitQueue](https://github.com/uber/submitqueue) | Apache-2.0, started January 2026, active | **The closest to what Andy asked for.** Batches, finds the cause, uses GitHub's checks. But it needs several services and two databases, leaves merged pull requests open, and its own guide says "Do not point this at anything you care about". Look again in six months |
| [LumaPrism mergequeue](https://github.com/LumaPrism/mergequeue) | MIT, 2 stars, idle since October | The right design, but one author and no known users |
| [Rust's bors](https://github.com/rust-lang/bors) | Apache-2.0, active | Made for Rust's own team and its commands. Needs a server and PostgreSQL |
| [Zuul](https://zuul-ci.org/docs/zuul/latest/gating.html) | Apache-2.0, active | The strongest at testing ahead. Runs its own test machines, with ZooKeeper and a database |
| [Prow's Tide](https://docs.prow.k8s.io/docs/components/core/tide/) | Apache-2.0, active | Merges in batches, but needs a Kubernetes cluster |
| [Kodiak](https://kodiakhq.com/docs/features) | AGPL-3.0, active | One at a time, no batches found |
| [Bulldozer](https://github.com/palantir/bulldozer) | Apache-2.0, active | Merges what is green. No queue or batches |
| [bors-ng](https://github.com/bors-ng/bors-ng), [homu](https://github.com/rust-lang/homu) | Archived | Finished |

### What none of them does

We would keep our scripts for lanes that depend on content, thank-you comments, the stop after 2 of 10 are taken back, and measuring on butter. Claude's review is already a status, but it sits on the pull request. For GitHub's queue, a script would have to repeat it on the joined commit.

### When to look again

- **GitHub's merge queue:** if the project moves to an organization for other reasons, and direct pushes have stopped. A move only for the queue isn't worth it yet.
- **Uber SubmitQueue:** in six months, or once it has a stable release.
- **The Marshal's core:** if our own script needs regular repair or can't keep up.

### What William would have to do

| Route | Steps |
| --- | --- |
| **(c), recommended** | No new settings, as far as we can see. Review and merge the change. Later, agree to merge through the train |
| GitHub's merge queue | 1. Create an organization and transfer the repository.<br>2. Check Vercel, secrets, keys and rulesets after the move.<br>3. Add a `merge_group` trigger to `check.yml`.<br>4. In a ruleset on `main`, require pull requests, `places`, `tests` and `build`, and turn on the merge queue.<br>5. Remove the bypass for direct pushes |

## 6. Timing trains

**Leave when butter is free, with up to eight.** All of this is calculated, from a simulation with random arrivals, 35 minutes per comparison and no slowdowns. Viewer changes are 24% to 40% of pull requests.

| Pull requests a day | Rule | Per train | Average time to an answer | Butter busy a day |
| --- | --- | --- | --- | --- |
| 60 | Eight or four hours | 3.4 to 4.9 | 2.9 to 3.2 hours | 2.5 to 2.8 hours |
| 60 | **Continuous** | 1.1 | 41 to 44 minutes | 8 to 12 hours |
| 250 | Eight or four hours | 7.8 to 8 | 1.4 to 2 hours | 4.5 to 7 hours |
| 250 | **Continuous** | 1.7 to 2.5 | 50 to 52 minutes | 21 to 23 hours |

By hand, at 60 a day: 60 × 24% = 14 viewer changes, one every 100 minutes. Butter needs 35, so most leave alone and at once. At 250 a day and 40%: 99 viewer changes, one every 14.5 minutes, so 35 ÷ 14.5 = 2.4 per train.

**Slowdowns cost more at 250.** If one full train of eight in four holds one, the average answer takes 1.4 to 2.5 hours, against 2.9 to 3.3 with the old rule. Butter is then busy nearly all day, so reserve time for the nightly comparison.

**Merge trains,** at 12.4 minutes each: about one pull request per train at 60 a day, and 2.3 at 250, with at most 116 deploys a day (calculated, if no train is checked twice).

## What changes in the plan

| Place in `automation-plan.md` | Change |
| --- | --- |
| Section 3, "Merging in trains" | Leave continuously. Replace "If `main` moved, start again" with the rule above. Say that GitHub's merge queue needs an organization, and is the fallback if we move to one. Say what we borrow from the Marshal |
| Section 4, "Timing in trains" | Replace "eight, or four hours" with "when butter is free, up to eight". Update butter's hours |
| Costs and Appendix B | Recount trains and hours. Small trains cost more on rented machines, so keep gathering there |
| Rollout and decision 16 | Add the report-only step, and ask William to merge through the train |

A good timing number still never approves a merge by itself.

## Not verified

- Which secrets Vercel gives to preview builds
- That a job on `main` can be kept from changing the shared cache
- That butter can open a stranger's files safely
- How trains behave at 250 real pull requests a day, with bursts
- Whether GitHub's queue would deploy once for each group. We tried no tool in this comparison, and read only documents
- Every number of days
