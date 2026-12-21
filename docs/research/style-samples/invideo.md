# InVideo Dynamic Captions — 7 online video samples, reverse-engineered

Date: 2026-12-21 · Repo: open-captions · Background: [dynamic-captions.md](../dynamic-captions.md)
(its 3 X examples are excluded here and do not count toward the 7).

Status legend: **OBSERVED** = seen in frames extracted from the downloaded video ·
**INFERRED** = vendor docs/marketing, chapter titles, or letterform identification ·
**UNKNOWN** = could not access/measure.

## TL;DR

Only **one** of the seven (E1, Joshua Esca, Apr 2026) is an explicit demo of the 2026
"Dynamic Captions" product named in InVideo's blog. It is also the richest: behind-subject
heroes, gradient letters, and scattered multi-position words all appear in 45 s.
E2–E3 (GuidedAI, Jan 2025) show InVideo's *previous* subtitle-preset system (Castor,
Komika, Hormozi…) full-screen — different names from the blog's 10, so they are catalogued
separately and **not** silently mapped onto the blog list. E4 is the 2026 agent editor
adding custom orange captions by prompt. E5–E7 are InVideo-generated videos whose burned
captions are visible in editor previews (word-highlight, plain white, serif-held-line).

Of the blog's 10 presets, **observed on screen**: Bold Text Behind (E1); Subtitle
Highlight / Difference Text behaviour (E2 Standard/Hormozi, E5); Gradient Center
behaviour (E1, letters only); Multi Position behaviour (E1). **Not found in any frame**:
Subtitle Scribble Highlight, Scroll Text, Serif Italic Text Behind. Serif Sans Serif
*Mixed* is only partially evidenced (mixed tiers in E1, serif alone in E7).

