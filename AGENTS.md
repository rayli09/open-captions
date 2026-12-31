# open-captions

Captions for video, drawn by web pages: from a plain look in one command to
type that lives in the shot. All Rust; Chrome draws, ffmpeg reads and writes.

## Layout

- `crates/core` — timed words, how they are grouped into cards, the looks as
  plain settings (`styles.rs`), SRT and VTT
- `crates/stage` — a clip, or nothing but a size and a length, laid out as a folder with a web page, drawn by
  headless Chrome frame by frame. Agent docs for the page live in
  `src/page.html`, its runtime is `src/stage.js`, and `src/captions.html` is the
  page every look fills in. `grab.rs` and `grab.js` take a web page apart, and `site.rs` does so with
  the telling pages of a site; their only way out is
  `guard.rs`, which must refuse every address that is not public
- `crates/kinora` — our own renderer for the same pages, drawn by Skia as in Chrome, only a little faster
  than Chrome now; not in `oc` or the workspace. Its own `AGENTS.md` says how to work on it
- `crates/cli` — the `oc` command; `examples/showcase.rs` redraws the README's
  picture of the looks
- `examples/stage/` — finished pages, to learn from; its README indexes them and
  the tricks inside
- `docs/real-assets.md` — read before a film with things in it: find, generate and prepare
  pictures first, animate after
- `docs/realistic-detail.md` — read before rebuilding a filmed or photographed
  reference, or when a drawn page needs real texture, light or film grain
- `docs/hyperframes.md` — HyperFrames pages and catalog blocks in a stage: timed clips,
  GSAP/Lottie/anime adapters, `hf-seek`, lint notes and limits
- `skills/worth-watching/` — finding an idea, writing it and planning the cut, in passes by fresh agents;
  `docs/why-people-watch.md` has the study of real videos behind it
- `skills/improve-videos/` — how the skills that make videos get better: rounds, blind judges (`oc blind`, `oc tally`,
  `crates/stage/src/blind.rs`), and what the judges can't tell
- `skills/bloodshot-films/` — 3D films with traced light in Bloodshot: setup script, player, what was learned; examples in
  `examples/bloodshot/`
- `site/` — the documentation site (Astro)

## Commands

- `cargo test --workspace && cargo clippy --workspace --all-targets` (stage tests
  need ffmpeg and Chrome; the Mac build needs `swiftc` from Xcode 26 or later and targets macOS 14)
- `cargo run --release -p open-captions-cli -- --help`

Changes go straight to `main`, without a pull request: pull first, never force. `.githooks/pre-push` runs the
checks of `.github/workflows/examples.yml` before every push; building `oc` once in a clone turns it on.

Rendering is fast because a page that says `data-under` never sees the footage and
is drawn only when it changes, and every other page is encoded inside Chrome (`film.html`), motion
blur too. Where there is no video chip, frames leave Chrome as VP9 and ffmpeg makes the film of
them; where there is no graphics card, `by_processor` in `chrome.rs` has Mesa draw.
After touching `page.rs`, `film.rs`, `over.rs`, `film.html` or `stage.js`,
time a 60 s 1080x1920 `burn`: 8 to 14 s on an M2 Max.

This is a toolchain for agents. Dynamic captions stay an open canvas: tools
report facts and examples are source to copy, never a fixed menu of looks. Plan:
`docs/dynamic-captions-plan.md`.
