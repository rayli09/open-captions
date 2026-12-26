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
   sees only its own version. That costs next to nothing. Film only what won there. Ideas come first: next section.
5. **Film two or three** of the briefs, and judge them against the last versions.
6. **Keep or go back**, below. Write the round down either way: gap, change, counts, cost, decision. An idea that lost is
   worth as much as one that won, so nobody tries it again.

## New ideas, before climbing

Rounds make a video better at what it already is. They never find a different one, so look widely first.

- **Several agents, each from its own starting point,** who don't see each other's work: the user's most shameful moment, a comic
  reversal, a trade or ritual that has nothing to do with the product, everything an advert must never do. Change the starting points
  from round to round.
- Each first writes down the three ideas anybody would have, throws them away with everything like them, and then finds five.
  An idea is a sentence someone could retell, and its first three seconds.
- **Different viewers pick,** blind, with [ideas](judges/ideas.md): not one critic three times, but say a student, a shopkeeper and a
  founder. Mix in a few clichés on purpose. If one gets picked, the judging rewards the faultless, not the fresh: fix that first.
- Write the best two for each brief as scripts and let a fresh agent choose. A good idea often dies in the script.
- **Show the person the risky one** too, the idea the viewers most expect to split a room, even if it didn't win.

In the first round of this (26 December 2026, eight briefs, 184 ideas), unrelated trades gave 40 of the ideas and 34 of the 72 picks. Our
usual way gave 16 ideas and 1 pick, the planted clichés none. As scripts, the fresh ideas won only 5 of 8 at first, because their openings
had to be worked out. Told that the first second must be plain and only what happens next a mystery, they won 6 of 8, but showed the product less
clearly than the old way in 5. So: fresh ideas are cheap to get, and what they lose on the way is clarity and the product.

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
| [ideas](judges/ideas.md) | a text, numbered, shuffled for each viewer | which they want to see, what they have seen before, which is risky |
| [scripts](judges/scripts.md) | a text of pairs, sides swapped for the second judge | the same as whole, on paper |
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
bad mix, and sees movement only as jumps. A model that takes video with sound can listen (we used Gemini 4 Carbon, December 2026). Ask it for faults with
their seconds: it caught a word spelled out letter by letter and a slurred punchline that every silent judge had missed. Don't take its winner alone: it preferred an ad the person had
called scripted, 3 times of 4, and it leans on the order of the clips, so ask both ways round. And small recuts swing the count: one ad went from 4 to 0 to 0 to 2 against the same rival after 2.4
more seconds of song. Add the rounds up before you believe a win.

So measure the sound beside a video people liked: `oc words`, then the share
of silence and the words said before each pause ([talk.md](../worth-watching/talk.md) has what we found). Our ads passed the judges on talk while half of them was silence. Once videos are published, how many viewers stay after three seconds and to the end
is the judge that counts. Check this table again when the model behind the judges changes.
