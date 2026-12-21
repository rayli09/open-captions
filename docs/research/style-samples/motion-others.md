# Motion/Mosaic + fallback dynamic-caption video samples (6)

Date: 2026-12-21 · Companion to [dynamic-captions.md](../dynamic-captions.md)
(its three X examples are excluded here per brief).
Legend: **OBSERVED** = seen in frames/pixels actually retrieved ·
**INFERRED** = vendor docs/marketing or letterform ID · **UNKNOWN** = not measurable.

## TL;DR

Motion/Mosaic yields only **two** distinct caption-bearing videos outside the
excluded X launch: the `motion.so` homepage hero (`M2`) and its
`founders-typefast` example export (`M1`). The other homepage asset
(`founders-footage`) is the clean *input* to `M1`, with no captions.
The remaining four samples are topped up from official vendor demos:
Submagic (`S1`, a creator's vertical Custom-Captions demo), Descript
(`D1`, official Fancy Captions tutorial), Vizard (`V1`, official
Auto-Generate-Clips tutorial) and Klap (`K1`, official landing-page
caption-editor loop). No sample is padded with a duplicate: the one overlap
(M2's founders segment reuses M1's footage/treatment) is flagged in both
entries and M2's evidence rests on its distinct vertical-clip segment.

How: `yt-dlp` (≤720p/1080p analyses; masters noted), `ffmpeg` contact
sheets at 1 fps + full-res stills at caption beats, pixel sampling with
`uv run --with pillow` (crop box → predicate average, ±~10/255 under JPEG).
Scratch videos/frames in `/tmp/style-motion/` (not committed).

## Summary

| ID | Vendor | Source | Style (short) | Duration |
|---|---|---|---|---|
| M1 | Motion (Mosaic) | https://assets.frameapp.ai/motion-lander/gva-examples--stories--founders-typefast-718ea5f2a8b2.mp4 (via https://motion.so/) | Floating accumulating transcript, pink keyword, entity chip | 77.0 s, 1920×1080 |
| M2 | Motion (Mosaic) | https://assets.frameapp.ai/motion-gva-v16-1-web-72a251474e.mp4 (via https://motion.so/) | Vertical clip: 2-word cards → cream kinetic-stack slam | 124.6 s, 1920×1080 |
| S1 | Submagic | https://www.youtube.com/watch?v=pe_skaERmu4 | Multi-style vertical demo: script+slam, Hormozi pop, side stack, minimal | 39.5 s, 1080×1920 master (608×1080 analysed) |
| D1 | Descript | https://www.youtube.com/watch?v=2aloNd2iQbE | Fancy Captions: white line, speaking word in blue box | 184.7 s, 3840×2160 master (1280×720 analysed) |
| V1 | Vizard | https://www.youtube.com/watch?v=qeu9ek_HygM | Yellow italic bold lowercase chunks in clip preview + top title | 122.6 s, 2560×1440 master (1280×720 analysed) |
| K1 | Klap | https://assets.klap.app/web-assets/landing/klap-captions.mp4 (via https://klap.app/) | Green/white uppercase 2-line stack + per-segment emoji markers | 3.0 s loop, 1034×720 |

---

## M1 — Motion, `founders-typefast` export

- Source: https://motion.so/ homepage example asset (above).
- Probe (OBSERVED): 1920×1080, 24 fps, 77.0 s. The same two-speaker
  whiteboard footage ships uncaptioned as `founders-footage` (720×404,
  77.0 s) — that file is M1's input, not a caption sample.
- Frames viewed: contact @1 fps; full-res @9 s, 19 s, 20 s, 50 s.

### OBSERVED

| Aspect | Finding |
|---|---|
| Layout | Text floats **beside the active speaker**, left-aligned, mid-frame: left of the right-hand speaker ("a simple video…", @19–20 s), right of the left-hand speaker ("As software engineers…", @33 s). Not centred, not bottom-bar. |
| Typography | Light/medium grotesque sans, sentence case, **uniform size across tiers** (no huge tier). Keyword is a colour change only, same size/weight. |
| Colours | Resting white measured `#EEEBE2` (≈`#FFFFFF`). Keyword pink: word-on-light sampled `#E491AD`, pink plate fill `#E6789F` (dominant), pink on photo `#CC768C`. No outline/shadow visible; text relies on the light whiteboard/dark-clothing contrast. |
| Motion | **Accumulation**: @19 s two partial lines ("a simple vide(o) / like this was"), @20 s the third line "kind of hard" has joined — words/lines land one at a time and stay. No scale-pop or blur captured in stills; entrance ≤~1 s granularity, exact curve UNKNOWN. |
| Grouping | Statement builds to 7–8 words over ≤3 lines ("a simple video / like this was / kind of hard"; "As software / engineers, / we both use"). |
| Plate/box | Two plate forms: (a) filled pink rect with black uppercase text as a subject label ("CYBERTRUCK was a pretty cool", @9 s, speaker already off-screen on a whiteboard/diagram background); (b) small **outlined chip** under the accumulated lines naming the entity just spoken — "in DaVinci" (@20 s), "Cursor" (@33 s), white 1 px stroke, transparent fill, sentence case. |

### INFERRED

This is the "Minimal float" family named in the excluded X launch
(small phrase floating beside the speaker). The pink-plate label and the
outlined entity chip look like the same dynamic-overlay system with two
plate treatments, not standard captions.

### Buildable spec (1080×1920) + feasibility

- Left-anchored float: `x=110`, left-aligned, stack top `y≈620`, line pitch ≈1.18×size.
- Font: Inter Regular/Medium, 84 px, sentence case; resting `#FFFFFF`, keyword `#E6789F`.
- Grouping: accumulate per statement (break on punctuation/`max_gap≈0.8 s`), ≤3 lines, ≤18 chars/line, words append at their start times, statement clears at gap.
- Entity chip: outlined rounded rect (our `chip()`/shapes), stroke 3 px white, text 40 px, `y` = stack bottom + 36.
- Motion: per-word `\fad(120,0)` + 24 px horizontal settle; no scale (not observed).
- **Feasibility: BUILDABLE** — writer `Style` (alignment left) covers the
  float; overlay `text.rs` cards are centre-anchored (`MiddleCenter`,
  `x=W/2`), so the overlay route needs a left-anchor variant (one
  parameter). Pink filled plate = `border_style=3` event / `chip()` shape.

## M2 — Motion, homepage hero (General Video Agent film)

- Source: https://motion.so/ hero asset (above).
- Probe (OBSERVED): 1920×1080, 30 fps, 124.6 s. Screen-recorded/edited
  product film. Caption evidence is in two inset clips:
  (a) a **vertical talking-head clip** shown in the editor, @~27–31 s;
  (b) @~66–77 s the same founders footage as M1 with M1's accumulating
  treatment (duplicate content — recorded here only as corroboration,
  not counted as a distinct style).
- Frames viewed: contact @1 fps; full-res @27 s, 28 s, 29 s, 31 s.

### OBSERVED (vertical-clip segment)

| Aspect | Finding |
|---|---|
| Layout | Inside the 9:16 clip: captions centre-frame on the torso, lower-middle (~70–85 % of clip height), centred. |
| Typography | Bold grotesque sans, **uppercase**. Keyword tier is larger and wider-set. |
| Colours | Lead words white (`#E9F3F9`/`#F2EDE6` ≈`#FFFFFF`); slam tier warm cream sampled `#F3E4D0`. No outline (dark teal shirt/space background). |
| Motion | **Word-pair replacement on the beat**: "WE CAN'T" (@27 s) → "ARE MAYBE" (@28 s) → "NOT THAT" + cream "FAR" (@29 s) → "NOT THAT / FAR AWAY." (@31 s). The final phrase arrives as a two-tier stack: lead line smaller white, keyword line ~1.6× height, full clip width. Entrance duration/easing UNKNOWN at 1 fps stills. |
| Grouping | 2 words per card for 3 cards, then a 2+2-word stacked statement. |
| Plate/box | None. (Tiny bottom-left "01 A SPACE COLONY / 02 LIMITLESS INTELLIGENCE" lines inside the clip are scene/chapter labels, not captions.) |

### INFERRED

Maps to the X-launch "Kinetic stack" template (small lead-in over huge
keyword). Mosaic docs (INFERRED, fetched): Remotion node, `font1`
default Montserrat, `font2` (e.g. Besley), `pop|slide|fade|bounce|
typewriter|wave|cinematic|highlight`, black stroke default, optional
box/shadow — see dynamic-captions.md Example 3.

### Buildable spec (1080×1920) + feasibility

- Centre stack anchored `y≈1180` (lead) / `y≈1330` (keyword baseline area).
- Lead: Inter Bold 92 px uppercase `#FFFFFF`; keyword: Inter Black 158 px uppercase `#F3E4D0` (≈0.095×H), shrink-to-fit ≤1000 px.
- Grouping: 2-word cards until the statement's final 2 words, which stack as lead+keyword; keyword lands on its first word start, pop 82→100 %/140 ms (existing `cards()` entrance), lead `\fad(120,0)`.
- **Feasibility: NEEDS-PRIMITIVE `multiword_keyword_tier`** —
  `kinetic_stack()` in `crates/core/src/overlay/text.rs` renders the
  keyword as the single longest word; M2's slam tier is a 2-word phrase
  ("FAR AWAY."). The 1-word form is buildable today
  (`kinetic_stack(serif=false, accent=#F3E4D0, upper=true)`).

## S1 — Submagic, vertical Custom-Captions demo (creator)

- Source: https://www.youtube.com/watch?v=pe_skaERmu4 ("Custom AUTO
  captions are here!", Richard Galapate).
- Probe (OBSERVED): master 1080×1920; analysed 608×1080, 39.5 s.
  One video, four caption treatments in sequence — counted once.

### OBSERVED

| # | Treatment (timestamp) | Finding |
|---|---|---|
| a | Script + slam (@2 s) | Orange italic script "automatic" (sampled `#E09D4B`, glow) overlaid on huge white bold condensed-italic uppercase "SUBTITLES" (`#FBFBF7`), spanning ~90 % width at ~40 % height. **The word is behind the speaker's head** — hair occludes middle letters; text renders behind the matted subject. |
| b | Hormozi pop (@3–6 s, contact + @5 s "OR") | 1–3 word cards centred on chest (~55 % height): white bold sans, thick black outline, speaking word yellow, soft glow plate behind the card ("OR" @5 s, white `#FAF9F7` with halo). Yellow not pixel-sampled (contact-tile only). |
| c | Side kinetic stack (@9 s) | Right of the speaker's face, left-aligned 5-line bold white stack, **uniform size**: "and I / usually / just / scroll / away", then a small italic-serif tail "when I see it" (~40 % size). White sampled `#FAF9F6`. |
| d | Minimal (@32–39 s) | Small white sentence-case sans, centred at chest height (~62 %): "don't get it right", "in your captions". No outline/plate. |
| UI | Settings screens (@14–25 s) | The demo shows Submagic's editor: "Hormozi 1" preset, Montserrat picked from a font list, stroke weight + shadow controls, display-words 3 vs 6, Position Y 45 %, Position X 50 %, emphasized-text colours (green/yellow pickers) and a word-animation dropdown (bounce visible selected). Preset name, font name and control labels OBSERVED as screen text. |

### INFERRED

Treatments (b) and (d) are the same "custom captions" system at two
sizes; (a) and (c) are the creator's own overlays *made* with it
(before/after rhetoric of the video). Exact preset↔treatment mapping
UNKNOWN.

### Buildable spec (1080×1920) + feasibility

- (b) Hormozi: Inter Black 118 px uppercase, white `#FFFFFF`, keyword `#FFD43B`, outline `#000000` 12 px, centre `y≈1050`, 1–3 words/card, pop 82→100 %/140 ms + keyword swell 135 % (`wordpop`/`emphasis`).
- (c) Side stack: left-align `x=430`, bold sans 104 px white, 1 word/line accumulating to 5, serif-italic tail (Georgia Italic) 52 px at stack bottom +24.
- (d) Minimal: Inter Medium 54 px, white `#FFFFFF`, `y≈1190`.
- **Feasibility: MIXED** — (b) and (d) **BUILDABLE** today
  (`wordpop`/`emphasis`/`caption`); (c) **NEEDS-PRIMITIVE
  `accumulate_stack`** (uniform-size accumulating lines + serif tail
  tier; `kinetic_stack` tiers at 36 %/100 % instead); (a)
  **ASS-IMPOSSIBLE** — script-over-slam *behind* the subject needs a
  subject-matte composite pass ASS cannot express (same gap as
  dynamic-captions.md gap 1).

## D1 — Descript, official Animated Captions tutorial

- Source: https://www.youtube.com/watch?v=2aloNd2iQbE ("How to Make
  Animated Captions FAST I Descript", Descript channel).
- Probe (OBSERVED): master 3840×2160; analysed 1280×720, 184.7 s.
  Captioned segment is the burned-in host footage @0–36 s; the rest is
  the editor walkthrough (same caption style in the preview pane).

### OBSERVED

| Aspect | Finding |
|---|---|
| Layout | Lower-centre, over the torso: 1–2 lines centred, card bottom ~95 % of frame height in the 16:9 source. |
| Typography | Bold grotesque sans, sentence case, white. No size tier jump. |
| Colours | Resting text white sampled `#F4F8FA`. Speaking word: white text on a saturated blue rounded box, sampled `#0CABF6`/`#0FABF2` (≈`#0DAAF4`). No outline on resting words. |
| Motion | The blue box **steps word-by-word** through the line: "captions" boxed @3 s ("comes to creating / video, [captions] have"), "not" boxed @20 s ("but [not] with Descript."). Box switches at each word start; no scale pop observed in stills (entrance <1 frame-step at this sampling — UNKNOWN). |
| Grouping | Full phrase on screen at once: 4–6 words/line, ≤2 lines ("comes to creating video, captions have…"), i.e. a line card, not 1–3-word cards. |
| Plate/box | Per-word opaque rounded-corner box behind the active word only; box width = word width + padding. Resting words unboxed. |

### INFERRED

This is Descript's Fancy Captions word-highlight. A second official
Descript video (gPKgg4uJzlA, tried) shows the same system with a green
highlight word — same preset family, not counted separately.

### Buildable spec (1080×1920) + feasibility

- Font Inter Bold, 72 px, sentence case, white; card centred `y≈1450`, ≤2 lines, ≤38 chars.
- Active word: white bold on `#0DAAF4` rounded plate, radius ~14 px, padding 10×16 px; plate event switches at each word start, no fade.
- **Feasibility: NEEDS-PRIMITIVE `word_plate`** — `Style.border_style=3`
  plates a whole card/line and overlay `karaoke()` plates the whole
  card; neither puts an opaque box behind a single word inside a
  persistent line. Needs per-word shaped events (the `shapes` module
  behind the active word, tracked per word) or split events. Text,
  grouping and timing are buildable today (`emphasis` highlight).

## V1 — Vizard, official Auto-Generate-Clips tutorial

- Source: https://www.youtube.com/watch?v=qeu9ek_HygM (Vizard channel).
- Probe (OBSERVED): master 2560×1440; analysed 1280×720, 60 fps, 122.6 s.
  Captions appear inside the vertical clip preview in the editor
  (@~42–58 s playing; @44–47 s paused on one card while the transcript
  cursor moves — frames viewed @44 s, 45 s, 47 s).

### OBSERVED

| Aspect | Finding |
|---|---|
| Layout | Inside the 9:16 preview: captions lower-centre (~78–84 % of clip height), centred; a separate title line sits at the clip top (~18 %). |
| Typography | Captions: bold **italic** sans, lowercase, ~10 % of clip width cap-height. Title: bold uppercase sans, white with black outline ("NEVER LOSE MOMENTUM"). |
| Colours | Caption yellow sampled `#F1F830` (all words, whole card — no white resting words in the sampled cards), black outline. Title white. |
| Motion | Contact sequence @42–53 s shows successive different cards ("important jobs you…" → "have as a founder!" → "is to never lose" → "momentum" → "gas you never get to"): whole-card **replacement** per phrase. Preview is paused @44–47 s, so entrance animation UNKNOWN. |
| Grouping | 3–5 words per card, one line (preview width), e.g. "gas you never get to". |
| Plate/box | None; outline only. |

### INFERRED

Single-colour whole-card style (no per-word highlight tier observed);
the top title is a clip-title overlay from the same template, not a
caption. Whether uncapped words ever render white is UNKNOWN (all
sampled cards are yellow).

### Buildable spec (1080×1920) + feasibility

- Caption: bold italic sans (Inter Bold Italic), 100 px, lowercase-shaped, `#F2F838`, outline `#000000` 10 px, centre `y≈1500`, ≤5 words × 1 line per card, replacement at word starts with `\fad(100,0)`.
- Title tier (optional): `hook()`-style, Inter Black 64 px uppercase white, outline 8 px, `y≈345`.
- **Feasibility: BUILDABLE** — `caption()`/`wordpop()` with an italic
  heavy font + `hook()` for the title tier; no new primitive. (Italic
  is a font choice: `kinetic_stack(serif=true)` proves per-tier font
  override works for serif; an italic-sans heavy font is the same seam.)

## K1 — Klap, official landing-page caption loop

- Source: https://klap.app/ asset `klap-captions.mp4` (above).
- Probe (OBSERVED): 1034×720, 60 fps, 3.03 s loop of the Klap editor
  (Captions tab): transcript list left, vertical preview right,
  emoji-dense timeline below. Frames viewed @0.5 s, 1.5 s, 2.5 s and
  the full contact sheet.

### OBSERVED

| Aspect | Finding |
|---|---|
| Layout | Inside the vertical preview: 2-line stack centred at ~60–68 % of preview height (chest level). |
| Typography | Bold condensed sans, **uppercase**, tight line pitch (~1.0×). |
| Colours | Line 1 saturated green sampled `#4EE843`; line 2 white `#F3F2F0`; thick black outline on both ("BRAIN THAT WE ALL / HAVE IN OUR BRAIN" @1.5 s). |
| Motion | Loop is a screen recording scrubbing the editor; the preview card at @1.5 s is mid-segment. Per-word animation NOT directly observed — UNKNOWN. |
| Grouping | One segment = 7 words over 2 lines, split 4+3, first line fully accent-coloured. Left panel lists segments at 00:10–00:16 with the same phrase starts. |
| Plate/box/emoji | No box. **Emoji markers per segment**: small emoji glyphs sit beside each transcript segment in the left list and a continuous emoji track runs along the timeline (OBSERVED, too small to identify individual emoji). A pink blob over the speaker's chin in the preview is an emoji sticker placement (INFERRED). |

Corroboration (not a separate sample): Klap editor footage in
https://www.youtube.com/watch?v=xKi4W-G9FeM shows the same UI,
captions tab and emoji track at preview sizes too small to sample.

### INFERRED

Klap's style = whole-segment two-colour stack (accent line over white
line) + automatic emoji insertion per segment. Which words get line 1
vs line 2 is a layout break, not a keyword tier (all of line 1 is green).

