# Automation plan: faster reviews, measured speed, and a daily pulse

**Status:** first proposal, December 28, 2026, for William, Andy, Ben, Boxuan and Ruben. Apart from the fix in #732, nothing here is switched on. Section 9 lists what is decided and what is still open, and the appendices hold the details.

Numbers are **measured** unless the text says **calculated** (worked out from measured numbers or listed prices) or **assumed** (a guess to be checked).

## 1. The short version

**Automate as much as we can, and make it safe by isolation, not by reading.** Run code from a pull request only on a throwaway machine or in a browser's sandbox (the wall around every web page). Then nobody has to read it first to test it.

**Start with reviews.** Let a machine take pictures and fly the tour for every new place, as advice only. Ask new places to keep everything in their own files. Then let data-only places from trusted authors merge by themselves.

**This won't reach 95%.** Of 398 past merges, 63 (15.8%) fit rules that need no person, and better rules would make it 102 (25.6%). Another 138 changed shared viewer or builder code. For those, a machine must first show that other cities didn't change.

| What was asked for | What we found | What to do first |
| --- | --- | --- |
| Automate reviews | 72% of merges fit no rule, usually for several reasons at once. Changing the rules moves a quarter of those | Picture and tour report, advice only, and simple habits that keep a place in its own files |
| Test graphics speed automatically | It works, but noise hides changes of 1 to 3% | Count draws and triangles on every pull request. Time only changes to the viewer, in trains. Not built yet |
| Judge realism and delight | A model compares two pictures well. Its 0-100 score isn't reliable yet | A "does anything look broken?" check. No public score |
| Measure how much is filled | 230 places, 5,018,807 buildings, 32,948 km² | A daily page that leads with buildings |
| Compare machines and costs | Free GitHub machines and butter, a small computer that Andy owns, are enough for the proof | Rent no graphics machines yet |

**The two success metrics from the meeting:**

- **Area or pull requests added per day: ready now.** Area alone misleads, because whoever builds a place chooses how large its square is. So we report three numbers together (section 6).
- **A realism score from 0 to 100 against street-level pictures: not ready.** No person has rated the test pictures, and many places lack open photos.

## 2. Where review time goes today

We sorted all 398 merged pull requests and the 44 open ones by the files they change (read December 28, 01:20 UTC).

- **New places are the main work.** 209 of the 398 merges added one, and only 40 of those had no code. The typical merge took 3.3 hours.
- **The load is growing and sits with one person.** Merges went from 13 on December 24 to 247 on December 27. William's account did 68% of all merges.
- **Already automatic:** the checks, tests and build, the size report, Claude's reading of every new version, and merging [small changes](reviewing.md#small-changes-merge-by-themselves). That last rule began late on December 27, and did three of the 54 merges since (#659, #663, #677).

**Claude's review** is a scheduled GitHub job that sends each pull request's changes to Claude and sets a status: pass, stop or unsure. Unsure means that a person decides. It shows as an error, and the pull request can't merge by itself.

**Fixed on December 28:** Claude's check counted very large files as unread. Andy merged the fix, #732, under #720. On #513 the status went from "couldn't read 4 large files" to "Claude isn't sure, so a person decides", and Claude now asks about the license of a photo named in one of them. This won't clear most holds: of 19 errors we looked at, 18 said that Claude wasn't sure. #732 also tells Claude that other checks cover generated files, but we haven't shown that this helps.

**Under way on December 28:** Claude's second reading of #567, #507 and #623, a cap of four checks at once, a picture step that waits for a still picture, the first speed gain (section 4), and #687's final review. #797 asks William about GitHub Pages.

## 3. Automating reviews

### Who could skip a person, and who couldn't

A lane is a group of pull requests that follow one rule. `lanes.mjs` sorts them by file names alone (Appendix A has the rules). **This table counts every author, and each pull request once:**

| Of 398 merged | Count | Share | What it would take |
| --- | --- | --- | --- |
| Small change, today's rule | 28 | 7.0% | Nothing. It merges by itself |
| Data only: a new place (29), an existing place (4) or a 3D model (2) | 35 | 8.8% | The picture report. A person still settles rights for models |
| New place with only its own code | 48 | 12.1% | Someone reads the code, or a fixed list checks it |
| **Fits no rule, but better rules would help** | **72** | **18.1%** | 39 would need no person. In 33, someone still reads code |
| **Fits no rule: shared viewer or builder code** | **138** | **34.7%** | Proof that other cities didn't change. Untested |
| Fits no rule: only the site, and 2 others | 32 | 8.0% | Mostly a person |
| Fits no rule: checks, workflows or settings, or too many files to list | 45 | 11.3% | A person |
| **All** | **398** | **100%** | |

The first two rows are the **63 (15.8%)** that need no person. The last four are the **287 (72.1%)** that fit no rule. Failed checks and an unsure Claude will lower every count.

**With a trust rule, the numbers are lower.** We propose that every lane except today's small one also requires three earlier merges that weren't taken back. Then 40 (10.1%) need no person, not 63. If small changes needed it too, 53 (13.3%) would fit any lane, including the one where code is read.

