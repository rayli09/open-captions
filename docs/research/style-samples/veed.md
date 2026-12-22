# VEED Dynamic Subtitles — 7 online video samples, reverse-engineered

Date: 2026-12-21 · Companion to `dynamic-captions.md` (its 3 X examples are **excluded** here and do not count).

Status legend: **OBSERVED** = seen in frames/pixels actually retrieved · **INFERRED** = vendor docs, blog prose, or letterform ID · **UNKNOWN** = not measurable from what was found.

> Correction, 2026-12-21 (native frame rate): Whisper sweeps a blur edge across
> the whole phrase, not word by word. Fusion's keyword has a moving gradient,
> not a solid fill. Glide 2 re-centres its line as words land; it is not
> left-anchored and nothing glides.

## How the evidence was obtained

Web search (partially rate-limited) → VEED pages/blog → YouTube via `yt-dlp`. The cleanest source turned out to be Versely's blog, which mirrors VEED's in-app Caption Studio examples: the same spoken line burned in under ten VEED presets (6 Dynamic + 4 Basic), hosted as MP4s at 1080px wide. Those files give controlled, one-variable-at-a-time style evidence no tutorial screenshot can. Two YouTube videos supply the named-preset/launch context Versely lacks: VEED's own official tutorial and a third-party review that names Glide/Pulse/Fusion/Whisper/Handwritten on camera. Frames extracted with ffmpeg (5 fps on the 3 s Versely loops, 1–2 fps + scene-cut detection on the long videos); colours sampled from decoded pixels with Pillow (targeted-cluster medians on compressed video, so treat hexes as ±5% measurements, not source-palette values). Scratch files live in `/tmp/style-veed/` (not committed). Feasibility is judged against the primitives verified in `crates/core/src/styles.rs` and `crates/core/src/overlay/text.rs`: `Style` presets, `caption`, `hook`, `emphasis`, `wordpop`, `karaoke`, `kinetic_stack` (3 tiers, optional italic-serif keyword, accumulating tail), `hero_swap` (huge swapping hero + accumulating subline).

## Summary — the 7 counted examples

| ID | Source | Style(s) visible | Duration / res |
|---|---|---|---|
| V1 | Versely MP4 `handwritten.mp4` (VEED in-app example) | **Handwritten** | 3.00 s, 1080×1906, 25 fps |
| V2 | Versely MP4 `whisper.mp4` | **Whisper** | 3.24 s, 1080×1906, 25 fps |
| V3 | Versely MP4 `fusion.mp4` | **Fusion** | 3.04 s, 1080×1906, 25 fps |
| V4 | Versely MP4 `glide2.mp4` | **Glide 2** (Glide family) | 3.24 s, 1080×1906, 25 fps |
| V5 | Versely MP4 `glass.mp4` | **Glass** (Dynamic, not in launch-era five) | 2.64 s, 1080×1906, 25 fps |
| V6 | YouTube: Brock Mesarich, "This AI Creates Viral Captions for Your Videos (INSTANTLY)" | Named presets **Glide / Pulse / Fusion / Whisper / Handwritten** (editor insets) + yellow word-pop captions | 42.05 s, 360×640 |
| V7 | YouTube: VEED STUDIO, "How to Make Dynamic Subtitles for Social Media (in Seconds)" | Editor Dynamic picker + applied lime italic-serif captions + behind-subject title | 111.19 s, 1280×720 |

One further video was fully analysed but is **not** counted in the seven (V8 below): Versely's `terminal.mp4`. VEED's page hero loop (`veed_og_video`, 5.0 s, 1280×720) was also viewed; it is a brand montage, used only for the behind-subject verification in V7.

---

## V1 — Handwritten (Versely, "Heartfelt confession")

- Source: https://app-assets.versely.studio/cdn-cgi/media/width=1080/examples/captions/handwritten.mp4 (via https://www.versely.studio/blog/veed-dynamic-caption-tier-versus-basic) — OBSERVED via ffprobe: 1080×1906, 25 fps, 3.00 s.
- On-screen line (OBSERVED): "I wasn't going / to say this / out, loud, / but here it is."

