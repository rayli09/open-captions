# 1:1 verification bar for distilled styles

The ASS overlay looks named here (`kinetic_stack`, `hero_swap`, `word_plate`, ...) have been
deleted; dynamic captions are made with `oc stage`. Their rows are history.

Why this exists: tag-string unit tests prove events exist, not that the
render looks like the reference. A style counts as done only when a human
(or agent) can put our frame next to the frozen reference frame and tick
every OBSERVED trait in its distillation spec. Synthesis + per-sample
status: `style-distillation.md`.

## Evidence freeze

Reference sheets (contact sheets + key frames, downscaled to 720px) live in
`docs/research/style-samples/refs/` (veed/ motion/ invideo/, 22 sheets).
Raw videos stay in /tmp scratch; the sheets are the durable evidence.
Specs: `veed.md`, `motion-others.md`, `invideo.md` in the same directory.
Known limit: refs are mostly contact-sheet montages — trait-level
comparison is exact, pixel-level crops of the reference keyword are not
always available. Accent sampling on montage crops is indicative only.

## Protocol per style

1. **Render ours at matched moments** over a comparable background class
   (dark/light/subject): t0 (lead only), keyword+80ms (mid-pop),
   keyword+400ms (settled), next-word frame (stagger/accumulation state).
2. **Sheet it**: `uv run --with pillow python scripts/verify_styles.py cases.json <out>`
   — side-by-side ref|ours per style + accent-colour sampling of the
   keyword crop + mid-pop blur-settle gradient ratio when frames given.
3. **Tick the checklist** (below): every OBSERVED row from the spec must
   PASS, or carry a written WAIVER (e.g. reference runs saturated yellow
   #F7FB14, ours runs muted gold by palette policy — record measured
   values both sides, never silent-pass).
4. **No sheet, no done.** "Tests pass" alone never completes a style.

## Tolerances

| Measurement | Bar |
|---|---|
| Accent colour | sampled both sides; channel delta reported. PASS if hue family matches; exact-hex deviation only via WAIVER (muted-palette policy) |
| Keyword width (% frame width) | within ±10 points of reference |
| Tier size ratio (quiet : keyword) | within ±20% of reference ratio |
| Edge weight | outline ≤3% of keyword size; no hard black sticker border in frame |
| Blur settle | mid-pop gradient energy < settled (ratio < 1.0); if background dominates the crop, ratio is inconclusive — fall back to visual + tag evidence, record WAIVER |
| Stagger | at keyword-start frame, tail tier must not yet be fully landed |
| Accumulation | snapshot text grows monotonically; no overlapping snapshots (garbled overprint = instant FAIL) |
| Fonts | every named face resolves via fc-match to that family on the render machine |

## Checklist status (first full pass: 9 styles sheeted)

| Style (source) | Primitive | Verdict |
|---|---|---|
| Kinetic stack (Motion M2) | kinetic_stack (+multiword) | PASS visual (Anton gold slam/tier/stagger); accent delta muted-vs-cream WAIVER |
| Swap + accumulate (VEED V7/E1) | hero_swap | PASS visual (hero swap + accumulation clean) |
| Word plate (Descript D1) | word_plate | PASS after fix ({\\r} reset bug blew up following words — caught by sheet, fixed + regression test); blue muted WAIVER |
| Whisper blur arrival (VEED V2) | emphasis swell | WAIVER: gradient ratio 1.01 inconclusive (sea background dominates crop); blur tags + mid-pop frame visually softer |
| Glide 2 (VEED V4) | glide_card | PASS (two-tone accumulation works); script tier reads smaller than ref — WAIVER |
| Glass (VEED V5) | glass preset | PASS bottom-left grow-line; future-dim contrast weak on bright footage — WAIVER |
| Side stack (Submagic S1c) | accumulate_stack | PASS (uniform lines + gold serif tail) |
| Scatter (InVideo E1) | scatter | PASS after fix (words dwell 2.2s co-visible; was single-word) |
| Front pop (VEED V6) | dynamic_pop | PASS visual |
| Handwritten (VEED V1) | caption + script face | UNVERIFIED |
| Fusion inline (VEED V3) | emphasis grow≈2.2 | UNVERIFIED |
| Floating transcript (Motion M1) | kinetic left-anchor variant TBD | UNVERIFIED |
| Legacy 11 + E3–E7 styles (InVideo) | styles/wordpop/caption | UNVERIFIED (buildable per specs) |
| Behind-subject (VEED/InVideo/Submagic) | — | WAIVER: ASS-impossible, needs matte composite |
| Gradient letters (InVideo E1) | — | WAIVER: true gradient impossible in ASS |
| Scribble / Scroll / Serif-Italic-Behind | — | NO EVIDENCE: no sample found anywhere; do not build |

## Preset finish pass (2026-12-21)

All 17 `Style` presets re-rendered through libass over dark and bright
footage, settled and mid-hand-off, and checked by eye; the widest cards of a
wide-letter script stay at least 60px inside the frame. Not re-sheeted
against the vendor references: the finish is now deliberately quieter than
them (halo for outline, eased hand-off for hard colour cuts). `showcase`
burns every preset for real and is the sheet to regenerate after a change.

## Overlay finish pass (2026-12-21)

Every `overlay` look re-rendered over dark and bright footage, and seven
stepped through their hand-offs, checked by eye. They now share the presets'
halo. Found and fixed on the sheets: accumulating lines re-flashed and
re-centred on every word (`kinetic_stack`, `hero_swap`, `glide_card`),
`word_plate` sat off-centre and touched its neighbours, `scatter` stacked
words on each other, `karaoke` barely marked the spoken word, `credit`
vanished on bright footage. Not re-sheeted against the vendor references.

## Gate going forward

Any change to styles.rs, writers.rs, or builder.rs that alters
rendering must re-run the sheet harness for affected styles and update
this table before commit. CI (when added) should at minimum fail if a
style's sheet is older than the last primitive change touching it.
Verification found two real bugs on first pass (word_plate \\r reset,
scatter single-word dwell) — that is the system working as intended.