Downloads were capped at ≤480p by yt-dlp format availability (n-challenge warning on
most; a few IDs 403'd entirely — see Dead ends). Resolutions below are the analysed
downloads, not necessarily the upload masters. Colour hexes are means of thresholded
pixel buckets in the named frame regions (compressed video, ±~10%).

## Summary

| ID | Source (channel, date) | Style(s) shown | Duration / analysed res |
|---|---|---|---|
| E1 | [Joshua Esca — Auto Dynamic Captions That Actually Look Good](https://www.youtube.com/watch?v=_vSubu_1nsk) (2026-04-04) | 2026 Dynamic Captions: behind-subject hero, gradient hero, multi-position scatter (unnamed in video) | 45.0 s, 640×480, 24 fps |
| E2 | [GuidedAI — Which Subtitle Style is Perfect…](https://www.youtube.com/watch?v=VDcQuyDzjVM) (2025-01-03) | Legacy InVideo AI presets ×11: Castor, Komika, Standard, Outline, All Caps, Karaoke With Band, Hormozi, One Word, Bold Popping, Word Shake, Comic (chapter-named) | 194.8 s, 640×360, 30 fps |
| E3 | [GuidedAI — How to Customize Your Subtitles](https://www.youtube.com/watch?v=yOG81AW313Q) (2025-01-10) | Customised preset in editor player: red italic word; yellow-on-black-band block | 70.1 s, 640×360, 30 fps |
| E4 | [Mark Ai Guy — AI Edited My ENTIRE Video in Invideo](https://www.youtube.com/watch?v=zJYYTRrWtfM) (2026-10-18) | Agent-editor custom captions: bold orange Montserrat (Theme "Static") on vertical UGC clip | 658.6 s, 854×480, 30 fps |
| E5 | [Youri van Hofwegen — Invideo AI Full Tutorial 2026](https://www.youtube.com/watch?v=9rpOO0Bh7i0) (2025-11-22) | InVideo-generated ad in editor: white + lime-yellow word highlight | 764.5 s, 854×480, 30 fps |
| E6 | [InVideo For Content Creators — AI text-to-video tutorial](https://www.youtube.com/watch?v=x4VJ7DSkOqg) (2023-09-01) | InVideo-generated Shorts: plain white 2-line subtitles; presenter's own white/yellow highlight captions | 498.1 s, 640×360, ~24 fps |
| E7 | [Shax Finance — How To Add Subtitles In InVideo AI](https://www.youtube.com/watch?v=T59jlG53yMI) (2025-03-01) | InVideo-generated video fullscreen preview: white serif sentence held across cuts | 99.5 s, 640×360, ~30 fps |

Evidence per example: contact sheets at 1 fps (short videos) or 1 frame/10 s (long
tutorials, to locate caption moments), then full-size frames at named timestamps —
all viewed. Scratch frames were kept outside the repo and are not committed.

---

## E1 — Joshua Esca: 2026 Dynamic Captions applied to talking-head footage

- Source: https://www.youtube.com/watch?v=_vSubu_1nsk — "if you don't want to spend
  hours editing captions like I do, I think I have the perfect solution with invideo
  dynamic captions" (description, OBSERVED). 45.0 s, 640×480, 24 fps (ffprobe).
- Structure (OBSERVED): 0–~16 s montage of captioned clips; ~16–27 s screen recording
  ("go to invideo → choose dynamic captions → pick a style → upload your footage");
  ~27–45 s captioned clips again. No preset names are spoken/shown legibly (OBSERVED).

| Aspect | Finding |
|---|---|
| Layout | Heroes span 85–100% of width at head/torso height and are **occluded by the subject** ("WELL," 5.5 s; "ELEVATING" 14 s — head covers middle letters; ""INVIDEO"" 43 s). Small/script tiers sit front-layer at chest/laptop height. Scattered small words occupy left/right thirds (37 s, 40 s). (OBSERVED) |
| Typography | Hero: ultra-bold condensed grotesque, uppercase (Anton/Inter-Black class). Secondary: brush-script/handwritten display ("CREATIVITY", "RIGHT NOW", "you ON SOME GAME") and plain bold grotesque small words ("SO", "instead", "with"). Exact fonts UNKNOWN. (OBSERVED letterforms) |
| Colours | Hero orange bucket ≈ `#DE9A4E` (means `#D8984F`–`#E09D4E`) on "WELL,"/"I GET IT"/""INVIDEO""; white `#FFFFFF` heroes ("BUT…HAVE / THE HOURS"); gradient letters white→peach (peach bucket `#E4C1A9`, white bucket `#DDE5E2`) on "ELEVATING"/"NEW WAVE". No plates. (OBSERVED sampling) |
| Motion | Frames at 2.6/2.9/3.2/3.5 s: the "BUT DON'T HAVE" tier enters orange, blurred/low-opacity, and settles to opaque white by ~3.5 s — a ~0.6 s blur+colour+fade landing (24 fps source, 0.3 s sampling). At 40 s words are depth-blurred (flying in/out of focus). Single-word heroes dwell ~1–2 s. Precise easing UNKNOWN. (OBSERVED sequence) |
| Grouping | Hero 1–2 words ("WELL,", "I GET IT", "NEW WAVE"); script tier 1–4 words; scatter 1 word per position ("SO"/"instead", "you"/"FOCUS"/"ON"). (OBSERVED) |
| Plate | None on heroes/script tiers. (OBSERVED) |

Blog-preset mapping (INFERRED, video names no preset): behind-subject heroes ≈
**Bold Text Behind**; cream→peach letters ≈ **Gradient Center Text** (but off-centre
and behind-subject here); scattered words ≈ **Multi Position Text** / **Plain** variant;
mixed condensed + script tiers ≈ **Serif Sans Serif Text** only loosely (script ≠ serif).

**Buildable spec (1080×1920), front-layer approximation:** hero Anton/Inter Black
150–170 px uppercase white or `#DE9A4E`, shrink-to-fit ≤1000 px, centre y≈880–980,
1–2 words/card; script tier 64–80 px brush font (fallback italic serif) white at
y≈1150; small tier 54–64 px white. Motion: 82→100% scale + blur 2→0.4 + fade over
~300–600 ms (cf. existing entrance_pop).

**Verdict: ASS-IMPOSSIBLE as shown** — behind-subject occlusion needs a matted
two-pass composite; true per-letter gradient needs a glyph-ramp primitive.
Front-layer hero + tiers are BUILDABLE today (dynamic_pop / kinetic_stack /
hero_swap); scatter positions NEEDS-PRIMITIVE (per-word pos scatter mode —
Tag::Pos exists, no overlay mode emits per-word positions).

## E2 — GuidedAI: all 11 legacy InVideo AI subtitle presets, full-screen

- Source: https://www.youtube.com/watch?v=VDcQuyDzjVM — chapters (OBSERVED from
  description/metadata): Castor 0:28, Komika 0:45, Standard 0:57, Outline 1:07,
  All Caps 1:19, Karaoke With Band 1:34, Hormozi 1:41, One Word 1:55, Bold Popping
  2:12, Word Shake 2:28, Comic 2:45. 194.8 s, 640×360, 30 fps. Each preset plays
  full-screen on black; frames below sampled mid-segment (34/50/62/73/86/97/108/
  124/140/156/170 s) and viewed. **These are the Jan-2025 InVideo AI subtitle
  presets, not the blog's 2026 ten** (INFERRED from dates/names).

| Preset (frame) | Observed style |
|---|---|
| Castor (34 s) | Whole-card **yellow plate** (`#F7FB14` bucket) with black bold uppercase grotesque; speaking word "IF" in **blue** on the plate (blue bucket `#3B78CF`). One line, ~7 words, centred. |
| Komika (50 s) | Bold **italic comic/blackletter-ish** slanted uppercase, white; active "YOU'RE" yellow (`#EDF52F`). One long line ~9 words. |
| Standard (62 s) | Bold grotesque lowercase/sentence, white; active word yellow (`#EEF32C`). ~4 words/line. |
| Outline (73 s) | Plain white regular grotesque sentence-case, **no visible active recolour** in frame; emphasis presumably by outline stroke only. UNKNOWN what animates. |
| All Caps (86 s) | Bold grotesque **uppercase**, white; active "LETTERS," yellow. Two lines. |
| Karaoke With Band (95–100 s, 1 s + 4 fps sampling) | **No band and no highlight visible in any sampled frame** — plain white sentence ("As you can see this is a lame one,") then cut. Either the band is black-on-black in this demo or the preset rendered plain. UNKNOWN. |
| Hormozi (108 s) | Bold grotesque sentence-case white; active "subtitles" yellow (bucket `#E0D23C`, dimmer — possibly mid-fade). ~5 words. |
| One Word (124 s) | Short phrase alone centred ("IT'S SUPER"), bold italic condensed white, ~2 words, small (not hero-sized). |
| Bold Popping (140 s) | **Single word** alone ("dynamic,"), bold lowercase grotesque, **entire word yellow** (`#EDF328`). |
| Word Shake (156 s) | Single word ("something") white bold with **wavy/jittered baseline** (letters alternate vertical offset). |
| Comic (170 s) | Italic comic slanted bold white ("COMIC-STRIP STYLE") with trailing "to" smaller and dropped — comic-style staggered sizing. |

Motion beyond statics: UNKNOWN from stills except Word Shake (static frame already
shows jittered glyphs). Grouping ranges 1 word (Bold Popping/Word Shake) to ~9
words/line (Komika). All centred mid-frame on black in this demo (OBSERVED).

**Buildable specs (1080×1920):** Castor — Style{border_style=3, back_color=yellow
#F5F814, color=#111111, active=#2E6BD8, upper=true, size≈72, highlight=Word},
max_words 7: BUILDABLE (box is whole-card; per-word blue works via active colour).
Standard/Hormozi/All Caps — Style{highlight=Word, active=#EDF52F, color=#FFFFFF,
size≈76–84}, All Caps adds upper=true: BUILDABLE (dynamic_pop/tiktok_pop family).
Komika/Comic — bold-italic display font substitution: BUILDABLE with font fallback
caveat. One Word/Bold Popping — emphasis/wordpop single-word cards max_words=1–2:
BUILDABLE. Outline — highlight=None, thick outline: BUILDABLE. Karaoke With Band —
highlight=Karaoke (kf sweep) or overlay karaoke plate: BUILDABLE (but vendor demo
shows no visible band).

**Verdict: BUILDABLE** (current primitives) except Word Shake:
**NEEDS-PRIMITIVE** (per-glyph vertical jitter/rotation events).

## E3 — GuidedAI: customised subtitle preset in the editor player

- Source: https://www.youtube.com/watch?v=yOG81AW313Q (2025-01-10). 70.1 s,
  640×360, 30 fps. Mostly editor UI; the InVideo player preview (cat clip) is visible
  at ~4 s and ~67 s (OBSERVED).

| Aspect | Finding |
|---|---|
| Layout | Caption bottom-centre inside the player clip (≈80% height of clip). (OBSERVED) |
| Typography/colours | At 4 s: single word "COMMUNICATION" in **red italic bold** (red bucket `#98000E` incl. outline; strokes appear bright red), slanted serif/display italic. At 67 s: "CATS ARE MUCH MORE SELECTIVE WITH THEIR VOCALIZATIONS" in **yellow uppercase bold** on a solid **black band/plate** spanning the caption width, two lines. (OBSERVED visually; yellow hex not isolated by bucket — approx `#E8E81C` INFERRED) |
| Motion/grouping | UNKNOWN (still frames); the 67 s block is a full-sentence card, the 4 s card is one word. This is a *customised* preset (video topic), so colours may be user-chosen, not a named preset. (INFERRED) |

**Spec (1080×1920):** band variant — Style{border_style=3, back_color black opaque,
color/active yellow #E8E81C, upper=true, size≈64, max_lines=2,
alignment=BottomCenter, bottom≈430} ≈ broadcast_sdh with yellow active.
Red-italic variant — italic serif/grotesque face, color=#D40000, single-word cards.

**Verdict: BUILDABLE** (plate via border_style=3; italic via font-name fallback
e.g. "Georgia Italic", as kinetic_stack(serif=true) already does).

## E4 — Mark Ai Guy: agent editor writes bold orange Montserrat captions

- Source: https://www.youtube.com/watch?v=zJYYTRrWtfM (2026-10-18). 658.6 s,
  854×480, 30 fps. Caption segment ≈430–460 s (agent chat + editor) and ≈612–640 s
  (inspector + fullscreen review of the vertical UGC clip). Frames at 445/455 s and
  a centre-crop of the 636 s frame were viewed.

| Aspect | Finding |
|---|---|
| Agent text (OBSERVED, read in frame) | "I'm reading that as **bold Montserrat captions in a rich orange**. I'll add them to the current cut without changing its pacing, audio, or framing." · "Dope UGC: bold orange captions — Processing" · "The caption pass is underway. I'll check the spelling, timing, and placement when it lands." |
| Inspector (OBSERVED) | Captions tab: **Theme "Static"**, **Font Montserrat**, **Case Original**, **Size slider ≈36–43** (value changes as he drags it, 612–618 s frames), Remove punctuation = None. |
| Rendered caption (636 s crop) | "This is Dope, and the / sugar-like glass" — **orange bold sentence-case grotesque, 2 lines, bottom area of the vertical clip, no plate**, left-of-centre under the product. Stroke-pixel subset ≈ `#A75F2B`; appears as rich burnt orange ≈ `#C05F26` (INFERRED approx — bucket contaminated by beige counter). |
| Motion/grouping | UNKNOWN from stills (no motion frames sampled); grouping ≈5 words/line, 2 lines. |

This is a *prompted custom* style in the agent editor, not a named blog preset
(INFERRED). It resembles Subtitle Highlight minus the highlight (uniform orange).

**Spec (1080×1920):** Style{font="Montserrat", active_bold=true, color/active=
#C05F26, size≈58, max_chars≈24, max_lines=2, highlight=None, outline=#000000
width≈3, alignment=BottomCenter, bottom≈380} (clear of Shorts chrome; caption sits
low in the vertical clip, product kept clear per prompt).

**Verdict: BUILDABLE** — plain current Style; the agent/"Theme Static" naming is
product chrome, not a rendering primitive gap.

## E5 — Youri van Hofwegen: generated-ad word-highlight caption in editor player

- Source: https://www.youtube.com/watch?v=9rpOO0Bh7i0 (2025-11-22). 764.5 s,
  854×480, 30 fps. Evidence: editor player at ~500 s showing the InVideo-generated
  vertical perfume ad ("One Spray. All Eyes. Nasomatto."), centre-crop viewed.
  (His own channel captions elsewhere in the video — white with blue active word on
  dark blue — are the creator's burned style, **not** counted as InVideo evidence.)

| Aspect | Finding |
|---|---|
| Layout | Bottom-centre of the vertical clip, one line: "En las sombras del". (OBSERVED in crop) |
| Typography/colours | Bold grotesque, sentence case; resting words white (`#E9ECED` bucket), speaking word "sombras" **lime-yellow** (`#D7E957` bucket). No plate; dark outline/shadow only. (OBSERVED sampling) |
| Motion/grouping | 4 words/card, 1 line. Motion UNKNOWN from stills. |

Mapping: behaviour = blog **Subtitle Highlight** (INFERRED).

**Spec (1080×1920):** Style{font heavy, size≈68, color=#FFFFFF, active=#D8E021,
highlight=Word, outline_width≈5, max_words=4, max_chars=18, bottom≈430}
— i.e. dynamic_pop recoloured, or tiktok_pop(accent).

**Verdict: BUILDABLE** with current primitives.

## E6 — InVideo For Content Creators (2023 tutorial): generated Shorts subtitles

- Source: https://www.youtube.com/watch?v=x4VJ7DSkOqg (2023-09-01). 498.1 s,
  640×360. Evidence: generated vertical Shorts playing full-height at ~436–452 s
  ("you start tomorrow?", "Transform your day") and in the editor player at 452 s.

| Aspect | Finding |
|---|---|
| Generated-video captions (OBSERVED) | **Plain white bold grotesque, 1–2 lines, centred low** in the vertical clip ("you start / tomorrow?", "Transform your day"); no active-word colour visible in sampled frames; no plate. |
| Presenters' own captions (attribution INFERRED) | Throughout the tutorial: white bold uppercase grotesque centred, speaking word **yellow** ("IN UNDER FIVE MINUTES."), one phrase per card. Consistent with the Standard/Hormozi behaviour in E2, but these are the channel's burned-in captions — provenance as an InVideo preset is INFERRED, not proven. |

**Spec (1080×1920):** plain variant — Style{highlight=None, color=#FFFFFF,
size≈62, max_lines=2, max_words=6, bottom≈460, outline_width≈5} (≈ plain()/
dialogue()). Highlight variant — as E5 with active `#F2E313`.

**Verdict: BUILDABLE** for both variants.

## E7 — Shax Finance: serif sentence subtitle held across cuts (fullscreen preview)

- Source: https://www.youtube.com/watch?v=T59jlG53yMI (2025-03-01). 99.5 s,
  640×360. Evidence: at ~85 s the InVideo editor player is shown; at ~89–93 s the
  generated video plays **fullscreen** ("To exit full screen, press Esc" hint,
  invideo/product bug, Storyblocks/iStock watermarks). Same caption line persists
  over two different B-roll shots (office man → stopwatch hand).

| Aspect | Finding |
|---|---|
| Layout | Bottom-left of frame, clear of the subject's hands/desk. (OBSERVED) |
| Typography/colours | **White serif (Times/Georgia class), sentence case**, regular weight, one line: "It's time to work smarter, not harder!" No plate, no active recolour visible. (OBSERVED) |
| Motion/grouping | Line **holds across a hard cut** (≥4 s, frames 89→93 s) — sentence-level card, not per-word. Entrance UNKNOWN. |

Mapping: a serif front-layer subtitle — closest blog neighbour is Serif Sans Serif /
Serif Italic territory, but it is neither italic nor mixed in these frames (INFERRED).

**Spec (1080×1920):** Style{font="Georgia", size≈54, color=#FFFFFF, highlight=None,
max_chars≈42, max_lines=1, alignment=BottomLeft, margin_left≈60, bottom≈300,
outline_width≈3}.

**Verdict: BUILDABLE** with current primitives (Style + alignment/margins).

---

## Vendor style catalog (deduplicated, distilled from E1–E7)

### A. Blog's 10 Dynamic Captions presets — coverage

| Blog preset | Status in E1–E7 | Evidence |
|---|---|---|
| Subtitle Highlight | **OBSERVED** | E2 Standard/Hormozi (white + yellow active), E5 (white + lime active) |
| Subtitle Scribble Highlight | NOT FOUND | No hand-drawn stroke/underline in any frame. Joshua's brush-script words (E1) are a font, not a scribble highlight. |
| Difference Text | INFERRED match | E2 Castor (blue active on yellow plate) and Standard/Hormozi are contrast-separation behaviours; no frame is labelled "Difference". |
| Gradient Center Text | OBSERVED behaviour, INFERRED name | E1 "ELEVATING"/"NEW WAVE": white→peach gradient letters (peach `#E4C1A9`), but off-centre and behind-subject, not the blog's centred treatment. |
| Multi Position Text | OBSERVED behaviour, INFERRED name | E1 37 s/40 s: words scattered left/right/centre at different heights, some blurred. |
| Multi Position Text Plain | INFERRED (weak) | E1 37 s small scattered words ("SO"/"instead") may be the plain variant; no label distinguishes the two. |
| Scroll Text | NOT FOUND | No horizontal scroll/marquee in any frame. |
| Serif Sans Serif Text | PARTIAL | E7 serif alone (front, held line); E1 mixes condensed sans + script tiers. No frame shows serif+sans mixed *within* one caption line. |
| Bold Text Behind | **OBSERVED** | E1: "WELL," (5.5 s), "ELEVATING" (14 s), ""INVIDEO"" (43 s) — hero letters occluded by head/torso = matted behind-subject. |
| Serif Italic Text Behind | NOT FOUND | No behind-subject serif-italic frame (E7's serif is front-layer; E1's script is front-layer). |

### B. Legacy InVideo AI subtitle presets (E2, Jan 2025 — predecessor system)

| Preset | Distilled style | Buildable? |
|---|---|---|
| Castor | Yellow plate `#F7FB14`, black bold uppercase, blue active `#3B78CF` | BUILDABLE (border_style=3 + Word highlight) |
| Komika | White bold italic comic slanted uppercase, yellow active `#EDF52F` | BUILDABLE (font substitution) |
| Standard | White bold grotesque sentence, yellow active | BUILDABLE |
| Outline | White regular sentence, stroke-only emphasis (frame shows no recolour) | BUILDABLE |
| All Caps | White bold uppercase (2 lines), yellow active | BUILDABLE (upper=true) |
| Karaoke With Band | Plain white sentence in all sampled frames — band **not visible** | BUILDABLE (Karaoke/karaoke), vendor behaviour UNKNOWN |
| Hormozi | White bold sentence, yellow active | BUILDABLE |
| One Word | 1–2 word italic condensed white card | BUILDABLE |
| Bold Popping | Single word, whole word yellow `#EDF328` | BUILDABLE (wordpop/emphasis) |
| Word Shake | Single word, jittered/wavy baseline | NEEDS-PRIMITIVE (per-glyph jitter) |
| Comic | Italic comic white, trailing word smaller/dropped | BUILDABLE (font substitution) |

### C. Other distinct behaviours observed (no blog/legacy name)

| Style | Example | Verdict |
|---|---|---|
| Agent custom: bold orange Montserrat sentence, 2 lines, no plate (Theme "Static", Case Original) | E4 | BUILDABLE |
| Yellow uppercase on black band plate, full-sentence card | E3 (67 s) | BUILDABLE (border_style=3) |
| Red italic single word, bottom-centre | E3 (4 s) | BUILDABLE (italic font fallback) |
| Plain white 2-line centred-low subtitles (generated Shorts) | E6 | BUILDABLE |
| White serif sentence held across cuts, bottom-left | E7 | BUILDABLE |
| Brush-script tier word(s) front-layer over/behind hero | E1 | BUILDABLE as font tier (kinetic_stack serif-style swap / custom font); exact brush face UNKNOWN |
| Depth-blurred flying words (entrance blur/focus) | E1 (2.9 s, 40 s) | Partially BUILDABLE (entrance_pop blur/fade exists; focus-pull DOF is a video effect, ASS-impossible) |

## Dead ends / tried and rejected

- **Vendor pages:** invideo.io/dynamic-captions/, /tools/dynamic-captions/,
  /ai-caption-generator/, /make/ai-captions/, /tools/auto-captions/ → HTTP 403
  (Cloudflare) via urllib; only the blog post (/blog/how-to-add-captions-to-videos/,
  200) was fetchable. No embedded MP4/YouTube IDs found in the blog HTML.
- **YouTube search:** dozens of "add subtitles in InVideo" guides are dark-UI screen
  recordings with no legible caption preview — downloaded and sheet-viewed:
  WJodq9xvYXU (How To Fix Pro), rtPndYDp8pw (SimplyStep, remove-subtitles — clip shown
  *without* captions), ACb-ibILqzc (Tech Info — one tiny player caption "Football is
  more than just a game." at 68 s; too small to reverse-engineer reliably, not counted).
- **Download failures (yt-dlp HTTP 403, n-challenge):** gQeGFfpaqxE (SimplyStep),
  iUtHuWqJ4Rs (Harry Helps You), IeA-gIHyFRQ (Glen Knows Everything),
  8P030ekbzqI (Didasko Media). Descriptions/metadata were read; no frames.
- **Long 2026 tutorials scanned at 1 frame/10 s, no Dynamic Captions segment:**
  ZckZT8sHC-M (Think Media — agent tests are colour-grading/B-roll/export),
  c8Q_2qUBSJc (AI for Real Life — interview editing). Excluded.
- **False positives:** 3WMazrwPDkw "Dynamic Auto Captions" is **Filmora**, not InVideo
  (description confirms) — excluded. youtube.com/@invideo has no videos tab (wrong
  channel); the x4VJ7DSkOqg channel's 365-video catalogue contains no caption-titled
  video. VEED/Filmora/CapCut dynamic-caption tutorials (WNpWJH-EsK8 etc.) excluded
  as non-InVideo.
- **Reused background examples:** the X launch ad (background doc Example 2) and the
  VEED/Motion X videos were not re-counted, per brief.