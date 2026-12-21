# Style distillation — 20 sampled videos to primitives

Sources: `style-samples/veed.md` (V1–V7), `style-samples/motion-others.md`
(M1–M2, S1, D1, V1, K1), `style-samples/invideo.md` (E1–E7). Frozen frames:
`style-samples/refs/`. Verdicts per `verification.md` (sheet = rendered
frame compared against reference at matched moments).

| # | Sample | Style distilled | Primitive | Status |
|---|---|---|---|---|
| V1 | VEED Handwritten rail | marker-script word swaps | caption + script face | UNVERIFIED (face must resolve/bundle) |
| V2 | VEED Whisper | incoming word blur-settles in yellow | emphasis swell (blur-settle) | SHEET PASS, measurement WAIVER (muted gold vs ref yellow; gradient ratio background-dominated) |
| V3 | VEED Fusion | inline huge keyword in sentence | emphasis grow≈2.2 | UNVERIFIED |
| V4 | VEED Glide 2 | sans accumulates, exclamation switches to script+lime | glide_card | SHEET PASS (script tier reads smaller than ref — WAIVER) |
| V5 | VEED Glass | tiny bottom-left grow-line, dim→white | glass preset | SHEET PASS (future-dim contrast weak on bright bg — WAIVER) |
| V6 | Brock VEED review | yellow per-word pop cards | dynamic_pop / wordpop | SHEET PASS (dynamic_pop case) |
| V7 | VEED official tutorial | picker + italic-serif applied captions | caption/hero_swap | SHEET PASS via hero_swap; behind-subject WAIVER (ASS-impossible) |
| M1 | Motion founders-typefast | side-floating accumulating transcript, pink keyword | kinetic left-anchor variant | UNVERIFIED (variant not built) |
| M2 | Motion GVA vertical | 2-word cards → cream kinetic slam | kinetic_stack multiword | SHEET PASS |
| S1a | Submagic custom | script-over-slam behind head | — | WAIVER: ASS-impossible (matte composite) |
| S1b | Submagic custom | Hormozi outlined pop | wordpop/emphasis | BUILDABLE, UNVERIFIED |
| S1c | Submagic custom | uniform side stack + serif tail | accumulate_stack | SHEET PASS |
| S1d | Submagic custom | minimal small caption | caption | BUILDABLE, UNVERIFIED |
| D1 | Descript Fancy Captions | speaking word in blue box | word_plate | SHEET PASS (muted steel vs ref saturated blue — WAIVER) |
| V1 | Vizard Auto-Generate | yellow italic whole-card | caption italic heavy | BUILDABLE, UNVERIFIED |
| K1 | Klap landing loop | green/white stack + emoji markers | text via caption; emoji | emoji SKIP (documented, anti-editorial) |
| E1 | InVideo Joshua Esca | behind-subject heroes, gradient letters, scatter | scatter (built); behind/gradient | scatter SHEET PASS; behind+gradient WAIVER (ASS-impossible) |
| E2 | InVideo GuidedAI legacy | 11 preset looks (Castor…Comic) | styles/wordpop | UNVERIFIED (catalogued, not mapped to blog-10) |
| E3 | InVideo GuidedAI custom | red italic word, band block | style/border_style 3 | BUILDABLE, UNVERIFIED |
| E4 | InVideo Mark Ai Guy | agent-editor bold orange captions | plain style | BUILDABLE, UNVERIFIED |
| E5 | InVideo Youri tutorial | white + lime word highlight | wordpop | BUILDABLE, UNVERIFIED |
| E6 | InVideo Shorts tutorial | plain white 2-line subtitles | netflix/plain | BUILDABLE, UNVERIFIED |
| E7 | InVideo Shax Finance | white serif held sentence | serif style | BUILDABLE, UNVERIFIED |

## Not found anywhere (do not build without evidence)

InVideo blog presets Scribble Highlight, Scroll Text, Serif Italic Text
Behind: no sample video exists in any frame we pulled. Word Shake
(InVideo legacy) and Terminal typewriter (VEED V8) are documented
NEEDS-PRIMITIVE but deprioritised: shake is anti-editorial, typewriter
is a utility look; build only on a real use case.

## Cross-vendor invariants (from all 20)

- Emphasis is tiered (size/face/colour), never uniform lines.
- Cards land on word starts; secondary lines accumulate.
- One accent colour maximum; Motion proves monochrome + italic works.
- Finish = fine edge + soft shadow; chunky outlines appear only in
  legacy/Hormozi-class looks, deliberately.
