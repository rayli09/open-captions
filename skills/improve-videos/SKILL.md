---
name: improve-videos
description: Make the skills that make videos better, round by round, with blind judges. Use when videos come out weak in the same way again, when a video skill is to be changed or checked, or to find out which of two versions of a video is better.
---

# Improve the skill, not the video

A round makes the same videos twice, with the skill as it is and with one change, and keeps the change
only if judges who don't know which is which prefer it. A fix in one video helps that video. A line in the
skill helps all that follow.

## A round

1. **Briefs that stay.** At least eight products of different kinds, one paragraph each: what it does, for whom, the
   one thing to show. Never change a brief to suit a skill. The products must be real, so there is something true to show.
2. **Find the biggest gap.** Judge what the present skill makes, next to work that is known to be good, and read the
   answers across videos. Name the one fault that costs most: opening, script, proof, cutaways or picture. What
   the person you work for said about it counts more than any judge.
3. **Change one thing.** Write it as a reason and an example, not as a number or a duty: "open on the picture you would describe
   to a friend", never "three cuts in two seconds". Each round also takes out a rule that no longer earns its place.
4. **Try it on paper first.** Script and first picture for every brief, old skill and new, each written by an agent that
   sees only its own version. That costs next to nothing. Film only what won there.
5. **Film two or three** of the briefs, and judge them against the last versions.
6. **Keep or go back**, below. Write the round down either way: gap, change, counts, cost, decision. An idea that lost is
   worth as much as one that won, so nobody tries it again.

## Judging

```bash
oc blind list.json round-3/hooks --until 3 --cover 0,0.94,1,0.06   # openings alone, in pairs
oc tally round-3/hooks                                             # who won, with the names back
```

`oc blind --help` has the form of the list. Each judge is a fresh agent that made none of it. Give it its own folder, one of the
question sheets, how many items it holds, and where to write its answer, and nothing else: no project, no goal, not which version is new, never
`key.json`. An agent started from your session may know your products from its memory: for anything close, use briefs
of products it can't connect to you. Cover labels such as "AI-generated" on all clips alike, or they answer for the judge.

| Question sheet | List | Answers |
| --- | --- | --- |
| [hook](judges/hook.md) | pairs, `--until 3` | which opening stops a thumb, and what it leaves open |
| [whole](judges/whole.md) | pairs | which gets watched to the end, which looks filmed, and why |
| [cutaways](judges/cutaways.md) | single clips | which shots are there for the sake of it, and where the flow breaks |

Two judges for each list see every pair both ways round. If they disagree, the two are equal. More judges add little, since
they are the same mind; more briefs do. "same" counts for neither side. Now and then slip in one video against itself: a judge
who finds a winner there is guessing.

## Keep or go back

- **On paper:** the new version wins seven of eight briefs on the question it was meant for. By luck that happens
  about once in 28 tries; six of eight, once in 7.
- **Filmed:** it wins that question in every video made, and loses no other question in more than one.
- **The person's choice** beats both. Show them A and B without saying which is new, a pair or two each
  round, and note where the judge had it differently.
- Anything else goes back to the old skill. A draw does too: shorter is better.

## What the judge is good for

Measured on 26 December 2026 with 29 real videos by five software companies, eleven of our own, and 16 judges. Ours were all AI-made.

| Asked | Result |
| --- | --- |
| Was it made by AI? | All 9 of ours put at 80 or more of 100, all 21 real ones at 8 or less. It can't yet say "better than last time" that way, so compare in pairs. |
| Which of our own is better, where the person had said so? | 4 of 4 |
| Our openings against those of videos that took off | Ours lost 8 of 9, as the person had said. Asked simply for a mark out of ten, judges gave the same openings 6 or 7: always ask what is left open. |
| Which shots are there for show? | In our ads whose B-roll the person disliked, up to half and more (9 of 16, 4 of 5); in four of five real videos none or one, in the fifth half |
| Which of two videos of one company got the views? | 9 of 14, and 8 of 14 with the hook sheet: no better than a coin |

So it finds faults, and tells better from worse where the difference is plain. **It can't tell what will go viral**, and must never be
quoted for that. Views on real videos are partly paid for, too. It sees stills and reads words: it never hears a voice, a joke's timing or a
bad mix, and sees movement only as jumps. Once videos are published, how many viewers stay after three seconds and to the end
is the judge that counts. Check this table again when the model behind the judges changes.