### Buildable spec (1080×1920) + feasibility

- Font: Anton/Inter Black 112 px uppercase, line pitch 118 px; line 1 `#4EE843`, line 2 `#FFFFFF`, outline `#000000` 12 px; stack centred `y≈1250`.
- Grouping: ≤8 words/segment split after ~half the words; segment = subtitle span.
- Emoji: one emoji glyph appended at segment end (size ≈0.8× font).
- **Feasibility: NEEDS-PRIMITIVE `emoji_font`** — the text stack is
  buildable (two events, or `emphasis` with line-1 words as keywords),
  but the repo has no emoji glyph support (no emoji font in
  `assets/`/styles; `chip()` is text-only). Emoji needs a colour-emoji
  font event or shape-rendered glyphs.

---

## Deduplicated style catalog

| # | Style | Seen in | Essence | Feasibility |
|---|---|---|---|---|
| 1 | Floating accumulating transcript | M1, M2(b) | Left/right float beside speaker, words accumulate ≤3 lines, pink keyword, entity chip below | BUILDABLE (needs left-anchor variant in overlay) |
| 2 | Pink plate label | M1 (@9 s) | Filled accent rect + black uppercase subject word on diagram backgrounds | BUILDABLE (`border_style=3`/`chip()`) |
| 3 | Kinetic stack (2-word slam) | M2 | Small white lead over huge cream keyword phrase, centre-lower | NEEDS-PRIMITIVE `multiword_keyword_tier` (1-word form buildable) |
| 4 | Hormozi outlined pop | S1(b) | 1–3 word uppercase cards, thick outline, yellow keyword, glow | BUILDABLE (`wordpop`/`emphasis`) |
| 5 | Script-over-slam behind subject | S1(a) | Italic script tier over huge bold word, occluded by speaker | ASS-IMPOSSIBLE (needs matte composite) |
| 6 | Uniform side stack + serif tail | S1(c) | 5-line accumulating bold stack beside face, small italic-serif tail | NEEDS-PRIMITIVE `accumulate_stack` |
| 7 | Minimal small caption | S1(d) | Small white sentence-case line at chest height | BUILDABLE (`caption`) |
| 8 | Per-word blue box (Fancy Captions) | D1 | Persistent line, speaking word boxed `#0DAAF4` | NEEDS-PRIMITIVE `word_plate` |
| 9 | Yellow italic whole-card | V1 | 3–5-word lowercase italic cards, all words accent, outline only | BUILDABLE (`caption`/`wordpop`, italic heavy font) |
| 10 | Green/white two-line stack + emoji | K1 | Uppercase segment, accent line 1, white line 2, emoji per segment | Text BUILDABLE; emoji NEEDS-PRIMITIVE `emoji_font` |