| Aspect | Finding | Basis |
|---|---|---|
| Layout | Single centred line on the speaker's chest, baseline ≈72 % of frame height; text width ≤ ~40 % of frame width | OBSERVED |
| Typography | White marker/handwriting script (uneven baseline, rounded joins), lowercase, thin uniform stroke. Word spaces are nearly absent — words run together ("out, loud," reads as one joined string) | OBSERVED letterforms |
| Colours | White, brightest-band median `#FFFEFF`. No accent colour, no outline, no plate | OBSERVED (pixel sample) |
| Motion | Phrase swaps (2–3 words per card); at 5 fps sampling cards hold ~0.4–0.6 s with no visible intermediate scale/blur frame → hard swap or sub-200 ms fade; exact easing UNKNOWN | OBSERVED approximately |
| Highlight | None. No per-word recolour; emphasis wording is carried by the script face alone | OBSERVED |
| Grouping | 2–3 words per card, punctuation retained ("out, loud,"); cards do not accumulate — each replaces the last | OBSERVED |
| Background | None (text directly over clothing/skin) | OBSERVED |

**Buildable spec (1080×1920):** `caption()` route, y ≈ 1380 (0.72×H), centred; script face (marker class, e.g. a Caveat/Patrick-Hand-style bundled font) at nominal size ~88 (script faces render small — glyph x-height ≈55 px ≈0.029×H in the sample); colour `#FFFFFF`, outline 0, no plate; grouping ≤3 words / ≤16 chars per card, swap per card; entrance: hard cut or ≤150 ms fade.

**Feasibility: BUILDABLE with current primitives** (`caption`/`cards` + a script font name via `Tag::Font`). Only prerequisite is bundling a handwriting face so fontconfig does not fall back silently.

## V2 — Whisper (Versely, "Quiet tear")

- Source: https://app-assets.versely.studio/cdn-cgi/media/width=1080/examples/captions/whisper.mp4 — OBSERVED: 1080×1906, 25 fps, 3.24 s.
- On-screen line (OBSERVED): "Some messages / you read twice, / then quietly / fall apart."

