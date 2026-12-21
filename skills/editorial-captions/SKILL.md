---
name: editorial-captions
description: Compose captions that look editorial, not defaulted. Use whenever generating, burning, or choosing caption styles/overlays with open-captions — presets (dynamic_pop, dynamic_calm, tiktok_pop, netflix...), overlays (kinetic_stack, hero_swap, emphasis, karaoke, caption, hook), or custom ASS. Covers typography variance, muted colour discipline, tiered composition, motion (pop/stagger/accumulation), and anti-patterns to avoid.
---

# Editorial captions

Agents compose captions from building blocks. The blocks are tuned so that
*correct composition reads editorial by default* — but only if you compose
them the way the references do. This skill is the composition contract:
recipes, parameters, and the anti-patterns that make output look amateur.

Research basis: `docs/research/dynamic-captions.md` (VEED / InVideo / Motion
reverse-engineered), `docs/caption-styles-research.md`.

## The editorial bar (what "good" means)

1. **Variance** — type must change size, weight, or voice within a statement:
   quiet small tiers + one loud keyword. Uniform lines are subtitles, not
   dynamic captions.
2. **Colour discipline** — monochrome warm white (#F6F1E7) plus *one* muted
   accent. Saturated accents (#FFD43B, #FF4343, pure green/red) read clip-art.
3. **Motion with intent** — keywords land on their spoken beat with a
   decelerating pop + blur settle; tiers stagger; secondary lines accumulate.
   Colour-swap alone is not motion.
4. **Finish** — fine edges (outline ≈2% of font size + soft shadow), tuned
   tracking, no pure black/white, no chunky sticker borders.

## Primitive catalog (pick by intent, not by habit)

| Primitive | Role | Editorial defaults already baked in |
| --- | --- | --- |
| `Style::dynamic_pop(h)` | Huge front-layer word cards (Anton) | 0.060·H, muted gold active, Word+bold, ≤3w/18c |
| `Style::dynamic_calm(h)` | Pop look, karaoke sweep fill | Inter ExtraBold, Karaoke, same palette |
| `Style::tiktok_pop` / `hormozi` | Loud short-form stacks | caller accent — pass a *muted* one |
| `Style::netflix` / `broadcast_sdh` / `youtube_player` | Boxed broadcast CC | neutral white on translucent black box |
| `Style::default` / `dialogue` / `uppercase` | Serif card (Georgia) | warm white, butter active, fine outline |
| `Style::zackd` | Calm narration | Verdana, thin outline, no highlight |
| `Style::stream_lower_third` | News lower-third box | Inter SemiBold, bottom-left |
| `Style::glass()` | VEED Glass tiny reveal line | Inter 44px, BottomLeft, ActiveFuture dim future words, fine 0.9 outline |
| `overlay::kinetic_stack` | 3-tier stack: small lead / huge keyword / small tail | keyword = longest word; serif=true → Georgia Italic keyword; tail accumulates |
| `overlay::hero_swap` | Hero phrases swap + sentence accumulates below (VEED) | ≤2w/14c hero chunks, entrance pop baked in |
| `overlay::emphasis` / `caption` / `wordpop` / `hook` | Talking-head keyword swell, heavy cards, top hook | swell in accent, fade+pop entrances |
| `overlay::karaoke` | Word plates with sweep | plate = warm dark, active word white |
| `overlay::word_plate` | Persistent line, speaking word boxed (Descript) | plate colour caller-set (muted steel `#6FA8C9` default in Python) |
| `overlay::accumulate_stack` | Submagic side stack beside the speaker | chunks <=4w/24c accumulate downward (persistent lines); final chunk = Georgia Italic tail at 70% in accent when >1 chunk |
| `overlay::scatter` | InVideo multi-position scattered words | one word per event, deterministic pseudo-random \pos in the safe band, entrance pop, accent on every word; words fit <=420px |
| `overlay::glide_card` | VEED Glide 2 bottom-left accumulating card | snapshots accumulate word-by-word; keyword..card-end switches inline to the heavy face at 1.25x in accent |

Accent constants in `overlay::core` are the muted set: ACCENT #E5C97E (gold),
RED #DE6B5E (coral), BLUE #6FA8C9. INK is warm paper white #F6F1E7, never
#FFFFFF. Do not reintroduce saturated values at call sites.

## Composition recipes

### 1. Kinetic stack (InVideo/Motion signature) — default choice for statements
- `kinetic_stack(words, fonts, accent, y≈900–1000, size≈170–190, upper, serif)`
- Script shape: 2–6 words. Keyword (longest word, absorbing a following
  short word into a 2-word slam when compact) takes accent + pop;
  lead/tail stay small (36%) in `fonts.body`.
- Variants: `upper=true` + Anton heavy face for energy ("Make them
  IMPOSSIBLE to ignore!"); `serif=true` + white accent for cinematic
  ("our *dystopia* is the result" — emphasis by italic serif, not colour).

### 2. Swap + accumulate (VEED)
- `hero_swap(words, fonts, accent, y≈700, size≈200, upper)`
- Hero phrases swap on their beats; the whole sentence builds below it
  word by word. Use for narration with a quotable line underneath.

### 3. Front-layer pop (short-form hooks)
- `dynamic_pop(1920)` via the writer, or `overlay::caption/wordpop` for
  talking-head. 1–3 words per card; never a full sentence on screen.

### 4. Calm sweep (explainers, narration)
- `dynamic_calm(1920)` or `Style { highlight: Karaoke, .. }` — colour fills
  across words as spoken; keep sizes moderate (≤0.052·H).

### 5. Boxed/broadcast (accessibility-first)
- `broadcast_sdh` / `netflix` / `youtube_player`: no highlight games,
  42×2, box carries contrast. Editorial = restraint here.

### 6. Side accumulate stack (Submagic)
- `accumulate_stack(words, fonts, accent, x≈70, y≈700, size≈58, upper)`
- Chunks (<=4 words / 24 chars) land as persistent left-aligned lines
  stacked downward at 1.35x pitch, uniform bold `fonts.body`; every line
  stays to the statement end. The final chunk drops to a small Georgia
  Italic tail in accent — the quiet coda. Use beside a face, not centred.

### 7. Scatter heroes (InVideo Multi Position)
- `scatter(words, fonts, accent, size≈120, upper)`
- One heavy word per event, entrance-popped in accent at a deterministic
  pseudo-random position in the safe band (x 90..990, y 420..1480); each
  word replaces the last at its own start. Energy/poster moments only —
  never for readability-first captions.

### 8. Glide accumulating card (VEED Glide 2) + Glass reveal
- `glide_card(words, fonts, accent, x≈65, y≈1350, size≈54, upper)` —
  bottom-left snapshots accumulate word by word; from the keyword
  (longest word) to the card end the text switches inline to the heavy
  face at 1.25x in accent. The calm wide-shot sibling is
  `Style::glass()`: a tiny 44px bottom-left line where unspoken words
  sit dim and brighten as spoken (ActiveFuture) — restraint itself is
  the effect; keep the page quiet around it.

## Motion rules (non-negotiable for "dynamic")

- Keyword entrance = fade + **two-stage decelerating pop** (82→97% in 70ms,
  →100% by 160ms) + **blur settle** (2.0→0.4). `entrance_pop` in
  `overlay/text.rs` is the standard; reuse it, don't hand-roll linear pops.
- Tiers stagger by word timing: lead at its first word, keyword at *its*
  word start, tail accumulates from its first word. Never dump all tiers
  in one frame, never leave cumulative snapshots overlapping (each ends
  when the next lands).
- Colour-swap-only output is a *highlight*, not a dynamic caption. If a
  burn shows no scale/blur motion, it fails the bar.

## Typography rules

- **Two voices minimum** per dynamic statement: heavy display (Anton /
  Inter Black / Inter ExtraBold) vs quiet sans (Inter SemiBold) — or sans
  vs italic serif (Georgia Italic). One family at one weight = flat.
- Tier ratio: keyword 100%, quiet tiers ≈36%. Hero spans ≤920px at 1080 wide.
- Verify every named font resolves on the burn machine (`fc-match "<name>"`
  must return that family, not a fallback). Anton, Inter (all weights),
  Georgia, Arial, Verdana, OpenMono resolve widely; Roboto/IBM Plex do not
  everywhere — pass explicit `Fonts` when in doubt.
- Sentence case for serif/cinematic; uppercase only for condensed display
  faces (Anton) in energy stacks.

## Colour rules

- Ink #F6F1E7, outline warm black #16130F, muted accents only (gold
  #E5C97E, amber #D9AE7C, sage #7FA98C, coral #DE6B5E).
- One accent per caption system. Monochrome + italic/scale emphasis
  (Motion style) beats adding a second colour.
- Box styles carry their own contrast — keep text neutral #F5F5F5 there.

## Anti-patterns (instant amateur tells — never ship)

- Outline >3% of font size, or pure #000000 outline at full strength.
- Saturated accent (#FFD43B / #FF4343 / #22C55E / #14A8FF) anywhere.
- Pure white #FFFFFF text on bright footage; grade/darken the backdrop
  or add the box instead.
- Uniform-size full-sentence lines presented as "dynamic".
-*`caption`/`hook` with the word-pop swell replaced by a flat colour swap.
- Meta/demo copy burned into output ("captions that move", labels in-frame
  unless the user asked for a showcase).
- Cumulative text events left overlapping at the same position (garbled
  overprint) — snapshots must end when the next begins.
- Fonts named without checking they resolve; silent fallback changes the
  whole look.

## Verify before delivery

1. Burn 3 frames: before keyword, at keyword+80ms (mid-pop: slightly
   large + soft), and settled. Check tiers, edges, no overprint.
2. Read the frames at full size — downscaled previews hide edge/overlap
   defects.
3. Confirm the accent is the only saturated element and quiet tiers are
   actually quiet. If everything shouts, it fails.