Cross-vendor constants (OBSERVED in ≥3 samples): emphasis is never a
karaoke sweep in these demos except D1's stepping box; every vendor
groups by short phrase (1–8 words) and lands cards on word starts.
Motion/Mosaic's distinct contributions vs the fallback vendors are
styles 1–3: side-floating accumulation, entity chips, and the
black-text-on-pink plate. Behind-subject rendering was OBSERVED once
(S1a, a creator-made Submagic overlay) and nowhere in Motion's own
footage (text sits beside speakers, occluding only by frame edge).

## Shortfall & dead ends

- **Motion shortfall (documented, not padded):** outside the excluded
  X launch, only M1 + M2 are distinct caption-bearing Motion videos.
  https://www.linkedin.com/posts/mosaic-so_mosaic-motion-graphics-cinematic-captions-activity-7420150839228448769-AsWo
  (and two sibling Mosaic LinkedIn posts from search) returned
  login-gated HTML with no downloadable MP4. The X-launch templates
  (Box glow, Minimal float, Float & scale, Headline slam) were not
  found as standalone online videos; M1/M2 map to Minimal-float and
  Kinetic-stack families only (INFERRED).
- Not used as samples: Motion `founders-footage` (clean input, no
  captions); Descript https://www.youtube.com/watch?v=WACnX-qGZT8
  (official, but title-card animation — no captions);
  Descript https://www.youtube.com/watch?v=-BeVfChaZfg (Joey/VP Land:
  captions only in a tiny preview, superseded by D1);
  Submagic https://www.youtube.com/watch?v=d17fcO0olKY (official:
  captions only in a small UI preview, superseded by S1);
  Klap https://www.youtube.com/watch?v=AuI-Bg-sMYo (56 s ad, no
  legible caption output);
  Klap https://www.youtube.com/watch?v=jrWbEjaHJn0 (yt-dlp HTTP 403);
  CapCut https://www.youtube.com/watch?v=Q04FF5KZyt4 (935 s tutorial,
  not pursued once six samples were reached).
