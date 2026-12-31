# Where our timings come from

This is a proposal. Section 6 says which parts exist. Numbers are marked **[M]** measured on December 28, 2026, **[C]** calculated, **[A]** assumed, or **[P]** published by the project or a vendor. Limits and rule settings are choices, so they carry no mark.

**No single machine can be the source, so use three layers. Nothing may block on timing yet.**

**The first gate we can trust is a size budget: the exact, unrounded bytes of the files that a changed place loads, counted outside the page by code from `main`, on files we built ourselves.** It needs no graphics chip and no clock.

| Layer | Question | Machine today | Power now | Power later |
| --- | --- | --- | --- | --- |
| **1. Sizes and counts** | Does it do more work? | GitHub's free Linux machines | Advice | File bytes block first, then geometry bytes. Other counts only once they prove exact |
| **2. Paired timing** | Is it slower than before? | Butter | Advice | Holds promotions, after the trials in section 6 |
| **3. The limits** | Is it fast enough? | The Mac mini, while its other work is idle | People use it in reviews, as today | Checks releases, after its own trials |
| **Visitors** | Were the limits right? | A modest real phone, then anonymous timings | None yet | Never blocks. Corrects the rest |

## 1. The first hard gate

Today's size check can't be the gate. It never blocks, measures at most four changed places, skips changes that touch only buildings, and rounds before it compares. It also runs the pull request's own copy of the code. `npm run check` limits a place to 10 MB, but it too runs from the pull request.

**The smallest set of steps:**

1. **Build the files from source,** in a throwaway machine without secrets.
2. **Count them in a separate job,** with code and limits from `main` and a pinned compressor. Never run the pull request's code there.
3. **Cover every changed place,** also when only a building changed. A place that wasn't measured doesn't pass.
4. **Compare whole bytes** with the limits we have: 10 MB for a place, and 2.5 MB to open. The second needs a fixed list of opening files, because today's figure depends on what has arrived when the place opens.
5. **Test the gate.** A thousand counts of one build must agree, also on another generation of runner. Files planted one byte over a limit must fail, and files exactly at it must pass.

**Geometry bytes come second.** On butter they matched exactly for both builds: 220,726,238 in London and 224,492,552 in Paris [M]. But code inside the page collects them, so a page could change them. They can block once something outside the page counts them, with a pinned browser and drawing backend, and with loading and camera steps frozen.

**Everything else stays advice.** Draws and triangles were equal on butter's fixed flights [M]. But in the ordinary speed test, one Paris build gave 113 to 114 draws and 3.40 to 3.41 million triangles on the Mini [M]. Page memory isn't exact either.

**Fewer draws don't prove a faster city.** Overdraw, shaders, uploads or JavaScript can still get worse. So every viewer change needs timing too.

## 2. Which machine does what

| | Butter: MacBook Air M2, Linux, no fan | Mac mini M4 | GitHub's free Macs |
| --- | --- | --- | --- |
| Same build, medians [M] | Spread 0.5 to 2.1%, without stalled visits | Shifts up to 1.9% in Paris, 4.6% in London | One London shift of 5.4% |
| Stalls [M] | 2 in 64 visits, 0 in 55 openings, then 6 in 32 visits | 0 in about 100 visits | Paris opened in 3.5 to 6.6 s on one machine |
| Limits: 2 s to open, 0.2 s freeze | Its own baseline breaks some [M] | All five places passed every time [M] | 0 of 15 Paris and London runs passed [M] |
| Main problem | Throttles | Shared with another project's merge queue | Too slow, and waits of over 31 minutes [M] |
| **Role** | **Layer 2, as advice** | **Layer 3, for now** | **Neither** |

Butter's spreads are standard deviations and the others are largest shifts, so don't rank them.

**Butter throttles.** Under sustained painting its graphics chip fell from performance state 8 to 1 for 8 seconds while fully busy, and took 10 more to recover [M]. In 32 later visits, all 6 clear stalls had at least 6 seconds at state 3 or below with the chip at least 95% busy [M]. Only 1 of the other 26 did, and it was slow too: 30 seconds instead of 17 [M].

That sign was found afterwards, so it isn't a tested cutoff. Heat is likely, but not proven: parts nearby levelled off at 56 to 60°C [M], and the chip itself has no reliable reading.

**What to do about it:**

- Record state, load and power from the driver with every visit, outside the page.
- Rest between visits. Ten seconds is being tried. Recovery took 18, so 30 is the safer start [A].
- Time a frozen Paris, the "ruler", at the start and end. If the two differ by over 3%, the run is inconclusive.
- Test a machine with a fan beside it, now.

**That machine should be a rented M4.** Scaleway asks €149 a month before tax [P]. First show, on the shortest rental, that Chrome uses the real graphics chip without a screen, and that we can isolate it. If it passes the trials, it becomes the reference. Moving the Mini's merge queue is riskier, because it is in production.