### What better rules would change

**The rules aren't the main obstacle.** Reasons rarely come alone: only 54 of the 287 have just one. We removed them one after another and sorted again (calculated, assuming each pull request would still work when written the new way):

| Change, each on top of the last | Adds |
| --- | --- |
| Shared documents in a pull request of their own, lessons in the place's folder | 11 |
| The place's style in its own `style.json` | 7 |
| Its scripts named after it, and its new tests beside it | 9 |
| Several places in one pull request | 10 |
| An existing place may change its own code, or remove files | 14 |
| Documents and translations get a lane | 2 |
| Nobody has to read drawing scripts, which has the highest risk | 19 |
| **All** | **72** |

- **The group that fits no rule falls from 287 to 215,** or 54% of all merges. Those that need no person rise from 63 to 102 (25.6%), or from 40 to 58 (14.6%) with the trust rule. With that rule on small changes too, all lanes together go from 53 to 92 (23%).
- **Two ideas gain little.** A lane for tests alone gains nothing, because tests travel with code. Splitting data from code automatically isn't safe, because the data probably needs that code.
- **Shared code isn't a few busy files.** After all changes but the last, 175 pull requests still touch 227 different shared files. Two are worth splitting by place, mostly to help future work: `records.mjs` and the `PHOTOS` list in `ground.mjs`. `scene.mjs` is real logic.
- **Good habits already help.** New places that fit no rule fell from 86% on December 26 to 44% on December 27. Each place's own `style.json` arrived on December 28, and its effect isn't measured.
- **Maintainers wrote 96 of the 287.** All changes but the last free only 8 of those. Trusting them more is a separate decision.

### Proof for shared code

**The best target is 76 new places that also change shared viewer or builder code.** Build other cities before and after, then compare pictures, draws, triangles and speed. No check does this today.

- **It would show** that the change stays inside the new place, for the cities and views that we test. **It wouldn't show** that the new place looks right, or that the code is safe.
- **The most it could ever clear is 138.** We haven't tested one, and some change every city on purpose, so a person has to judge the pictures.

**The honest ceiling:** even if all these rules changed, no code needed a reader and the proof cleared all 138, 77 of the 398 merges (19.3%) would still need a person, so today's mix can't pass 80.7%, and the rule changes alone support only 25.6%.

**So aim at this first:** 95% of *data-only* places, and a useful answer within the hour for everyone else (assumed). Timing for viewer changes comes later.

### What replaces each step