- Easing curves everywhere: UNKNOWN (1–2 fps stills bound entrances to
  ≲0.5 s but cannot resolve spring/pop curves).

## Sources

- M1 https://assets.frameapp.ai/motion-lander/gva-examples--stories--founders-typefast-718ea5f2a8b2.mp4 ;
  clean input https://assets.frameapp.ai/motion-lander/gva-examples--stories--founders-footage-6e2f7bcedfb1.mp4 ;
  M2 https://assets.frameapp.ai/motion-gva-v16-1-web-72a251474e.mp4 ;
  both via https://motion.so/
- S1 https://www.youtube.com/watch?v=pe_skaERmu4
- D1 https://www.youtube.com/watch?v=2aloNd2iQbE (Descript)
- V1 https://www.youtube.com/watch?v=qeu9ek_HygM (Vizard)
- K1 https://assets.klap.app/web-assets/landing/klap-captions.mp4 via https://klap.app/ ;
  corroboration https://www.youtube.com/watch?v=xKi4W-G9FeM
- Mosaic docs (INFERRED params): https://docs.mosaic.so/tiles/cinematic-captions
- Primitives referenced: `crates/core/src/styles.rs` (`Style`,
  `border_style=3` presets), `crates/core/src/overlay/text.rs`
  (`caption`, `hook`, `emphasis`, `wordpop`, `kinetic_stack`,
  `hero_swap`, `karaoke`, `chip`)