Until then the Mini times only builds of `main`, while the queue is idle. No queue job ran during our study, so its effect is unknown.

## 3. Consistency is not meaning

**Consistency** is getting the same answer twice. **Meaning** is knowing whether a visitor waits too long. Paired timing gives only the first: every change can be "no slower" while the city stays slow. So the limits stay, on the reference machine.

**Paris is a warning light, not a converter.** Dividing by a frozen Paris shows when a machine has drifted. It doesn't yet turn a limit on one machine into the same limit on another:

| Limit, as a multiple of Paris | Published figures [C] | Mini, usual visit [C] | Mini, first visit [C] |
| --- | ---: | ---: | ---: |
| Opens in 2 s | 1.54 | 1.68 | 1.54 |
| Longest freeze 0.2 s | 2.0 | 3.17 | 2.13 |

On the Mini, usual visits to London, Tokyo, Honolulu and Fareham opened in 0.90, 1.00, 0.53 and 0.40 of Paris's time. Their freezes were 1.33, 1.30, 1.13 and 0.94 of it [M]. Butter's side is still to run. So this waits until several machines and a phone agree.

**"Longest freeze" isn't quite what it says.** We measure the longest JavaScript task, not the longest gap between frames that people see. Measure those gaps separately, from outside the page.

**First and later visits need separate limits.** The chance of a wrong verdict, at 90% of the freeze limit on the Mini [C]:

| | One visit | Median of five |
| --- | ---: | ---: |
| Later visits, worst place | 9.8% | 0.9% |
| First visits, all places | 12.1% | 1.4% |
| First visits, worst place | 40.1% | 31.8% |

We have only five first visits per place. Collect at least 50 [A] before either freeze limit is enforced by itself.

Andy can restate the time limits for each machine with the same meaning. #720 says the limits stay, so loosening them is a conversation with the owner. **Sizes stay absolute.**

## 4. The decision rule

1. **First look:** seven pairs, in random but balanced order. Go on only if the median is over 3% slower and at least 6 of 7 pairs are slower.
2. **Confirm:** fifteen fresh pairs in a separate sitting. It is slower if the median is over 3% slower and at least 12 of 15 are.

| Noise of one pair | Catches a 5% slowdown: ours [C] | The review's [C] |
| ---: | ---: | ---: |
| 2% | 97% | 98.4% |
| 3% | 85% | 88.0% |
| 5% | 43% | 47.4% |

**Both columns assume that visits don't affect each other. Throttling breaks that.** So replay the whole rule, retries included, on recorded same-build visits in their real order. Zero false holds in 147 comparisons still allows about 2% [C].

**Every visit counts.** A change that works the chip harder can cause the throttling that spoils its own test. Repeating bad pairs would then hide the harm. So never replace a visit. Add extra visits beside the first, and end in one of four ways:

| Result | When | What happens |
| --- | --- | --- |
| **No slowdown found** | The rule finds none, and the new build has no extra stalls | Goes on |
| **Slower** | Both stages agree | Bisect and file an issue. No automatic revert, as decided |
| **Unstable** | The new build stalls, times out or throttles more than the old one | A person looks, and the sustained test runs |
| **Inconclusive** | The old build stalls or throttles, the ruler drifts, or data is missing | One new run in a separate sitting. After a second, the owner of the gate decides |

Inconclusive never means passed.

**Test cool and sustained speed separately.** The pairs start rested. A second test paints without rest and reports how long each build lasts before the state drops, and how it runs after that.

**Compare with a fixed old release too.** Ten releases that are each 2.5% slower add up to 28% [C], and comparing only with the last one never shows it. Keep one anchor release, and allow at most 5% in total since then. Only a maintainer moves the anchor, with a written reason.

### Time on the machine, and who decides

A clean comparison of three places takes about 40 minutes, so 21 take 14 hours a day. Seven confirmations add 9 hours 20 minutes [C]. That leaves 40 minutes. A confirmed comparison takes about two hours [C], and butter stops a job at two hours. So:

- **Promotions come first,** with time reserved. Only the newest waiting version is timed.
- **Reviews get a daily cap.**
- **Save after each place,** and set the time limit well above a confirmation.
- **Name one owner,** and alert them when a promotion has waited an hour, as `release` does today.
- **Urgent fixes can pass.** A maintainer names the exact commit and the reason in an issue. It is still timed afterwards.

## 5. What proves a result

**The page still measures itself, so a page can lie.** Butter's worker checks that a report has the right form, not that it is true. Pictures show whether a change looks the same. #777 changed pixels in three cities [M], and was held. They say nothing about speed.

Before any result blocks:

- **We build both versions from source,** in isolation. A fork can forge files that its own workflow uploads.
- **Timing is read outside the page,** from the browser and the system.
- **Each result names** both commits, the test's own version, the browser, the driver and the machine. If one differs, it doesn't count.
- **The release job checks that result before it moves.** Today it moves first and reads the timing afterwards.
- **Comments only inform.** No gate reads one.
- **Unread code never runs directly** on a rented Mac or the Mini.
- **Software stays pinned.** Run old and new versions side by side before an upgrade.

