# Two skills: submit-pr and land

A proposal, written on December 28, 2026. Nothing here is live.

Andy suggested skills like the `/ship` and `/land` that he uses in Rabbithole, so people tell their agent one word instead of running npm commands. The npm commands stay, and the agent runs them.

| Skill | For | What it does |
| --- | --- | --- |
| [`submit-pr`](submit-pr/SKILL.md) | Contributors | Checks the work, opens the pull request, says what happens next and answers what comes back. Never merges |
| [`land`](land/SKILL.md) | Maintainers | Confirms that a pull request is cleared, hands it to the train, and does the steps after the merge |

**The one sentence to tell contributors:** "When your work is ready, tell your agent `/submit-pr`, or in Codex `$submit-pr`, or just 'submit this as a pull request', and it does the rest."

## The names

**`/ship` is taken, and we can't override it.** Claude Code now has its own [`/ship` and `/steward`](https://code.claude.com/docs/en/ship-command). Where they are available, a project skill named `ship`, `ship-local` or `steward` isn't loaded, and Claude Code says "Not loaded: your /ship" when it starts ([troubleshooting](https://code.claude.com/docs/en/ship-command-troubleshooting)). [Another project reported the same](https://github.com/yetone/magpie/issues/8902) on December 4, with version 2.1.336. A setting turns the built-in off, but it would take a useful command away from everyone who works here.

**`/land` is free.** We found no such command in the documentation of any agent below.

**Why `submit-pr`:**

- Codex may first show its model only the names of skills, without descriptions ([Codex](https://learn.chatgpt.com/docs/build-skills)). So the name has to say what the skill does.
- `/pr` is a built-in in Copilot, and `/review` in Claude Code, Copilot, Codex and Cursor.
- `ready` and `finish` are free, but they are already our npm commands, and each does only part of the job.

`land` is a vaguer word, but Andy knows it, and the line in `AGENTS.md` explains it.

### Is Claude's `/ship` enough by itself?

**No, but part of it is useful.** It reviews the change, can commit, push and open a pull request, then watches it: it fixes failed checks and conflicts, and answers comments. A person merges. `/steward` only watches.

- It doesn't know our lanes, `npm run ready`, the five landmarks, the speed table, trains or thank-yous.
- In a public repository it doesn't commit. For a fork, or a repository with a pull request template, its page says to open the pull request yourself first. That is our usual case.
- From a fork that can't push here, it watches only until another person comments or reviews.

So they fit together: `/submit-pr` opens the pull request, and somebody with Claude Code may then type `/steward`. Only a person can start it, not a skill. Later we could add watch instructions for it in `.claude/skills/steward/SKILL.md`, which its page supports.

### Names that already exist

| Name | Where | What it does | A project skill with the same name |
| --- | --- | --- | --- |
| `/ship`, `/steward` | Claude Code. From 2.1.333 (npm, November 30, 2026) for GitHub | See above | **Not loaded** |
| `/review` | Claude Code. Another name for `/code-review` since 2.1.223 (August 5, 2026) | Reviews a change | The documentation doesn't settle it for an alias. Avoid it |
| `/code-review`, `/security-review`, `/autofix-pr` | Claude Code | Review, or fix a pull request | Ours wins over a bundled skill, or over a built-in command in a local terminal, unless the name is reserved. We didn't test these |
| `commit`, `commit-push-pr`, `review-pr` | [Official Claude plugins](https://github.com/anthropics/claude-plugins-official), installed by choice | Commit, open or review | Both load. A plugin's name comes first, as in `/commit-commands:commit` |
| `/pr` | [Copilot CLI](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference) | `create` uses the template. **`automerge` merges by itself,** so maintainers shouldn't use it here | The page doesn't say what happens with a command. Avoid it |
| `/review` | Copilot CLI, Codex, Cursor | Reviews a change | Avoid it |

We found no `/merge`, `/commit`, `/finish`, `/ready`, `/push`, `/release` or `/deploy` as a command of its own in Claude Code's [list](https://code.claude.com/docs/en/commands).

### Which one wins

In [Claude Code](https://code.claude.com/docs/en/skills):

1. Reserved names always belong to Claude Code.
2. Otherwise a company's skill wins over a personal one, and a **personal one wins over the project's**. Somebody with their own `land` gets that one here.
3. All of these win over a bundled skill of the same name, but not over its aliases.
4. Plugin skills have the plugin's name in front, so they never collide.
5. A skill wins over a file in `.claude/commands/`.

In Copilot, the first one found wins: `.github/skills`, `.agents/skills`, `.claude/skills`, then personal, plugin and built-in skills. In Gemini, the project wins over personal, extension and built-in skills. In Codex, two with the same name can both appear.

## Where the files live

One real copy in `.agents/skills`, and a link to it for Claude Code, as Rabbithole does:

```
.agents/skills/submit-pr/SKILL.md
.agents/skills/land/SKILL.md
.claude/skills/submit-pr -> ../../.agents/skills/submit-pr
.claude/skills/land      -> ../../.agents/skills/land
```

| Agent | `.agents/skills` | `.claude/skills` | How to start one | Source |
| --- | --- | --- | --- | --- |
| Claude Code | Not mentioned | **Yes**, also as a link | `/land` | [Skills](https://code.claude.com/docs/en/skills) |
| Copilot CLI and app | **Yes** | Yes | `/land` | [Skills](https://docs.github.com/en/copilot/concepts/customizations/agent-skills) |
| Codex | **Yes** | Not mentioned | `$land` or `/skills` | [Skills](https://learn.chatgpt.com/docs/build-skills) |
| Cursor | **Yes** | Yes | `/land` | [Skills](https://cursor.com/docs/skills), which now leads to a "Grok Build" page |
| Gemini CLI | **Yes** | Not mentioned | Ask for it. It asks before it starts | [Skills](https://geminicli.com/docs/cli/skills/) |
| Any other | | | "Read `.agents/skills/land/SKILL.md` and do it" | `AGENTS.md` points there |

Don't use `.claude/commands` or `.github/skills`. They would only add copies.

**On Windows,** Git may write a link as a small text file. Claude Code then doesn't list the skill, but it still finds the file through `AGENTS.md`. Try this once before we announce it.

## What makes Rabbithole's work well

- **`/land`** is the way everything is delivered. It picks how risky a change is, runs the smallest check that matters, pushes early, adds one label, and leaves the merge to Merge Marshal. A script waits in the background and wakes the agent when the pull request merges or falls out.
- **`/ship`** does the same for something that should go out now. It first checks that the Marshal is healthy, and waits for the live site only when asked.
- **What we copied:** one signal that says "cleared", nobody pushes to `main`, no guessed waiting times, honest words ("waiting for the train" isn't "merged"), and the agent owns it until it is merged.
- **What is different:** both of Rabbithole's are for people who merge. Here `submit-pr` is for people who can't.

**For Andy:** Rabbithole's own `ship` has the same problem. By Claude's documentation it no longer loads in new versions. We found no setting that prevents this in that repository or in Andy's user settings, but we didn't start Claude Code to see it.

## What has to be settled first

1. **How a pull request is marked as cleared.** [marshal-trains.md](../marshal-trains.md) names no label. We suggest that `npm run finish` does it, tied to the exact commit. Then the skill keeps its command, and one sentence in step 3 changes. William still has to agree that maintainers use the train.
2. **`npm run finish` after a train.** From reading its code, it skips the merge on a merged pull request and does the rest. But two things need a change:
   - **Cleanup would often stop.** `npm run review` merges the newest `main` into its worktree. After a train, that merge isn't on `main`, so the command keeps the folder.
   - **Fixes in the worktree would be lost to the train.** It takes the pull request's own commit, so fixes have to be pushed to the pull request's branch.
3. **`npm run finish` uses the remote `origin`.** For somebody whose `origin` is their fork, it must stop or find the right one.
4. **The review by another model family** is a decision in [automation-plan.md](../../automation-plan.md), and isn't in `docs/reviewing.md` yet. The text below adds it.

`submit-pr` can go live now. So can `land`, because it says what the command does until trains run.

## Text for the other pages

**`AGENTS.md`,** after "Three rules come first":

> **Two skills do the last part for you.** When the work is finished, follow `.agents/skills/submit-pr/SKILL.md`: it checks the work, opens the pull request and answers what comes back. A maintainer who wants to merge one follows `.agents/skills/land/SKILL.md`. In most agents they are `/submit-pr` and `/land`, and in Codex `$submit-pr` and `$land`. If yours has no skills, read the file and do what it says. Never push to `main` or merge in any other way. Claude Code's own `/ship` doesn't know our rules, so use `submit-pr` to open the pull request.

**`CONTRIBUTING.md`,** at the start of "What happens to your pull request", and in its translations:

> **When your work is ready, tell your agent `/submit-pr`,** or just "submit this as a pull request". It runs the checks, writes the description, opens the pull request and tells you what happens next. If somebody asks for a change, tell it to have a look, and it fixes and answers it.

**`docs/reviewing.md`,** at the start of "Finish with one command":

> **Tell your agent `/land 31`.** It checks that you may merge this one and that everything on this page passed for its newest commit, then clears it with `npm run finish`, waits until it is merged, and does the steps after the merge. Code that an agent wrote also needs a critical review by a model from another family first. Nobody pushes to `main` by hand, except to revert something that breaks the live site.

## What we couldn't verify

- **The day `/ship` appeared.** The changelog has no line about it. The versions come from its page, and their dates from npm.
- **Anything by trying it.** All of this is from documentation and code. We started no agent.
- **Every plugin.** We searched the names and descriptions in Anthropic's official list, not every command inside. A plugin's `land` would have its own prefix.
- **Cursor.** Its documentation leads to a page with another product's name that still describes `.cursor/skills`. We took that as Cursor's.
- **Whether Cursor lists a skill twice** when it finds both the file and the link. Copilot says that it keeps the first.
- **Names in the future.** Any agent could reserve `land` too. The line in `AGENTS.md` would still work.
