# Dynamic captions, reverse-engineered from three X examples

Date: 2026-12-21 · Sources are three launch/demo videos posted on X.
Status legend: **OBSERVED** = seen in frames/metadata actually retrieved · **INFERRED** = vendor docs/marketing or letterform identification · **UNKNOWN** = could not access or measure.

## TL;DR (plain version)

"Dynamic captions" are subtitles that act like a performer instead of a subtitle bar. Instead of a plain line that sits still, words arrive one at a time, the important word lands bigger and in a different colour, and the text sometimes sits *behind* the person so the person pops out of the text.

The three examples are **three different vendors**, which matters:

| Example | Vendor (corrected attribution) | What the video is |
|---|---|---|
| `@sab8a` | **VEED** (author is VEED's co-founder/CEO) | 6.6 s launch demo of VEED Dynamic Subtitles |
| `@azed_ai` | **InVideo** (repost/discussion of InVideo's launch ad) | 34.7 s vertical InVideo ad montage |
| `@motion_so` | **Motion** by Mosaic (`motion.so`) | 23.4 s cinematic-captions launch demo |

So of the three, only the second is InVideo. The shared pattern across all three vendors is the same, though: **(a)** one-to-three-word cards synced per word, **(b)** a two-tier look — small quiet words plus one huge/italic/accent-coloured keyword, **(c)** the keyword pops (scale + colour) on its spoken beat, and **(d)** in VEED's case, text rendered *behind* the subject (subject-matted), which InVideo and Motion also advertise ("Bold Text Behind", "go behind the subject") but which we only *observed* in VEED's.

How this differs from what open-captions already ships: our word-highlight and karaoke-sweep modes recolour the speaking word inside a normal centered card; none of the three examples does that as its defining move. VEED swaps in a whole new huge word (behind the subject) with a small accumulation line underneath; InVideo/Motion stack a small lead-in, a huge accent keyword, and a small tail as separate typographic tiers. That tiering — not the recolour — is the buildable gap (see Parameter spec).

**Headline recommendation:** build (1) a `dynamic_pop` preset (front-layer, huge word-pop card — buildable today from `Style` + overlay `wordpop`/`emphasis`) and (2) a `kinetic_stack` overlay mode (small line / huge accent keyword / small tail, optionally with an italic-serif keyword). Defer behind-subject rendering: it needs a subject-matte compositing pipeline ASS cannot express, and only VEED's example actually shows it.

## How the evidence was obtained (summary)

Full log in Verification log. In short: X oEmbed returned post text for all three; the syndication endpoint returned 403 for all three; the FxTwitter mirror API returned the original `video.twimg.com` MP4s, which were downloaded and frame-extracted with ffmpeg (contact sheets at 1–6 fps, individual frames, scene-cut detection, dominant-colour sampling from decoded pixels — so colour hexes below are *measured from compressed video*, not read from a source palette).

---

## Example 1 — VEED Dynamic Subtitles (`@sab8a`)

- Post: https://x.com/sab8a/status/2014333007868346692 — Sabba Keynejad, "We just launched dynamic subtitles! Viral AI Captions, in one click." 2026-01-22, ~306k views (OBSERVED via oEmbed + FxTwitter metadata).
- Author bio identifies him as VEED co-founder/CEO (OBSERVED). **This is a VEED launch, not InVideo** — the brief assumed InVideo; the video and byline say VEED.
- Video: 2880×2160 master, 6.53 s, 30 fps, 4:3 landscape; analysed from the 1440×1080 variant. Scene cuts at 2.07 s and 4.80 s → three shots.

### Observed traits

| Aspect | Finding | Basis |
|---|---|---|
| Layout | Hero word fills ~85–95 % of frame width, vertically in the upper-middle; subject stands *in front of* the hero text — middle letters are occluded by head/torso (clearest on "just one", whose middle is hidden behind the body). Small secondary phrase sits low (~70 % height). | OBSERVED (frames) |
| Typography | High-contrast serif (Didone-like, Playfair/Editorial class), lowercase, thin horizontals/thick verticals. Secondary line: same serif, much smaller, sentence case. | OBSERVED letterforms; exact font UNKNOWN |
| Colours | Hero: saturated red, dominant sampled pixel ≈ `#E00000` (avg of red pixels `#E10506`, top quantised bin 224,0,0). Secondary: white. No outline, box, or shadow on hero. | OBSERVED (pixel sampling) |
| Motion | Hero *replaces* word-by-word: "honestly" → "don't know" → "without it" → (cut) → "just one". At 6 fps sampling no intermediate scale/fade frames between swaps, i.e. entrance ≤ ~160 ms or hard cut; exact easing UNKNOWN. Secondary line *accumulates*: "generate" → "generate hyper realistic" → "…UGC style videos"; earlier "how we" → "how we worked". | OBSERVED sequence; easing UNKNOWN |
| Highlight mechanics | No in-line recolour, underline, or sweep. Emphasis = wholesale scale + colour of hero tier vs small white tier. | OBSERVED |
| Grouping | Hero: 1 word, then 2 words ("don't know", "without it", "just one"). Secondary builds to 5 words ("generate hyper realistic UGC style videos", over two lines in later frames). | OBSERVED |
| Timing | Swaps track speech; hero dwell ≈0.5–0.8 s in shot 1. | OBSERVED approximately |
| Background/plate | None. Text over footage; hero behind matted subject. | OBSERVED |
| Emoji/icons | None in captions. | OBSERVED |

On-screen sequence (OBSERVED): "honestly / don't know how we worked without it", then "generate hyper realistic UGC style videos", then "just one app".

### Inferred (VEED public material)

Creators Toolbox coverage of the VEED launch (Mar 2026) describes Dynamic Subtitles as AI auto-highlighting of impactful transcript words with preset animation styles named **Handwritten, Whisper, Fusion, Glide, Pulse**, plus manual emphasis toggling and font/size/colour customisation with burn-in export. Which named style the demo uses is UNKNOWN.

---

## Example 2 — InVideo Dynamic Captions (`@azed_ai`)

- Post: https://x.com/azed_ai/status/2032486275912212663 — Amira Zairi, "invideo's Dynamic Captions drop says the quiet part out loud… the text on screen does [decide whether people keep watching]. Everything you need to know below 👇🏻" 2026-03-13 (OBSERVED via oEmbed).
- Video: 1080×1920 master (720×1280 variant analysed), 34.7 s, 24 fps, 9:16. This is InVideo's own launch ad reposted in a discussion thread, not a user-made captioned clip. Scene cuts at ≈4.1, 5.8, 7.2, 9.4, 13.4, 14.5, 16.0, 17.5, 20.6, 23.1 s (OBSERVED, scene detection); tail is a held endcard ("Dynamic Captions on invideo now" sign, slow push-in).
- A follow-up thread ("Everything you need to know below") was **not** retrieved — see Verification log.

### Observed traits (the montage cycles one treatment per scene)

| Aspect | Finding | Basis |
|---|---|---|
| Layout | 9:16, captions centre-frame at torso/head height, stacked 2–3 lines; hero keyword spans up to ~95 % of width ("IMPOSSIBLE"). One deliberately plain scene ("that look like subtitles", plain white sentence-case sans, low-centre) is the "before". | OBSERVED |
| Typography | Scene-dependent (the point of the ad): ultra-bold condensed uppercase sans (Anton/Inter-Black class) for "MAKE THEM MOVE"; bold grotesque mixed-case + uppercase for "Make them IMPOSSIBLE to ignore!"; elegant serif (Instrument Serif class) for the font-cycling scene. On-screen pill labels name fonts being cycled: *Instrument Serif, Anton, Caprasimo, Epilogue* (OBSERVED as in-video text; whether each word is truly set in the labelled font is INFERRED). | OBSERVED + INFERRED |
| Colours | Resting white `#FFFFFF`; accent orange on "MOVE" (dominant sampled ≈ `#F09000`, avg `#F1900C`); accent yellow on "IMPOSSIBLE" (dominant bin 240,240,0 ≈ `#F0F000`, avg `#F9FA14`). No plates/boxes behind hero words; subtle drop shadow only. | OBSERVED (sampling) |
| Motion | Per-word/per-line entrances: in the sampled "IMPOSSIBLE" frame, "to ignore!" is mid-fade (semi-transparent) while "IMPOSSIBLE" has landed — staggered fade/slide per tier, landing on the beat. Font-cycling scene swaps typeface per word. Precise durations/easing not measurable from 1 fps tiles — UNKNOWN beyond "< ~0.3 s perceived pop". | Partially OBSERVED; easing UNKNOWN |
| Highlight mechanics | Emphasis by tier: keyword gets its own line, size, and accent colour; lead-in/tail stay small white. No karaoke sweep or underline observed in the ad. | OBSERVED |
| Grouping | 2–4 displayed words per tier stack, e.g. "MAKE / THEM / MOVE" (1 word/line), "Make them / IMPOSSIBLE / to ignore!" (2 / 1 / 2). | OBSERVED |
| Timing | Ad voiceover-paced: each scene ≈1–4 s, words landing in speech order (captions are the ad's script). | OBSERVED |
| Background/plate | Mostly none; a small dark pill with rainbow underline in the font-cycling scene is a *font-picker UI prop*, not a caption background. | OBSERVED |
| Emoji/icons | None in captions. | OBSERVED |

On-screen script (OBSERVED, abridged): "Stop using captions that look like subtitles — MAKE THEM MOVE / Make them lit / Make them IMPOSSIBLE to ignore! / Add Dynamic Text in [font names] / No Timelines / No COMPLICATED Editing / Just type a Prompt / Dynamic Captions only on InVideo / Because captions shouldn't just SAY THINGS — they SELL THE MOMENT".

### InVideo public material (INFERRED landscape, verified reachable)

InVideo's blog ("How to Add Viral Captions to Your Videos With Dynamic Captions", 2026-04-14) and caption-generator page describe Dynamic Captions as 10+ animated presets, word-synced, no manual timing; the editor page also names *scroll text, bold text behind, scribble,* and *gradient* styles. The ten blog presets:

| Preset | Blog's one-line description | Best for |
|---|---|---|
| Subtitle Highlight | Highlights spoken words as they land | general short-form, explainers |
| Subtitle Scribble Highlight | Hand-drawn highlight for emphasis | creator-led, casual social |
| Difference Text | Contrast separates active words from the line | educational, dense scripts |
| Gradient Center Text | Gradient text, centred | Reels/Shorts, bold edits |
| Multi Position Text | Captions move across the frame | fast-paced social, montage |
| Multi Position Text Plain | Multi-position, cleaner treatment | informative short-form |
| Scroll Text | Scrolling continuous motion | high-energy clips, teasers |
| Serif Sans Serif Text | Mixed contrasting type for emphasis/rhythm | editorial, educational |
| Bold Text Behind | Bold text behind the subject | talking-head, studio creator |
| Serif Italic Text Behind | Softer behind-subject treatment | aesthetic, storytelling |

Mapping blog preset names onto ad scenes is INFERRED (e.g. "MAKE THEM MOVE"/"IMPOSSIBLE" ≈ energy/gradient styles). No behind-subject shot is clearly visible in the ad's sampled frames — Bold/Serif-Italic Behind are documented but UNVERIFIED visually here.

---

## Example 3 — Motion cinematic captions (`@motion_so`)

- Post: https://x.com/motion_so/status/2133641126880202785 — Motion (@motion_so, by Mosaic): "introducing cinematic captions in Motion. -> captions that interact with the footage -> they move with the scene and land with a beat -> they go behind the subject, clean and premium -> unlimited variations, one click away" 2026-12-17 (OBSERVED via oEmbed).
- Video: 1920×1080 master (1280×720 analysed), 23.4 s, 30 fps, 16:9. Screen-recorded product demo: a prompt box ("Add cinematic subtitles to these clips") drives three podcast clips side-by-side, each labelled with the caption template being applied. No hard scene cuts (scene detection found none >0.35) — transitions are pans/zooms between UI panels (OBSERVED).

On-screen template labels (OBSERVED in frames): **Box glow**, **Kinetic stack**, **Minimal float**, **Float & scale**, **Headline slam** — each prefixed with the source show name (e.g. "Modern Wisdom · Kinetic stack", "The Diary Of A CEO · Box glow", "David Senra · Minimal float / Float & scale", "The Diary Of A CEO · Headline slam").

### Observed traits

| Aspect | Finding | Basis |
|---|---|---|
| Layout | Per clip: *Kinetic stack* = small two-line lead-in over huge bold keyword ("but to you it feels like / PLAY."), keyword ≈60 % of the vertical clip width, thin rule under it. *Headline slam* = right-of-subject three-tier stack: small "Our", huge italic serif "dystopia", small "is the result". *Minimal float / Float & scale* = one small white phrase floating right of speaker ("It's binary." / "There's no option." / "Success or death." — final word huge). *Box glow* = small white text low on speaker, active word boxed/glowing. | OBSERVED |
| Typography | Two-font pairing is the signature: clean grotesque sans (Montserrat class) for lead-ins; italic serif (Besley/Instrument-Serif class) for keyword/tail ("against us." italic serif under sans "humans / telling AI to turn"). Sentence case throughout. | OBSERVED letterforms; Mosaic docs confirm font1/font2 pairing (INFERRED) |
| Colours | Essentially monochrome white (`#FFFFFF`; sampled near-white ≈`#F3F1F4` avg on compressed frames); no accent colour in sampled templates. Box glow adds a light box behind the active word. | OBSERVED |
| Motion | Claim: "land with a beat", "move with the scene". Observed: keyword tiers pop/scale in (Kinetic stack "PLAY." arrives blurred-then-sharp across sampled frames — scale/blur settle); float phrases fade/slide in at the side; Headline slam tiers stagger. Durations/easing curves UNKNOWN (sampling too coarse). | Partially OBSERVED; easing UNKNOWN |
| Highlight mechanics | Emphasis by (a) scale/weight tier jump, (b) box/glow behind word (Box glow), (c) italic-serif switch — not colour-swap sweeps. | OBSERVED |
| Grouping | Short phrases: 2–6 words per statement as lead-in (≤3) + keyword (1) + tail (≤4). Box glow accumulates the full phrase on screen. | OBSERVED |
| Timing | Synced to podcast speech in each clip; float templates appear phrase-by-phrase. | OBSERVED |
| Background/plate | None except Box glow's active-word box. **"Behind the subject": claimed in the post, but in sampled frames text sits beside or in front of speakers** ("different." over torso; "PLAY." over lower frame). No matted behind-subject render observed in the sampled frames — treat as UNVERIFIED visually. | OBSERVED absence in samples |
| Emoji/icons | None in captions (product logo endcard only). | OBSERVED |

### Motion/Mosaic public material (INFERRED landscape, verified reachable)

Mosaic's docs ("Cinematic Captions" tile, node `dfa94b02-6a18-4922-9613-636bd202d69d`) document a Remotion-based caption node — the most concrete public spec of any of the three vendors:

- Fonts: `font1` primary (default **Montserrat**), `font2` secondary (docs example pairs **Besley**, a serif); Google Fonts names.
- Colour: AI picks colours from the video, or `color_override` forces one.
- Background: optional box (`text_bg_*`, default black @ 0.6 opacity, roundness 6/20).
- Animation: `pop | slide | fade | bounce | typewriter | wave | cinematic | highlight` (default `pop`).
- Edge: stroke on by default (black, width 2, range 0–8); optional shadow (blur 10, opacity 0.5).
- Layout: `caption_position: auto | top-left | top | … | bottom`, `single_line`, `uniform_word_size`.

### Agreement / disagreement with Examples 1–2

- **Agrees:** two-tier typography (quiet sans + loud keyword), per-word beat-synced pops, 1–3-word hero groupings, "behind subject" as a headline feature (InVideo preset names, Motion post copy), no emoji/icons.
- **Differs:** Motion's keyword tier is often *italic serif* (a font switch, not a colour), and its float templates place text beside the subject's head rather than centred-low. VEED is the only example with a saturated accent colour on every hero word and unambiguous behind-subject matting.
- **Effect on our spec:** Motion strengthens the case for a two-font card (sans + italic-serif keyword) and side-float placement, but does not change the headline front-layer pop preset. It lowers the priority of behind-subject work slightly: two of three vendors advertise it, only one demonstrably shows it.

---

## Cross-example synthesis: what "dynamic" means here vs static/karaoke

| | Static subtitle | Karaoke sweep (ours today) | Word highlight (ours) | Dynamic (these examples) |
|---|---|---|---|---|
| Word unit | whole line, uniform | line fills word-by-word (`\kf`) | speaking word recolours | 1–3 word cards; keyword is its own tier |
| Emphasis channel | none | fill colour progress | colour (+optional bold) | scale/pop + colour and/or font switch + position tier |
| Accumulation | line appears/vanishes | line persists while filling | card persists | small tier accumulates (VEED) or tiers stack (InVideo/Motion) |
| Spatial | fixed bottom bar | fixed card | fixed card | centred hero, side float, or behind subject |

The repeated ingredients to replicate: **(1) tiered type scale within a statement, (2) a pop/scale landing on the keyword's first frame, (3) staggered tier entrances, (4) optional behind-subject layering.** Colour-swap highlighting (ours) is present in spirit (InVideo's Subtitle Highlight / Difference Text presets) but is not the visual signature of any of the three videos.

---

## Parameter spec — buildable on open-captions primitives (1080×1920)

Existing primitives relied on (verified in `crates/core/src/styles.rs`, `crates/core/src/overlay/text.rs`, `python/open_captions/overlay.py`): `Style{font,size,color,active,outline,outline_width,bottom,max_chars,max_words,max_lines,upper,highlight: Word|Karaoke|None|ActiveFuture,active_bold,border_style,alignment,margins,future_color}`; grouping (`cards`/`spans`: break on punctuation, `max_chars`, `max_words`, `max_gap`, `hold`); overlay looks `caption` (default y=1400, size=116), `hook` (y=520, size=132, upper), `emphasis` (keyword swell, scale default 1.35×, 140 ms), `karaoke` (plate, y=1000, size=80, wrap=18), and Rust-side `wordpop` (per-word swell to 118 % over 140 ms, card pop 82→100 % over 120 ms, cards of 2 words/24 chars) — note `wordpop` exists in Rust (`overlay/text.rs`) but was **not found in the Python facade imports** (`python/open_captions/overlay.py`); exposing it is step 0 below. Overlay safe area: `SAFE=(60,380,1020,1500)`, ink `#FFFFFF`, accent default `#FFD43B` (overlay.py) / `#FF4343` red.

### Preset A (headline, buildable now): `dynamic_pop`

Front-layer huge-word pop — the common denominator of all three videos. Via `Style` + ASS writer (existing `tiktok_pop_style` is the base):

| Parameter | Value | Notes |
|---|---|---|
| frame | 1080×1920, PlayRes 1080×1920 | |
| font | `Inter Black` (fallback `Anton`) | matches InVideo condensed-bold scenes; bundle via `fontsdir` |
| size | 116 (≈0.060×H, same rule as existing `tiktok_pop`) | hero tier |
| color / active | `#FFFFFF` / accent `#FFD43B` default; InVideo-measured options `#F09000` (orange), `#F0F000` (yellow) | active = keyword tier |
| outline | `#000000`, width 10 (≈0.086×size) | existing tiktok_pop rule |
| case | upper=true for InVideo variant; false for VEED/Motion sentence-case variant | `Style.upper` exists |
| highlight | `Word`, `active_bold=true` | speaking word lands accent+bold |
| grouping | `max_words=3`, `max_chars=18`, `max_lines=1`, `max_gap=0.6`, `hold=0.15–0.35` | 1–3 displayed words/card |
| position | writer: `bottom=845` (0.44×H, existing tiktok_pop rule) → card centre ≈ y 1000–1100; overlay route: `caption(..., y=1400)` default, `hook(..., y=520)` for top hero | keep inside SAFE y-range 380–1500 |
| motion | card pop `\t(0,120)` scale 82→100 % (existing `cards()` pop); keyword swell 100→118 %/140 ms in accent (existing `wordpop`) or →135 % (`emphasis(scale=1.35)`) | easing is libass linear `\t` unless accel added (gap 3) |

### Overlay mode B: `kinetic_stack` (new, small — the InVideo/Motion signature)

Three tiers per statement, each its own ASS event with `\pos`, composed by one new function in `overlay/text.rs` on top of existing `cards()`/`heavy()`:

- tier 1 (lead-in): sans (`Inter SemiBold`/`Montserrat`), size 56–64, white, ≤3 words;
- tier 2 (keyword): `Inter Black`/`Anton`, size 150–190 (shrink-to-fit to ≤ ~95 % width, like `cards()` does at 920 px), accent colour, 1 word (allow 2 at reduced size), uppercase optional;
- tier 3 (tail): size 56–64 white; **italic serif variant** (`Instrument Serif`/`Besley` italic) for phrase tails — the Motion "against us." / "is the result" look and InVideo's Serif Sans Serif preset;
- vertical pitch: stack centred near y≈960 (portrait centre), tier pitch ≈ keyword size × 0.72;
- stagger: tier 2 lands on keyword's word-start with 120 ms pop + 140 ms swell; tiers 1/3 fade `\fad(120,0)` on their first/last word starts;
- grouping: statement breaks on punctuation or `max_gap≈0.8 s`; caps lead-in ≤3, keyword ≤2, tail ≤4 words (mirrors Observed).

### Preset C (clarity-first, buildable now): karaoke/difference variant

For InVideo's Subtitle Highlight / Difference Text and educational use: `Style{highlight=Karaoke, active=#FFD43B, color=#FFFFFF, size=80, max_words=7}` via the writer's `\kf` sweep, or overlay `karaoke(...)` (plate `#0E1014` @ alpha 0x28, wrap=18) when a backing plate is wanted. No new code; document as the `dynamic_calm` preset.

### Gaps needing new builder/overlay primitives (priority order)

1. **Behind-subject layer** (VEED observed; InVideo/Motion advertised): ASS is single-pass foreground text; this needs a two-pass/matte composite (render text+background, composite matted subject over). Do not approximate in one pass. New burn pipeline mode, not a style flag. *Ship A+B first.*
2. **Two-font cards**: `cards()` sets one `fonts.heavy` per card. Mixed-font tiers (mode B) need per-tier font overrides — builder already supports `\fn` per event (`Tag::Font`), so this is overlay composition, not builder work.
3. **Easing control**: `Tag::Transform` renders `\t(start,end,tags)` with no accel parameter. Add optional accel so pops can ease instead of linear; tune against gallery renders. (Exact vendor easing curves are UNKNOWN.)
4. **Gradient text** (InVideo Gradient Center): ASS `\1c` is solid only. Needs per-glyph colour ramp or clip/drawing primitive. Defer.
5. **Scribble highlight** (InVideo): hand-drawn stroke underline needs a drawing/shape event (overlay `shapes` module is a plausible home) or approximate with a coloured plate (`emphasis` already recolours+borders). Defer.
6. **Auto keyword/colour selection**: VEED ("AI highlights impactful words"), Motion (`color_override=null` → AI colours from scene), InVideo (prompt-driven) all automate emphasis choice. open-captions takes timed words + caller-supplied `keywords`; an automatic keyword scorer (content-word heuristics) and scene-average colour picker are new optional Python-layer features — do not bake into the Rust core.
7. **Expose `wordpop` in Python**: Rust implementation exists (`crates/core/src/overlay/text.rs::wordpop`); add UniFFI export + facade wrapper mirroring `emphasis()` so Preset A is reachable from Python.
8. **Scroll/typewriter/wave entrances** (Motion `animation_style`, InVideo Scroll Text): builder has `Move`/`Fade` tags; per-word stagger beyond swell timing and per-character typewriter events are new overlay modes if demanded. Not needed for A/B/C.

Motion's docs validate two cheap parameters to carry in the preset record: stroke default black width 2 (we default outline on — keep), and caption position `auto` (anchor choice) — our `alignment` + overlay `\pos` cover this.

---

## Verification log

### Per-URL X access (all three posts)

| Step | sab8a (VEED) | azed_ai (InVideo) | motion_so (Motion) |
|---|---|---|---|
| oEmbed `publish.x.com/oembed?url=…` | 200 — text, author, date | 200 — text, author, date | 200 — text, author, date |
| Syndication `cdn.syndication.twimg.com/tweet-result?id=…&token=…` | 403 Forbidden | 403 Forbidden | 403 Forbidden |
| Direct `x.com/…/status/…` fetch | 200 HTML app shell only (JS-rendered; no usable payload) | not needed after mirror success | not needed after mirror success |
| FxTwitter mirror `api.fxtwitter.com/<user>/status/<id>` | **200 — full media metadata**: direct `video.twimg.com` MP4 variants, thumbnail, duration/resolution | **200 — same** | **200 — same** |
| VxTwitter mirror `api.vxtwitter.com/…` | 403 Cloudflare challenge page | not tried (FxTwitter worked) | not tried (FxTwitter worked) |
| Web search | 1 query rate-limited (HTTP 429) once; later searches OK: LinkedIn mirror of VEED launch + Creators Toolbox article | author-profile mirrors, not the post thread | Mosaic docs (cinematic captions node) found |
| Download + ffprobe | 1440×1080 variant, 6.57 s, 30 fps, 854 KB | 720×1280 variant, 34.73 s, 24 fps, 4.1 MB | 1280×720 variant, 23.4 s, 30 fps, 1.9 MB |
| Frame evidence | contact sheets @3 fps and @6 fps + frame @0.4 s; cuts 2.07 s, 4.80 s; red sampling | contact @1 fps + frames @3 s, @8.5 s; cuts ≈4.1–23.1 s (10 cuts); orange sampling @5.0–5.5 s, yellow @8–9 s | contact @2 fps + frames @2/6/9/12/15/18/23 s; template labels read; no hard cuts detected |

### Other sources tried

- InVideo blog + caption-generator pages: fetched OK (200) — preset table and claims above are from these.
- VEED caption-generator page: fetched OK; generic auto-caption claims only — Dynamic Subtitles preset names (Handwritten/Whisper/Fusion/Glide/Pulse) come from Creators Toolbox coverage, not VEED page text retrieved.
- motion.so homepage: fetched OK (general video-agent pitch; no caption parameters). Param detail is from `docs.mosaic.so/tiles/cinematic-captions`.

### Colour-sampling method (reproducibility)

ffmpeg decode → scale to 720-wide rgb24 raw frames → average pixels matching the accent predicate (e.g. red: R>180,G<90,B<90) → also report dominant 16-step-quantised bin. VEED red dominant bin (224,0,0); InVideo orange dominant bin (240,144,0); yellow dominant bin (240,240,0). Compression shifts values slightly; treat as ±~8/255.

### Manual checks still needed

1. Watch VEED video at slow-down around 0.0–0.5 s, 2.0 s, 4.7 s for hero entrance (scale overshoot? blur? hard cut?) — decides gap-3 accel values.
2. Watch InVideo ad @4–6 s ("MAKE THEM MOVE") and @7–9.5 s ("IMPOSSIBLE") at full res for per-tier stagger timing and shadow.
3. Retrieve `@azed_ai` thread replies ("Everything you need to know below" follow-ups with retention stats) — FxTwitter single-post API did not return the thread; needs logged-in X session or thread mirror.
4. In Motion video scrub @8–14 s to check whether any template truly renders behind the subject (none in sampled frames) and read every template label (we have 5; there may be more in unsampled frames).
5. Transcribe audio (we did not run ASR) to verify word-level sync and exact dwell per hero word.

## Unverified / unknown items (explicit)

- **Easing curves and exact motion durations** for all three vendors: sampling was 1–6 fps tiles; entrances bounded (≤~160–300 ms) but spring parameters, overshoot, stagger offsets NOT measured.
- **Exact font identities** (VEED hero serif; InVideo/Motion sans/serif classes) — letterform inference only, except font *names printed in the InVideo ad* (Instrument Serif, Anton, Caprasimo, Epilogue), observed as on-screen text, not verified as rendered typefaces.
- **InVideo preset ↔ ad-scene mapping** and whether Bold/Serif-Italic Behind actually appear in the ad (documented in blog; not seen in samples).
- **Motion behind-subject rendering**: claimed, not observed in samples.
- **Audio**: no ASR transcript run; speech-sync inferred from visuals.
- **@azed_ai thread follow-ups** (stats claims) not retrieved.
- **VEED hero ↔ preset-name mapping** (which of Handwritten/Whisper/Fusion/Glide/Pulse the demo shows) unknown.

## Sources

- https://x.com/sab8a/status/2014333007868346692 (VEED launch; video https://video.twimg.com/amplify_video/2014329160798240768/vid/avc1/1440x1080/YbEc6UNy4dZYu_LV.mp4?tag=21 ; metadata https://api.fxtwitter.com/sab8a/status/2014333007868346692 ; text https://publish.x.com/oembed?url=https://x.com/sab8a/status/2014333007868346692)
- https://x.com/azed_ai/status/2032486275912212663 (InVideo ad repost; video https://video.twimg.com/amplify_video/2032486113139679232/vid/avc1/720x1280/aNyIk8fS7OVr6_CQ.mp4?tag=14 ; metadata https://api.fxtwitter.com/azed_ai/status/2032486275912212663)
- https://x.com/motion_so/status/2133641126880202785 (Motion launch; video https://video.twimg.com/amplify_video/2133641088204513280/vid/avc1/1280x720/XEAnqVty8a7X6p2R.mp4?tag=29 ; metadata https://api.fxtwitter.com/motion_so/status/2133641126880202785)
- https://invideo.io/blog/how-to-add-captions-to-videos/ (InVideo, 2026-04-14 — 10 presets)
- https://invideo.io/make/video-caption-generator/ (InVideo caption generator)
- https://creatorstoolbox.beehiiv.com/p/veed-releases-dynamic-subtitles (VEED launch coverage; preset names + auto-highlight)
- https://www.veed.io/tools/video-caption-generator (VEED generic caption page)
- https://docs.mosaic.so/tiles/cinematic-captions (Motion/Mosaic — caption node params)
- https://motion.so/ (Motion product home)
- open-captions primitives referenced: `crates/core/src/styles.rs`, `crates/core/src/grouping.rs`, `crates/core/src/overlay/text.rs`, `crates/core/src/builder.rs`, `python/open_captions/overlay.py`, `README.md`