| Step today | Replaced by | What stays with a person |
| --- | --- | --- |
| Checks, tests, types, neighbors | GitHub's checks | Nothing |
| Look at the place, and fly the tour | Pictures and a tour on GitHub, and a model that looks for a short list of faults | Audits, failed tours, and anything the model finds |
| Speed | Sizes at or below 75% of the [limits](../BUILDING.md#speed), then counts, and timed trains for the viewer (section 4) | Places above that, and slowdowns that a train confirms |
| Names, credit, no country shown | Scripts and Claude | Cases where Claude isn't sure |
| Copyright and licenses | Nothing | **Every doubt** |
| Reading a place's own code, for safety | A fixed list of what it may do, and Claude | Code that breaks the list, or where Claude isn't sure |
| Reading shared code, for mistakes | The proof above | Changes meant to be seen, and code that runs in the site's build |

**One small trial** worked on one place, at about $0.01 per pull request, but it isn't proof (Appendix A).

**Being fixed first:** the picture script waits a fixed 4.5 seconds. It showed the wrong view for three of five landmarks and still reported success.

### Safety

- **Audits:** a person looks at the first 10 merges in a lane, then at 1 in 5. A lane stops by itself when 2 of its last 10 merges are labeled `taken-back`. The label `hold` or a maintainer's comment stops any merge, as today.
- **Keys:** one job runs the pull request on a throwaway GitHub machine, without secrets. A second runs only `main`'s code, and treats the results as data. GitHub explains [why this split matters](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target).
- **Pictures:** draw a place with `main`'s viewer, so that its own code can't fake them. When a pull request changes the viewer, its pictures are evidence, not proof.

**A place's own code could go in without a reader,** if three things replace the reading that `docs/reviewing.md` asks for. **None is built:**

1. Before a merge, it runs only on throwaway machines.
2. A script allows only a fixed list: no network except our own helpers, no files outside its place, no other programs, and no code made while it runs.
3. Claude reads it by the same rules. That helps, but isn't a wall.

**The real blocker comes after the merge.** Whatever is on `main` can run in the site's build, which can read the site's secrets. So both must come first: the list as a required check, and a build that hides its secrets from code of places. Shared code needs a reader until the build has no secrets.

Someone still reads drawing scripts until people run them on a throwaway machine (Appendix A says why).

### Merging in trains, on GitHub only

A train is a group of pull requests that are tested and merged together. **It leaves as soon as the last one finishes, with whatever is cleared.** It lives in our own auto-merge job on GitHub, as three jobs. **This isn't built:**

1. **Compose:** pick what a lane or a person has cleared, and put it on the newest `main`, one ordinary merge each. What doesn't merge cleanly waits for the next train.
2. **Check:** test the result on a machine without secrets. Only this job runs code from pull requests. If it fails, find the cause and let the others go on.
3. **Land:** push everything together, so the site deploys once.

**`main` often moves during a check:** every 2.4 minutes, while a check takes 12.4 (both medians). If only documents or other places changed, the train still lands. Otherwise it is checked again, at most twice. Then small changes land as they do today, and the rest wait for a person. The lasting fix is that maintainers use the train too.

Viewer changes are timed first (section 4). A new lane's first merges still go one at a time.

**Copy the rules of Andy's Merge Marshal, about 280 lines, and don't run the program.** No free tool is ready. GitHub's merge queue needs an organization, and this is a personal repository. The open-source ones need servers or aren't ready. We don't recommend a paid one: Andy tried Mergify and wasn't happy with it. From holo, his project on governing a shared world, borrow the reason and cost shown for every decision. Building this takes 2 to 4 days of agent work, plus 2 to 3 for butter's handover (assumed). [The note on trains](proposals/marshal-trains.md) has the details.

## 4. Graphics speed

`frames.mjs` flies a fixed route over a place and measures how long the computer needs for each picture (a "frame"), and how many draws and triangles it takes. It doesn't measure the smoothness that a visitor sees. `npm run speed` still tests opening, freezes and memory. The phone mode of `frames.mjs` isn't a real phone.

**The noise is large.** We measured the same version seven times. This is the gap between the lowest and highest run, as a share of the middle one. 95% of frames are faster than the slow frame.

| Machine | Places | Typical frame | Slow frame, from the air | Slow frame, walking |
| --- | --- | --- | --- | --- |
| butter, desktop | Fareham, Paris, London | 1 to 10% | 1 to 8% | 14 to 32% |
| butter, phone mode | Fareham, Paris, London | 3 to 19% | 4 to 32% | 13 to 20% |
| Mac mini, desktop | Fareham only | 1 to 2% | 2% | 2% |
| Mac mini, phone mode | Fareham only | 5 to 8% | 4 to 8% | 8% |

Draws and triangles were identical every time from the air, and nearly so while walking.

**When we believe a result.** Compare two versions in turns, seven times.

- **Slower beyond noise:** never accepted, however small. That means all seven pairs are slower, and a second run agrees.
- **Faster by 20% or more:** believed.
- **Faster by less than 20%:** believed only when all seven pairs agree and a second run confirms it. Noise can look like a small gain, so it needs more proof.

Timing stays advice until it has been tested over several days. Until then, a person stops what is slower.

### Three tiers

1. **Every pull request: counts,** on free GitHub machines, for the place that it changes. This took 8 seconds for Fareham on butter.
2. **Changes to the viewer: timed frames, in trains** on butter. Every night, `main` is also compared there with the day before, with hidden routes.
3. **Now and then: real phones,** for heat, battery and smoothness.

**Only viewer changes need timing,** because the test places, Fareham, Paris and London, stay the same. That was 24% to 40% of past merges, depending on whether `styles.ts` counts. Appendix B lists the exact paths.

### Timing in trains

**Nobody has to read the code first,** as Andy decided, because butter is fenced off and only fetches finished files. **This isn't built or tested.** A free GitHub machine without secrets builds the viewer and the test places. Butter opens the finished files in Chrome, and runs nothing else from the pull request. A trusted job on `main` posts the numbers. Of the risks, also in Appendix B, one comes first: our browser tool switches Chrome's sandbox off. Switch it on **before any stranger's code runs there**.

1. **Leave when butter is free,** with the viewer changes that are waiting, up to eight.
2. **Compare once:** `main` against `main` plus the whole train, about 35 minutes (calculated).
3. **If it isn't slower,** timing doesn't stop them.
4. **If it is slower,** confirm it, and test halves until the cause is found: about five more comparisons for a train of eight.

**One butter is enough at 60 pull requests a day, and only just at 250** (all calculated). An answer takes 41 to 52 minutes. Butter works 8 to 12 hours a day at 60, and 21 to 23 at 250. Slowdowns add to that (Appendix B).

**What trains cost us:** a speed-up can hide a slowdown in the same train, and three places can't show everything.

### Letting agents improve the speed

An AI agent can change one thing, measure, keep it if it helps, and repeat. Its changes take a train like everyone else's, and it follows these rules:

- **Choose one number and one route before starting,** so that luck can't pick them.
- **Looks must not change.** The main proof is identical shapes, byte for byte, and equal draws and triangles. Pictures come second: at most 0.05% of pixels may differ, as in `BUILDING.md`, after leaving out those that flicker when the old version is compared with itself.
- **On butter, compare only with the old version.** The absolute limits are for a faster machine: butter's baseline already breaks some, such as memory in London.
- **Before a merge, it passes the tests and a critical review by a different family of models** than the one that wrote it. This holds for all code that agents write.
- **Test hidden routes every night,** and reject missing files, lower resolution or less detail.

**The first run, on December 28, kept one change of six.** On butter in phone mode, all 28 warm pairs opened faster: Paris went from 1,967 to 1,868 ms and London from 1,686 to 1,595, and a repeat agreed. At about 5%, it needed both, and it passes.

**The picture check first rejected this win.** But two captures of the *same* version of London from above differed by 0.208%, more than the old and new versions did (0.204%). With the flickering pixels left out, both comparisons gave 0.0036%. All 441,310,894 bytes of compared shapes matched, as did draws and triangles in all 15 views. So measure the noise of pictures too, not only of timing.

### Which machine

OpenCities should run well on ordinary visitors' computers. **So butter alone decides,** a modest M2 with 8 GB: a change must be no worse than `main` beyond noise. The official `npm run speed` verdict stays on a Mac, as today. Appendix C compares all options, and says what we found about the "Astra 6.3 3D stack".

## 5. Judging realism and delight

We compared 24 spots in Paris, Honolulu and Fareham with open photos, using two models.

- **Comparing works.** Shown a photo, the true view and a deliberately wrong one, the models chose the true view in 375 of 432 tries (87%). The wrong ones were easy, such as another city.
- **A score for each place doesn't work yet.** Doubling the height of plain buildings lowered realism by only 6 to 10 points. With eight spots, a place's average can be off by 10 to 15. On delight, the models differ by 20.4 points on average.
- **Open photos are uneven.** This is how often a random spot had a usable one. Failed requests counted as no photo, so the true numbers may be higher.

| | On a street | At a building |
| --- | --- | --- |
| Paris | 90% | 75% |
| Fareham | 40% | 23% |
| Honolulu | 30% | 7% |

**First product, as decided: "does anything look broken?"** We publish no 0-100 score yet. The check needs no photos. Both models were sure of a fault at six of the 24 spots. By eye, four look real, including a floating wing of the Louvre. It is the picture check from section 3. Start with `gpt-6.2-sol`. `gemini-4-neon` saw that wing every time, but missed a floating church part in Torbay all 4 times. A blind test with 30 good and 30 broken places has to settle it.

**Before anyone sees a realism score:**

1. **Calibrate with people.** Three people compare about 100 pairs of pictures, and we count how often the models agree.
2. **Choose spots first, then look for photos.** Never count a missing photo as zero.
3. **Stop gaming.** Keep the spots secret, change some every week, and keep a hidden fixed set. The model that builds a place never judges it.
4. **Keep delight separate.** A pretty but wrong city could score well.

### Street View: no for now, to be revisited

So far we tested only open pictures.

| For using Street View | Against |
| --- | --- |
| It would probably fill many gaps, with known directions and dates | [Google's terms](https://cloud.google.com/maps-platform/terms) (3.2.3), as we read them, forbid storing its pictures and using them to test models. A [second policy](https://developers.google.com/maps/documentation/tile/policies) forbids analyzing them by machine |
| A score isn't a copy of a picture | An agent that keeps improving a place against that score could copy it indirectly |
| | Our own rule forbids even looking at Google's pictures to draw a shape. Openness is our first principle |

Written permission from Google would be a reason to look again. This isn't legal advice.

## 6. How much is filled, and the daily pulse

Andy decided on December 28, 2026 to report three numbers together, and never area alone:

| Number | Today | Read it with care |
| --- | --- | --- |
| **Buildings drawn** (the headline) | 5,018,807, plus 2,548,101 blocks that each join several small houses | Dense maps leave some out. London draws 41,665 of 238,100 |
| **Share with real data** | **Not measured yet.** People have contributed 4,196 building files and 1,791 models, about 0.12% if each is a different building (calculated) | It counts when its height or shape comes from a survey, the map or a source, not from an estimate |
| **Ground covered** | 32,948 km² (354.65 billion sq ft), each spot counted once | Set by each place's chosen size. It includes sea, and parks are 15% of it |

Buildings themselves cover 7.2% of that ground. On December 27, 73 new places added 7,501.2 km². `coverage.mjs` measures all places in 86 seconds, and can say what one pull request adds.

**The pulse** is a daily page plus a short message. It should say this, which the trial message doesn't yet:

```
OpenCities pulse, Dec 28. Map: 5,018,807 buildings in 230 places.
With real data: not measured yet. Ground: 32,948 km².
Last 24 h: 237 PRs opened, 261 merged, 1% by itself. 20 first-time contributors.
Median open to merge: auto 1.9 h, by a person 4.3 h.
Waiting for a person: 28, oldest open 31.6 h.
```

**Delivery, as decided on December 28, 2026:** WhatsApp's terms don't allow an unattended post into our existing group. So one person taps [a prefilled link](https://faq.whatsapp.com/5913398998672934), picks the group and sends. If the group moves to Slack or Discord, a webhook (a private address that accepts messages) is ready to post by itself.

The page goes on GitHub Pages of the main repository. Only an admin can switch that on, and Andy has write access (#797). Until then, the link leads nowhere.

## 7. Machines and cost

| Work | Where | Why |
| --- | --- | --- |
| Checks, pictures, tour, frame counts, pulse, and building files for the timing | GitHub's standard machines | Free for public projects, and thrown away after each job |
| Reading pictures and text with a model | GitHub, in a job that runs only `main`'s code | The keys stay away from pull requests |
| Timed trains of viewer changes | butter | A modest, fixed machine that does nothing else. It only opens finished files in a browser |
| Putting trains together, and merging them | GitHub, in the auto-merge job | Only its last step can push. The checks run in another job, without secrets |
| Full comparison every night | butter | The same machine as the trains |
| The official `npm run speed` | A Mac, as today | The absolute limits are written for a faster machine |
| Full local reviews | Maintainers' own computers | As today, with the caps below |

**Limit what runs at once.** On December 28, one full `npm run prepare-data` nearly filled a laptop, and a local review of 26 places started 54 checks at the same time. So: at most four checks at once, only the places that a job needs, and one heavy job (a browser or a build) per machine.

**Monthly costs, calculated** for 30 days, from measured trial costs and list prices:

| Item | Proof phase | 60 pull requests a day | 250 a day |
| --- | --- | --- | --- |
| Standard GitHub machines | $0 | $0 | $0 |
| Picture check, one model once, $0.01 each | under $20 | $18 | $75 |
| The same with 8 spots, two models, about $0.20 each | only for tests | $360 | $1,500 |
| Timed frames on our own machines | power only | power only | power only |
| *If rented instead:* GitHub T4, $1.82 for each train | not used | $328 (6 trains a day) | $710 (13 a day) |
| The same, if one train in four needs a search | not used | $737 | $1,597 |
| *If rented instead:* RunsOn, about $0.16 for each train | not used | about $30 | about $64 |

Rented trains would gather eight or wait four hours, because small ones cost more. The prices assume that a T4 is as fast as butter, which nobody has tested. The table leaves out Claude's existing review, whose cost we didn't measure, and agents that improve the speed. Realism scores for 280 places at 20 spots, every week, would cost about $300 with both models, or $72 with one.

**The $500 to prove the flow,** on Andy's keys. Andy agreed to this split, and each stream stops at its budget:

| Stream | Budget | Pays for |
| --- | --- | --- |
| Spent so far | about $13 | Judge trial $10.90, review pictures $1.94 |
| Picture check | $100 | The blind test, then advice on real pull requests |
| Judge | $75 | Calibration with people, and planted faults |
| Agents that improve the speed | $150 | A few supervised rounds. We have no measured cost for this |
| Reserve | $162 | Reruns and surprises |

**Later, with no date yet,** William forms an LLC or C-corp with its own bank account, API account and GitHub Actions billing. The API keys then become the company's repository secrets, and Andy's are deleted. The repository moves to a GitHub organization, where at least two people hold admin.

## 8. Rollout

| When | Step | Done when | Undo |
| --- | --- | --- | --- |
| **This week** | Ask each new place to keep its lessons, style and scripts in its own files, and let `npm run ready` name what doesn't | A week of new places, sorted by `lanes.mjs`, against the 44% that fit no rule on December 27 | Withdraw the request |
| | Give photos and records a file for each place, instead of the shared lists | The next ten new places leave `records.mjs` and `PHOTOS` alone, and all places build as before | Revert |
| | Rerun Claude on #567, #507 and #623 (started) | None says that it couldn't read a large file | Revert #732 |
| | Cap local checks at four (in progress) | A review of 26 places never starts more than four at once | Revert |
| | Make the picture script wait for a still picture (in progress) | All five landmarks are right without a graphics card | Revert |
| | Merge the first speed gain, `0372dc4cf` (in progress) | It passes the tests, the review by a different model family and the normal review | Revert |
| | Switch on the pulse page, once #797 is settled | It appears three days in a row, and one person sends the message | Switch off Pages |
| **Next** | Picture and tour report, advice only | It misses nothing that a person finds on 20 real places, and passes the blind test of 30 good and 30 broken ones | Disable the workflow |
| | Frame counts on every pull request, advice only | It finishes on GitHub, and `main` gives the same counts each time | Disable the workflow |
| | Sort pull requests by the paths in Appendix B | It gives 96 and 158 for the 398 past merges | Disable the script |
| | Fence in butter, and switch on Chrome's sandbox | A test page can't reach the network, other files or another user | Disconnect butter |
| | The fixed list for city files, advice only | It passes the good files on `main`, and stops ten planted bad ones | Disable the check |
| | Trains that only report what they would merge | A planted conflict waits, a planted failure is found, and nothing is pushed | Disable the job |
| | Timed frames of `main` on butter, every night | A week of `main` against itself raises no false alarm | Stop the job |
| | Timed trains of viewer changes, advice only | It finds a planted slowdown. For a week, no files come from the wrong commit, and one butter keeps up | Stop the script on butter |
| | Claude stops answering "unsure" about speed and pictures, once the report exists | Ten pull requests with a report, and no such answer | Revert its instructions |
| | Compare 100 pairs with three people | We know how often the models agree with people | Nothing to undo |
| **Later** | Data-only new places from trusted authors merge by themselves, 2 a day at first | 10 audited merges, none taken back | Turn the lane off, revert the merge |
| | Trains merge small changes, then the other lanes, then what maintainers clear | Ten trains at each step, with one deploy each | Merge one at a time again |
| | Then existing places | The same audits | The same as for new places |
| | Then new places with a city file, without a reader | The fixed list is required, the build hides its secrets from code of places, and the same audits | The same |
| | A slower train stops itself | Two weeks of advice with no false stop | Back to advice only |
| | Let lanes take several places at once, and an existing place's own code (still read) | Sorting the 398 again gives the counts in Appendix A, and the same audits | Turn the rule off |
| | Before and after proof for new places that change shared code, advice only | It finds every planted change in other cities, and stays quiet when nothing changed | Disable the workflow |
| | Agents go on improving the speed | Each gain is confirmed on butter and the hidden routes, with the same looks | Revert that change |
| | Move to the company's accounts | Every job runs without Andy's keys | Keep Andy's keys until it does |

## 9. Decisions

### Decided by Andy on December 28, 2026, as #720 allows

- **Speed:** the first gain goes upstream. Section 4 says when to believe one. Butter alone decides, also for unread code, fenced off and fetching finished files.
- **Trains** leave continuously, with whatever is cleared.
- **New places** keep their lessons, style and scripts in their own files.
- **Data-only new places** from authors with three earlier merges may go live without a person, once the picture report passes its test.
- **A new place's own city file** may too, once the fixed list is a required check and the build hides its secrets from that code. Drawing scripts may not yet.
- **Claude** stops answering "unsure" about speed and pictures, once the picture report exists.
- **Realism:** build the "does anything look broken?" check first, and publish no score.
- **"Real data"** means what section 6 says, and the $500 is split as in section 7.
- **Code from agents** merges only after tests and a critical review by a different family of models.

### Still open

**William**

1. **Will you switch on GitHub Pages, or make Andy an admin?** (#797) Make Andy an admin.
2. **Should the site's build stop showing its secrets to contributed code?** Yes. Use the keys in a separate step. Andy is asking.
3. **Will maintainers merge through the train too?** Yes, once it works for small changes. He made about half of the recent pushes.
4. **Should maintainers' own pull requests need less review?** Not yet. Of their 96 that fit no rule, 27 change the checks or settings themselves.
5. **When will the company and its accounts exist?** Put off for now.

**William or Andy**

6. **May the realism judge use Street View?** No for now, to be revisited.
7. **May one pull request with several places use a lane, and may an existing place change its own code?** Yes to both, at most three places at first (assumed), and someone still reads the code.
8. **Is "95% of data-only places, and a useful answer within the hour for the rest" the right first goal?** Yes.
9. **May Claude still answer "unsure" about business names?** Only where no script checks them.
10. **Who pays for the picture check after the proof, and what is its monthly cap?** The company, with a cap of $100. That covers the one-model check at 250 a day.

**Andy**

11. **May functions from the Merge Marshal be released under OpenCities' license?** Confirm this before any are copied into this public repository.
12. **What should the proof for shared code cover first?** The 76 new places. Try it on ten past ones before building more.

## 10. What isn't done or proven

- **Nothing new has run on GitHub.** All three workflows are drafts.
- **Timing unread code isn't built.** The handover, the script on butter, its fence, Chrome's sandbox and measuring from outside the page are missing.
- **Trains and sorting by path aren't built.** We don't know how often a train will be slower, how often noise will stop a good one, or how trains behave at 250 real pull requests a day.
- **Not checked for trains:** which secrets Vercel gives to preview builds, whether a job on `main` can be kept from changing the shared cache, and whether butter can open a stranger's files safely. We tried no other tool, and don't know if GitHub's queue would deploy once for each group. Every number of days is assumed.
- **Merging code without a reader isn't built.** The fixed list, Claude's narrow rules, a build without secrets, and the comparison of other cities are missing.
- **The gains from better rules are calculated from file names.** Nobody rewrote those pull requests. The 138 is an upper bound, not a forecast.
- **The picture check was tried on one place,** and never blind. We don't know how many faults it misses.
- **Timing noise was measured on one day.** The Mac mini saw only Fareham, and its live wallpaper was switched off at about 16:07 KST on December 28, so don't compare its timings from before and after.
- **We haven't measured a real change in frame speed** with the new test, only in opening time.
- **The first speed run proves little beyond butter.** It covered one machine, three places and phone mode only, and only Paris and London had paired timings. Real phones, faster machines and hidden routes are untested.
- **The history is about four days of merges,** so trends may not hold.

**Where the trials disagree:**

- **Open pull requests with a Claude error:** one count found 21 and another 19.
- **Pull requests waiting for a person:** the pulse says 28 and the lane count says 35 go to a person. The first leaves out those whose checks haven't passed.
- **What `prepare-data` writes:** `BUILDING.md` says about 1 GB, and we saw several GiB.

## Appendix A: Why 287 merges fit no rule

One pull request can have several reasons:

| Reason | Has it | Only this |
| --- | --- | --- |
| Shared document, outside `places/` | 180 | 12 |
| Tests | 165 | 1 |
| Shared builder or its commands | 124 | 2 |
| Viewer, without `styles.ts` | 84 | 1 |
| `styles.ts` | 82 | 5 |
| Site code or pictures | 79 | 10 |
| Drawing script not named after the place | 57 | 9 |
| Checks, workflows or settings | 45 | 0 |
| Own code of an existing place | 41 | 9 |
| More than one place | 38 | 3 |
| Translations | 31 | 0 |
| All others, each 19 or fewer | - | 2 |

**What the 287 changed:** one new place 114, no place 84, one existing place 51, several places 38. The 72 is a little cautious: once nobody has to read drawing scripts, 17 more that we count as "someone reads code" would have none left to read.

**The exact rules today,** and how many of the 398 fit each:

| Lane | Exact rule | Of 398 merged | Author had 3 or more earlier merges | Who merges |
| --- | --- | --- | --- | --- |
| **Small** (today) | Today's rule, unchanged | 28 (7.0%) | not required | By itself |
| **New place** | Adds only known data files, in one new place's folder | 29 (7.3%) | 8 | By itself, later |
| **New place, own code** | The same, plus new files that only this place uses: `builder/cities/<country>-<place>.mjs` or `site/scripts/art/<place>*` | 48 (12.1%) | 33 | A person today. By itself once the code is fenced in (section 3) |
| **3D model** | One live place: model files, and the building, map and credit files beside them | 2 (0.5%) | 0 | A person decides on rights |
| **Existing place** | Known data files in one live place, beyond today's rule | 4 (1.0%) | 4 | By itself, last |
| **A person** | Everything else, including any change to `styles.ts` | 287 (72.1%) | 153 | A person |

**By kind, all 398.** This sorting is looser than the lanes, so its counts are higher:

| Kind | Merged | Share | Median hours to merge |
| --- | --- | --- | --- |
| Small change that fits today's automatic rule | 28 | 7.0% | 0.8 |
| Building or 3D model only, outside that rule | 2 | 0.5% | 5.7 |
| New place, data only | 40 | 10.1% | 3.6 |
| Existing place, data only | 9 | 2.3% | 0.6 |
| **Place plus code** | **235** | **59.0%** | 2.4 to 7.8, by type |
| Code or site only | 82 | 20.6% | 0.7 |
| Documents and other | 2 | 0.5% | not listed |
| **All** | **398** | | **3.3** |

**Why drawing scripts need more care than city files.** City files don't seem to run in the site's build today, but they do run on maintainers' computers, in `npm test`. Drawing scripts are harder, because many write files. 31 of the 48 have files in `site/scripts/art/`.

**One small trial.** On Torbay (#679), the pictures and the tour worked without a graphics card. `gpt-6.2-sol` found a church part that we had lifted into the air 4 times out of 4, with no false alarm in 6 tries, at about $0.01 per pull request. We had tuned the instructions on that fault, so this isn't proof.

## Appendix B: Timing details

**A pull request needs timing when it changes one of these:**

- **The viewer:** `packages/opencities/src/engine/`. `prepare.mjs` bundles `engine/index.ts` and what it imports into `opencities.js` and `viewer/`: 130 of our files, all in this folder, plus three.js. It also copies the fonts from `engine/explore/signs/fonts/`.
- **Versions:** `package.json`, `package-lock.json`, `packages/opencities/package.json` and `site/package.json`.
- **How files are prepared:** `site/scripts/prepare.mjs` and `packages/opencities/src/weight.mjs`.
- **Leaf pictures:** `site/public/drive/`.

96 of the 398 (24.1%) did, not counting `styles.ts`, and 158 (39.7%) with it. A small script could skip the timing when the styles of the three test places are equal before and after. Until it exists, plan for 40%.

**Butter's day,** calculated by simulating random arrivals, with 35 minutes for each comparison and no slowdowns:

| Pull requests a day | When trains leave | Viewer changes in each | Average time to an answer | Butter busy each day |
| --- | --- | --- | --- | --- |
| 60 | **Continuously** | 1.1 | 41 to 44 minutes | 8 to 12 hours |
| 60 | With eight, or after four hours | 3.4 to 4.9 | 2.9 to 3.2 hours | 2.5 to 2.8 hours |
| 250 | **Continuously** | 1.7 to 2.5 | 50 to 52 minutes | 21 to 23 hours |
| 250 | With eight, or after four hours | 7.8 to 8 | 1.4 to 2 hours | 4.5 to 7 hours |

If one full train of eight in four holds a slowdown, the average answer at 250 takes 1.4 to 2.5 hours, and butter is busy nearly all day. Keep 35 minutes free for the nightly comparison. If answers regularly take longer, add a second modest machine.

| What could go wrong | What we do about it |
| --- | --- |
| **The sandbox is off.** The browser tool that we use, Playwright, switches it off unless told otherwise, and `frames.mjs` doesn't tell it | Switch it on, and show that it works on butter, **before any stranger's code runs there** |
| Code breaks out of the sandbox | A fixed, updated Chrome. A user of its own with an empty home. Rules on Tailscale (Andy's private network) and a firewall, so that it reaches nothing else, at home or outside. A machine that does nothing else, so butter and not the Mac mini, which runs a live merge queue |
| **A stranger asks for butter directly.** On a public repository, a pull request can change its workflow to use our machine. GitHub [advises against this](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/manage-access) | Don't connect butter as an ordinary runner. A small script from `main` on butter asks GitHub for finished files. A real runner can wait for a GitHub organization, which can limit it to one workflow |
| The files are harmful | Limits on size and kind, no links to other files, and a check that they come from the right workflow and commit |
| The page draws less to look faster | Exact counts, identical shapes where the change shouldn't alter them, pictures that differ in at most 0.05% of pixels once flicker is left out, and hidden routes |
| The page fakes its own numbers. `frames.mjs` counts inside the page that it tests | Take the pictures and the time from outside the page, not built yet. Until then, a good number **never approves a merge by itself**. It only means that timing doesn't stop the train |

## Appendix C: Machines

| Option | Cost | Verified | Not verified |
| --- | --- | --- | --- |
| **butter** (M2, 8 GB, Linux) | Owned. About $0.003 of power for one train of 35 minutes (calculated, assuming 25 W and $0.20 per kWh) | 64 visits without a crash | Results over several days. Chrome's sandbox there. Its graphics driver is a development version, so it doesn't stand for most Linux computers |
| **Mac mini** (M4, 16 GB) | Owned | Lowest noise, on Fareham | Paris and London. Running with nobody logged in. It also runs a live merge queue, so no code from forks, unless a fenced-off user is set up for it |
| **Andy's laptop** (M4 Pro, 24 GB) | Owned | It uses the real graphics chip | Repeat runs. People also use it, so it is a poor fixed machine |
| **GitHub with a T4 graphics card** | [$0.052 a minute](https://docs.github.com/en/billing/reference/actions-runner-pricing), also for public projects | Price only | Speed and noise. It needs a Team or Enterprise plan |
| **RunsOn**, T4 on spare Amazon machines | [About $0.0047 a minute](https://runs-on.com/pricing/), plus Amazon's other costs | Price only | Everything else |
| **Macs from GitHub, [Blacksmith](https://www.blacksmith.sh/pricing), WarpBuild, Namespace** | $0.102, $0.08, $0.08, and from $0.04 a minute | Price only | Whether the browser gets the graphics chip |
| **Real phones** (AWS Device Farm) | $0.17 a minute, or $250 a month for a slot | Price only | Whether our test runs there |

**About the "Astra 6.3 3D stack":** we found no published guide with that name. The closest are OpenAI's [photorealistic browser game](https://developers.openai.com/blog/building-afterlight-with-astra), Jose Mijares's [builder notes](https://joseamijares.com/blog/gpt-6-3-astra-3d-scenes-builder-notes), and a [collection of prompts](https://github.com/smallchao/awesome-gpt-6.3-3d). Their useful advice: let the agent look at pictures of its work.

## Appendix D: The files

They are trials and aren't on `main` yet. Run them from the top of the repository. All but `lanes.mjs`, `coverage.mjs` and `pulse.mjs` need prepared places and a browser.

| File | How to run it |
| --- | --- |
| [lanes.mjs](../site/scripts/lanes.mjs) | `node site/scripts/lanes.mjs LIST.json` counts the lanes in a list of pull requests |
| [lanes.test.mjs](../site/tests/lanes.test.mjs) | `node --test site/tests/lanes.test.mjs` |
| [frames.mjs](../site/scripts/frames.mjs) | `RUNS=7 B=../other-checkout node site/scripts/frames.mjs fr/paris` compares two versions |
| [judge.mjs](../site/scripts/judge.mjs) | `OUT=.cache/judged node site/scripts/judge.mjs coverage fr/paris`, then `choose`, `shoot`, `judge` and `report`. It costs money and stops at `CAP` dollars |
| [coverage.mjs](../site/scripts/coverage.mjs) | `node site/scripts/coverage.mjs --json out.json`, or `--since origin/main` for what a branch adds |
| [pulse.mjs](../site/scripts/pulse.mjs) | `node site/scripts/pulse.mjs --coverage out.json --out pulse` writes the page and the message, and sends nothing |
| [place-lane.yml.txt](proposals/place-lane.yml.txt) | Draft workflow for pictures and the tour. It needs a small script that isn't written yet |
| [claude-review-pictures.md](proposals/claude-review-pictures.md) | Draft instructions for the model that looks at the pictures |
| [frames.yml.txt](proposals/frames.yml.txt) | Draft workflow for frame counts. Its notes are out of date: they allow only code that a person has read, and it still prepares every place |
| [pulse.yml.txt](proposals/pulse.yml.txt) | Draft workflow for the daily pulse |
| [marshal-trains.md](proposals/marshal-trains.md) | The note on trains, to read: the rules to copy, other tools and the numbers |
| [startup-climb.md](https://github.com/andyszy/opencities/blob/startup-time-hill-climb/docs/proposals/startup-climb.md) | Report of the first speed run, to read. It is on the branch `startup-time-hill-climb` of Andy's fork |