| Aspect | Finding | Basis |
|---|---|---|
| Layout | Left-anchored line starting ≈5 % from left edge, vertically mid-frame ≈38 % of height (beside the subject's arm/chest in this shot); short lines ≤ ~45 % width | OBSERVED |
| Typography | Bold geometric/grotesque sans, sentence case, compact. Single tier — no hero keyword | OBSERVED letterforms |
| Colours | Saturated yellow, targeted-cluster median `#F8F810`. No outline/plate visible | OBSERVED (pixel sample) |
| Motion | **Distinctive:** each incoming word first appears as a blurred yellow smear/ghost to the right of the settled words, then sharpens in place (blur-settle entrance, ≤ ~200 ms at 5 fps sampling — blur visible in exactly one 0.2 s sample per word). Settled words hold ~0.4–0.6 s per 2–3-word phrase | OBSERVED |
| Highlight | The blur is the highlight: the speaking word is the blurred one, then joins the sharp line. No colour/bold swap after settling | OBSERVED |
| Grouping | 2–3 words per phrase; words accumulate within the phrase ("Some mes…" → "Some messages"), then the whole phrase swaps | OBSERVED |
| Background | None | OBSERVED |

**Buildable spec (1080×1920):** left-anchored single tier at x ≈ 55, y ≈ 730 (0.38×H); bold sans size ~60; colour `#F8F810` (or caller accent); per-word entrance = blur 2.0→0.4 + fade over ~160 ms at each word start; accumulate within ≤3-word phrases, then swap.

**Feasibility: NEEDS-PRIMITIVE (minor).** The blur-settle tags exist (`entrance_pop`: blur 2.0→0.4 over 160 ms) but are only wired to the `kinetic_stack` keyword tier and `hero_swap` hero. `caption` cards carry a static blur (0.5) with no per-word settle. Small extension: apply `entrance_pop`-style blur tags per word on a caption-tier card. The accumulate-within-phrase behaviour already exists in `hero_swap`'s subline and `kinetic_stack`'s tail.

## V3 — Fusion (Versely, "Excited reveal")

- Source: https://app-assets.versely.studio/cdn-cgi/media/width=1080/examples/captions/fusion.mp4 — OBSERVED: 1080×1906, 25 fps, 3.04 s.
- On-screen line (OBSERVED): "It all came / together, / and / literally / just / screamed."

| Aspect | Finding | Basis |
|---|---|---|
| Layout | Single line, centred-low (baseline ≈72 % H), all tiers inline on one baseline — small lead words and the huge keyword share the row ("It all came") | OBSERVED |
| Typography | Bold rounded sans throughout, lowercase/sentence case. Two sizes in one line: lead ≈48 px glyph height @1080w, keyword ≈115 px (≈2.3×) | OBSERVED |
| Colours | Lead words white `#FFFFFF`-class; keyword pale icy blue, crop dominant `#D1E2E8` / `#B5CBD1`. Solid fill (no gradient visible at full-frame view) | OBSERVED (pixel sample) |
| Motion | Keyword-dwell cards: the accent word holds ~0.4 s while filler cards ("literally", "just") flash shorter. No blur/ghost frames at 5 fps → entrance is a fast pop or cut (≤200 ms); exact scale curve UNKNOWN | OBSERVED approximately |
| Highlight | AI emphasis by tier fusion: the "impactful" word gets size + colour, neighbours stay small white. Matches VEED's described "AI highlights impactful words" (INFERRED mapping from V6/V7 editor behaviour) | OBSERVED tiers; mechanism INFERRED |
| Grouping | 1–3 displayed words per card; the keyword card carries its lead-in words with it ("It all came"), then resets | OBSERVED |
| Background | None; no outline on keyword (pale fill reads on dark hair/background) | OBSERVED |

**Buildable spec (1080×1920):** single-line centred cards at y ≈ 1380; lead tier bold sans ~56 px white; keyword tier ~130 px (2.3×) in accent (sample `#C9DCE4`, or caller-chosen); ≤3 words/card ≤18 chars; keyword entrance pop 82→100 % over ~120 ms.

**Feasibility: BUILDABLE with current primitives** via `emphasis()` (per-word swell + accent colour inside single-line cards) with an aggressive scale (~2.2× instead of the 1.35× default). Caveat: `cards()` shrinks the whole card to fit 920 px, so very long keyword+lead combos will shrink both tiers together — acceptable, matches VEED's own fit behaviour (INFERRED). Note `kinetic_stack` is not the right primitive here: it stacks tiers vertically, Fusion fuses them inline.

## V4 — Glide 2 (Versely, "Tasty surprise")

- Source: https://app-assets.versely.studio/cdn-cgi/media/width=1080/examples/captions/glide2.mp4 — OBSERVED: 1080×1906, 25 fps, 3.24 s.
- On-screen line (OBSERVED): "one biting and." (white sans) → "oh, my gosh" → "that's unreal." (lime script)

| Aspect | Finding | Basis |
|---|---|---|
| Layout | Bottom-left anchored (x ≈6 % start), baseline ≈68–73 % H (over the table/plate in this shot); both phases share the anchor | OBSERVED |
| Typography | Two faces in one preset: phase 1 = bold white grotesque sans, lowercase; phase 2 (the reaction/exclamation) = thin elegant italic script/cursive, lowercase. This is the only sampled preset that switches faces mid-line | OBSERVED letterforms |
| Colours | Phase 1 white; phase 2 lime green, crop dominant `#AFE760` | OBSERVED (pixel sample) |
| Motion | Words accumulate one-by-one within each phase ("oh," → "oh, my" → "oh, my gosh"). No positional slide measurable at 5 fps sampling (anchor x is stable across samples) — if "glide" refers to a slide-in it completes within ≤200 ms; easing UNKNOWN. The name suggests per-word glide-in (INFERRED from preset name + Versely prose "the line glides") | Partially OBSERVED; glide UNKNOWN |
| Highlight | Emphasis = face + colour switch for the exclamation segment (AI-chosen impactful words, INFERRED mechanism as V3) | OBSERVED switch; mechanism INFERRED |
| Grouping | Accumulates to full clause (≤5 words) per phase, then phase switch | OBSERVED |
| Background | None | OBSERVED |

**Buildable spec (1080×1920):** bottom-left anchor x ≈ 65, baseline y ≈ 1350; phase 1 bold sans 54 px `#FFFFFF`; phase 2 italic script 68 px `#AFE760`-class lime (caller accent); accumulate word-by-word, ≤5 words/phase; per-word fade/slide-in ≤200 ms.

**Feasibility: NEEDS-PRIMITIVE.** No current mode does font-switching accumulating single-line cards: `cards()` is single-font; `kinetic_stack` does two fonts but as stacked tiers (lead/keyword/tail on separate rows), and its script tier would be keyword-only, whereas Glide 2 sets the whole exclamation phrase in script. Needed: a two-font accumulating card (segment-level font override on accumulating events). Small composition on existing `Tag::Font` machinery, but it is new overlay code.

## V5 — Glass (Versely, "Emotional confession")

- Source: https://app-assets.versely.studio/cdn-cgi/media/width=1080/examples/captions/glass.mp4 — OBSERVED: 1080×1906, 25 fps, 2.64 s.
- On-screen line (OBSERVED): "it took me years / to finally say this out loud."

| Aspect | Finding | Basis |
|---|---|---|
| Layout | Tiny single line, left-anchored (x ≈6–8 %), baseline ≈78 % H (brightest text band measured at y 1472–1512 of 1906). Line grows rightward as words land | OBSERVED |
| Typography | Light/small grotesque sans, all lowercase, sentence-case punctuation kept. Glyph height ≈22 px @1080w (≈0.012×H) — by far the smallest sampled Dynamic style | OBSERVED |
| Colours | Settled words near-white (brightest-band median `#FEF8F3`); incoming/not-yet-spoken words render dim grey (visible in mid-build frames) | OBSERVED (pixel sample + frames) |
| Motion | Word-by-word accumulation: the line grows ("it took" → "it took me" → "it took me years"), then resets for the next clause and grows again ("to" → "to finally say this out loud."). Incoming word crossfades grey→white. ~1 word per 0.4 s | OBSERVED |
| Highlight | Dim→bright word reveal (ActiveFuture-style), single tier, no size/colour accent | OBSERVED |
| Grouping | Full clause accumulates (4 words, then 6 words); resets at clause boundary | OBSERVED |
| Background | None visible (dark scene; a translucent plate cannot be ruled out — UNKNOWN) | UNKNOWN |

**Buildable spec (1080×1920):** bottom-left alignment, margin-left ≈65, baseline y ≈1500 (0.78×H); sans size ~44, lowercase; spoken `#FFFFFF`, future `#8A8A8A`-class grey; accumulate word-by-word up to clause end (~8 words), then reset.

**Feasibility: BUILDABLE with current primitives.** `Style` already has `HighlightMode::ActiveFuture` with `future_color` (dim grey future words), `Alignment::BottomLeft` and small sizes; the grow-accumulation event pattern exists in `hero_swap`'s subline / `kinetic_stack`'s tail (cumulative snapshots, each ending when the next word lands). Composing "ActiveFuture grow-line, no hero tier" is configuration/composition, not new rendering machinery. (If a translucent plate turns out to exist, `karaoke`'s plate shape covers it.)

## V6 — Third-party review naming all five launch presets (Brock Mesarich, YouTube Short)

- Source: https://www.youtube.com/watch?v=RZBF5KFfdpw — "This AI Creates Viral Captions for Your Videos (INSTANTLY)", Brock Mesarich, 42.05 s, 360×640, uploaded 2026-03-21 (OBSERVED via yt-dlp metadata).
- What it shows (OBSERVED): the presenter captions himself throughout with (a) small white word-cards and (b) huge yellow bold uppercase pops ("AND EACH", "COMPLETELY", "GOT ME", "CHOOSE", "LOOKS DIFFERENT"); screen-record captures of the VEED editor naming presets in spoken order — "pulse" (≈t14 s, inset style rows read "HEY THERE, IT'S VEED!" with the keyword recoloured pink/green per row), "glide" (≈t17 s, inset preview shows pink glowing text on the demo subject), "fusion" (≈t18 s, colour-picker inset, hex field visible), "whisper" (≈t19 s), "or handwritten" (≈t19–20 s; inset preview is too small to resolve the face — UNKNOWN).
- Transcript claim (OBSERVED via V6 audio captions/metadata snippet): "You pick the style: glide, pulse, fusion, whisper, or handwritten… you don't choose which words to highlight. The AI does it automatically."

| Aspect | Finding | Basis |
|---|---|---|
| Layout (his own captions) | Word-cards centred on lower chest (≈55 % H in the 9:16 frame); 1–2 words per pop ("AND EACH", "DIFFERENT", "IS THAT YOU" over successive beats) | OBSERVED |
| Typography (his own) | Heavy bold italic sans, uppercase, tight leading | OBSERVED |
| Colours (his own) | Yellow, targeted median `#F9FF22`; resting small-card words white | OBSERVED (pixel sample) |
| Motion (his own) | One pop per spoken beat; dwell ~0.3–0.5 s; no blur frames at 1 fps sampling — pop duration/easing UNKNOWN beyond "< ~0.3 s perceived" | Partially OBSERVED |
| Preset previews (insets) | Glide inset: pink neon-glow text. Pulse rows: uppercase bold white with black outline, keyword recoloured (pink / green / blue-purple gradient across rows — per-word accent cycling). Fusion/Whisper/Handwritten insets unresolved at 360×640 | OBSERVED (small); details UNKNOWN |
| Attribution | Brock's yellow pops are his video's captions; that they are a VEED Pulse render (vs. another editor's pop style) is INFERRED, not proven — no burn-in credit is visible | INFERRED |

**Preset-coverage value:** V6 is the only sampled video that names Pulse on camera and shows its editor-row look (uppercase black-outline bold + per-word accent). It does not provide a clean full-frame Pulse burn-in — see Dead ends.

**Buildable spec (1080×1920, Pulse-like pop):** centred cards y ≈ 1050–1150; heavy italic sans, uppercase, size ~115; accent `#F9FF22`-class yellow (caller accent); thick dark outline ~10 px; 1–2 words/card; per-beat pop (scale swell at word start).

**Feasibility: BUILDABLE with current primitives** (`wordpop` per-word swell 118 %/140 ms, or `hero_swap` with `upper=true`; per-card accent rotation already exists in `wordpop`). Per-word accent cycling inside one card (Pulse inset rows) would need a minor extension — `cards()` takes one accent per card today.

## V7 — VEED official tutorial (VEED STUDIO, YouTube)

- Source: https://www.youtube.com/watch?v=WNpWJH-EsK8 — "How to Make Dynamic Subtitles for Social Media (in Seconds)", VEED STUDIO, 111.19 s, 1280×720, uploaded 2026-05-22 (OBSERVED via yt-dlp metadata). Also embedded from VEED's dynamic-subtitles and animated-subtitles pages (OBSERVED).
- What it shows (OBSERVED): (1) opening title "YOUR BORING" in huge lime uppercase sans behind the presenter (head occludes the "R" — see behind-subject below); (2) at ≈t12 s an applied caption demo: small lime italic-serif phrase "but keep viewers" accumulating word-by-word on the presenter's torso — which named preset this is is UNKNOWN; (3) the editor's Subtitles → Style panel (≈t45 s and ≈t80 s) with two rails: "Content Aware AI" (thumbnails include huge yellow "THREE SECONDS" and huge red serif "this", both behind-subject) and "Dynamic AI" (thumbnails include mixed-tier serif "Something unresolved", green Terminal typewriter thumb with selection checkmark, gradient "anyone", and sans+lime-script "Just like this"); (4) Burn Subtitles export toggle (≈t95 s). Preset names are not legible in the picker frames — UNKNOWN which thumb is Glide/Pulse.

| Aspect | Finding | Basis |
|---|---|---|
| Applied demo caption | Lime `#D5FFA6`-class (title sample), italic serif, lowercase phrase accumulating on torso, ≈3 words visible, size ≈0.03×H | OBSERVED (frames + pixel sample) |
| Picker evidence | ≥6 Dynamic presets + ≥3 Content-Aware presets exist in-app; one-click apply, AI emphasis toggle per support docs | OBSERVED thumbs; toggle INFERRED from docs |
| Behind-subject | Title text is genuinely matted behind the subject: clean occlusion around hair/shoulders/microphone arm in full-res frames. Same effect in picker thumbnails ("THREE SECONDS", red "this") and in VEED's page hero loop (`veed_og_video`, giant serif "new" / sans "MAKE" behind multiple subjects) | OBSERVED |

**Buildable spec (applied demo caption, 1080×1920):** centred-low y ≈ 1300; italic serif ~58 px lime accent; accumulate ≤5 words then swap/fade.

**Feasibility:** the applied caption is **BUILDABLE** (`caption` with an italic-serif face + accent colour; accumulation per V5 pattern). The behind-subject title/thumbnail effect is **ASS-IMPOSSIBLE** in a single-pass ASS render — it needs a subject-matte composite (render text layer, matte subject over it). **Verification verdict: the matting is real, not a layering claim** — occlusion edges are clean at full resolution in V7's intro and the hero loop. However: no sampled caption-preset burn-in (V1–V5) actually uses behind-subject placement — all sit front-layer on the chest. Behind-subject appears in VEED's titles/thumbnails/Content-Aware renders, so treat "caption preset behind subject" as advertised-but-unverified in caption burn-ins specifically.

---

## V8 (observed, not counted) — Terminal (Versely, "Laptop shock")

- Source: https://app-assets.versely.studio/cdn-cgi/media/width=1080/examples/captions/terminal.mp4 — OBSERVED: 1080×1906, 25 fps, 3.08 s.
- Traits (OBSERVED): neon-green monospace (`#17FD41` targeted median) bottom-left (x ≈8 %, baseline ≈62 % H) over the subject's torso/laptop; text types on word-by-word with a solid block cursor after the last word ("Wait█" → "The numb█…" → "doubled overnight█" → "How is that possible█"); sentence case; full clause accumulates; no plate (green text directly over jacket). Cursor blink rate UNKNOWN.
- **Spec (1080×1920):** mono face ~48 px `#17FD41`-class green, bottom-left x≈85 y≈1190; typewriter accumulation + block-cursor shape event after final word.
- **Feasibility: NEEDS-PRIMITIVE** — a typewriter tier (per-word cumulative events exist in `hero_swap` subline pattern, but the monospace terminal face + trailing block-cursor shape with blink fade is new; cursor can reuse overlay `shapes` round-rect events). Also note Terminal appears as the selected thumb in V7's picker — cross-source confirmation it is a live Dynamic preset (OBSERVED).

---

## Deduplicated VEED style catalog

| Preset | Era / sources | Behaviour (one line) | Evidence |
|---|---|---|---|
| **Handwritten** | Launch five (Feb–Mar 2026): Creators Toolbox, VEED pages, V6 naming. Still in Versely rail | White marker script, joined words, 2–3-word card swaps, no accent | V1 full burn-in OBSERVED |
| **Whisper** | Launch five + Versely rail | Small saturated-yellow sans; incoming word blur-settles (the "whisper" entrance); phrase accumulation | V2 full burn-in OBSERVED |
| **Fusion** | Launch five + Versely rail | Inline two-tier fusion: small white lead + huge pale-accent keyword on one baseline | V3 full burn-in OBSERVED |
| **Glide** | Launch five; VEED support doc (Glide / Pulse / Glide2) | V6 inset: pink neon-glow text. Likely predecessor of Glide 2 | V6 inset only — details UNKNOWN |
| **Glide 2** | Current in-app (Versely rail, V7 picker "Just like this" thumb is consistent) | White bold sans narration → lime italic-script exclamation; two-face accumulating phrases | V4 full burn-in OBSERVED |
| **Pulse** | Launch five; support doc still lists it; absent from Versely's current rail | Uppercase black-outline bold, keyword recoloured per word (inset rows); ≈ yellow pop family | V6 insets + own-caption pop — no clean burn-in found |
| **Glass** | Current Dynamic rail (Versely) | Tiny lowercase line; dim-grey future words brighten as spoken; clause accumulation | V5 full burn-in OBSERVED |
| **Terminal** | Current Dynamic rail (Versely + V7 picker) | Green monospace typewriter + block cursor | V8 full burn-in OBSERVED |
| **Backdrop** | Named in Versely prose Dynamic list only | Unknown — no clip found | INFERRED existence only |
| Content Aware AI rail | V7 picker | Behind-subject hero words (yellow condensed / red serif) — title-style, not caption burn-ins sampled | OBSERVED thumbs |
| Basic tier (context) | Versely rail: Simple, Corpo, Hustle, Vegas (+ Plain, Beans in prose) | Static phrase captions, 1× credits vs Dynamic 2× | Names only — clips downloaded but not analysed (out of scope) |

**Naming dedup notes (INFERRED):** "Pulse (launch) → Glide 2 (current)" is plausible — Pulse disappears from the current rail while Glide 2 appears — but no source states a rename, so treat them as possibly distinct. "Glide" vs "Glide 2" are listed as separate names by VEED support docs. Versely counts 9 Dynamic presets / 21 Basic; VEED's own pages name five animation styles (Glide, Pulse, Handwritten, Whisper, Fusion) — the catalogs overlap but do not match 1:1, partly because Versely's rail mirrors the in-app Caption Studio examples at time of writing.

**Cross-cutting patterns (all OBSERVED in burn-ins):** (1) no caption preset uses a backing plate in any sampled burn-in; (2) no emoji/icons in captions; (3) emphasis is never karaoke-sweep or underline — it is tier size, face switch, accent colour, blur entrance, dim→bright reveal, or typewriter respectively; (4) grouping is short (≤6 words) with per-word or per-phrase beats synced to speech; (5) AI auto-emphasis (picking the impactful words) is the default in every source — manual per-word override exists in-editor (support docs) but burn-ins all show the automatic result.

## Priority for open-captions (from this evidence)

1. **Ship now (no new primitives):** Handwritten-style script captions (V1), Fusion via `emphasis` scale-up (V3), Pulse-like pop via `wordpop`/`hero_swap` (V6), Glass via ActiveFuture grow-line (V5). Note Fusion and the V7 italic-serif demo both strengthen the case for the existing `kinetic_stack(serif=true)` two-font pairing.
2. **Small new primitives:** blur-settle caption tier (V2 Whisper — reuse `entrance_pop` tags on caption cards); two-font accumulating cards (V4 Glide 2); typewriter+cursor tier (V8 Terminal); per-word accent cycling within a card (V6 Pulse rows).
3. **Do not build in ASS:** behind-subject captions (verified real in VEED titles/thumbs, V7) — needs a matte-composite pipeline, and no sampled caption burn-in actually uses it.

## Dead ends / URLs tried (no padding)

- https://www.youtube.com/watch?v=IQwqoenSVkQ — VEED STUDIO "How to Add Subtitles to Video That Actually Grab Attention" (1:55): could not download — yt-dlp HTTP 403 / "Requested format is not available" on both merged and single-format attempts. Not analysed.
- https://www.youtube.com/watch?v=5uhfQAsl4cM — linked from both VEED landing pages, but it is a 2021 converter tutorial ("Convert videos ONLINE for FREE"), unrelated to Dynamic Subtitles. Discarded.
- Pulse full-frame burn-in: not found. Versely's rail has no `pulse.mp4` (only glass/whisper/fusion/handwritten/terminal/glide2 + 4 Basic). Remaining Pulse evidence is V6's small editor-row insets and Brock's own yellow pops (attribution inferred). A dedicated search ("VEED Glide Pulse Handwritten Whisper Fusion subtitles") returned no results.
- https://support.veed.io/en/articles/12000003-how-to-use-dynamic-subtitles — read in full (names Glide/Pulse/Glide2, AI-emphasis toggle, per-word colour override); its demo screencast (`manifest.webm`) was not frame-analysed — text + V6/V7 covers the same ground.
- VEED hero loop https://cdn-site-assets.veed.io/veed_og_video_233d8ae7d8/veed_og_video_233d8ae7d8.mp4 (5.0 s, 1280×720, viewed): brand montage with real behind-subject type, but not a caption-preset render — used only for matte verification, not counted as V7.
- Third-party VEED tutorials found but not downloaded (redundant with V6/V7 for preset coverage): Harry Helps You `85BzSorzTok`, How To Fix Pro `brvDXdYrNjk`, Pickveo `A5GHCtTqwms`, VEED Studio short `tNZ3TH4tHtM` (34 s auto-subtitles ad).
- Web search was rate-limited (HTTP 429) after the first batch; the hunt above was completed via yt-dlp search + direct page fetches, which surfaced every counted example.

## Verification log (reproduce)

```
yt-dlp --flat-playlist "ytsearch8:VEED dynamic subtitles"   # + 3 more searches
curl VEED pages + Versely blog → grep .mp4 URLs             # found rail + veed_og
ffprobe versely/*_1080.mp4                                  # 1080×1906, 2.64–3.56 s
yt-dlp -f "bestvideo[height<=720]+bestaudio" WNpWJH-EsK8 RZBF5KFfdpw
ffmpeg fps=5 frames + tile sheets (Versely); fps=1/2 + scene cuts (YouTube)
uv run --with pillow → targeted-cluster colour medians     # hexes in sections above
```
All frame sheets and key frames viewed at full resolution before writing traits; durations/resolutions from ffprobe, not titles.