**What someone says they pushed isn't evidence either.** Today a pull request was twice reported to contain a change that its diff on GitHub didn't have. Review caught it both times.

**Where our own evidence is.** #811 describes its results: all 28 warm pairs were faster on butter, and an M4 agreed. The Mini's raw visits and the free Mac notes are working files outside this repository. Butter's tuned visits and its throttle trace are only in work logs. An independent review couldn't check those. The trials below must publish their raw data.

## 6. What exists, and what comes next

**Built:** the paired benchmark (`frames.mjs`) in a sandboxed browser, builds of three places for each pull request, the worker on butter, one comment with pictures per pull request, and a `release` branch that follows the newest checked commit. Nothing deploys from it yet.

| | Next step | We know it works when | Cost |
| --- | --- | --- | --- |
| 1 | **The size budget** from section 1 | A thousand counts agree, and every planted file over a limit is stopped | Small. Free machines |
| 2 | **Geometry bytes and other counts,** on several generations of runner. This needs a clock that tests can set, because opening work is cut into slices of 25, 12 and 6 ms | A thousand runs agree on each. Then none differs more than about 0.3% of the time [C] | Medium. Three engine files. About 2.2 hours for Fareham at butter's speed [C] |
| 3 | **Trusted timing:** driver records, the ruler, outside measurement, and results tied to versions | A page that lies on purpose is caught, and so is every throttle we cause | Medium |
| 4 | **Blind trials** on butter and the rented M4, as in section 7 | Section 7 says | About 10 days on each machine [C], and €149 [P] |
| 5 | **One modest real phone** | We know which lab changes people can feel on it | One phone, or about $306 a month rented [P] |
| Later | **Timings from visitors:** place, release, first or later visit, rough kind of device, rounded times | They move with the lab over several releases | New `privacy.count` words in all 20 languages |
| Later | **Limits as multiples of Paris** | Machines and a phone agree within 10% | Under 2 hours of butter to start [C] |
| Later | **All 272 places** on the reference | Each has five visits, saved one by one | 22.7 hours at a minute a visit [C] |

Visitor timings never include location, exact hardware or anything typed.

### Cloud options

Pages opened on December 28 [P]. Usage prices assume 21 comparisons a day of 35 minutes, before confirmations [A]. **Only GitHub's free Macs were tried.**

| Option | Per month | Account | Verdict |
| --- | ---: | --- | --- |
| **Scaleway,** dedicated M4 | €149 before tax | Personal is possible | **Try first** |
| MacinCloud, dedicated M4 | $165 | Not checked | Second choice. Isolation unconfirmed |
| AWS, dedicated M4 | About $886 | Personal | Costly |
| RunsOn on AWS, Linux with a T4 | About $200, or $106 on spare capacity | Personal AWS. Its graphics quota starts at zero | For layer 2 only |
| Cirrus, part of an M4 Pro | $150 | GitHub organization | Shared, with a virtual graphics chip |
| GitHub's larger Mac | About $2,249 | Organization on a paid plan | No |
| GitHub's free Mac | $0 | Any | No, from partial results |

None is known to need a company account. The free Macs have a real graphics chip, through a virtual device. But Paris took about 3.8 and 3.9 s to open on two of them, with freezes of 559 and 494 ms [M].

## 7. The verdict today: not yet

| Before timing may block | Today |
| --- | --- |
| Results come from outside the page, tied to exact versions | **No** |
| Every throttle is noticed as it happens | **No.** The sign fits 32 visits, looking back |
| The whole rule holds up on real same-build visits | **Not run** |
| Known slowdowns are caught | **Not run.** One real gain of 5 to 7% was seen |
| First and later visits have enough data | **No.** Five first visits per place |
| Capacity, owner and override are settled | **No** |

**Not known:** why butter throttles, what the Mini does while its queue is busy, how a rented Mac behaves, and whether any of these machines predicts a phone.

**Here is the experiment that decides it.** Run butter and the rented M4 for at least a week each, using the exact rule from section 4 and keeping every stall. Mix two kinds of comparison, and hide which is which until all verdicts are in:

- **The same build twice, 299 times.** No false hold would show a rate under 1%, with 95% confidence [C]. That is about 200 hours [C].
- **A planted 5% slowdown, 61 times,** in processor, upload, shader and overdraw work. At most two missed would show that at least 90% are caught, with 95% confidence [C]. For Paris alone that is about 41 hours [C].

These sums also assume independent visits, so report each day separately. Inconclusive results count against the machine: over 1 in 20 and it fails.

**A machine that passes, with the rest of the table done, may hold promotions. If butter fails and the M4 passes, the role moves. If both fail, timing stays advice.** The size budget needn't wait.
