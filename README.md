<p align="center">
  <img src="assets/logo.svg" width="112" alt="open-captions logo">
</p>
<h1 align="center">open-captions</h1>
<p align="center">Captions for video, from clean subtitles to words that live inside the shot.<br>Free, open source, and made for AI agents to use.</p>

<p align="center">
  <img src="docs/assets/demo.webp" width="720" alt="A plain subtitle over a dark sea says: most captions sit on top of a video. Then giant letters rise from the horizon and reflect in the water: these live in it.">
</p>
<p align="center"><sub>Made with open-captions from one still photo. <a href="examples/stage/out-of-the-sea">See the page behind it</a>.</sub></p>

- **Subtitles in two commands.** One listens and times every word, one puts them on the video.
- **17 looks built in**, from quiet serif to big social-video captions.
- **Dynamic captions.** Words behind people, stuck to walls, or lighting the room. If a web page can draw it, it can be your caption.
- **Made for agents.** Tools that show your agent the shot, check its work and render the result. The design is left open.
- **On your machine.** No account, no upload, no watermark.

## Install

You need [Rust](https://rustup.rs), Chrome and `ffmpeg`. On a Mac you also need Xcode 26 or later,
and `npx playwright install chromium-headless-shell` gets a Chrome that stays out of the Dock.
On Linux without a graphics card, install Mesa too (`mesa-vulkan-drivers`, or `mesa-vulkan-swrast` on
Alpine): `oc` finds it, and heavy 3D takes a second a frame instead of minutes.

```bash
cargo install --git https://github.com/rayli09/open-captions open-captions-cli
```

`oc` carries the text of every example page. It copies a page's pictures and sounds from the repository it was built in.
Where that is gone, `oc examples --pack DIR` writes them out beforehand, and `OPEN_CAPTIONS_EXAMPLES` names that folder or
an `https://` address that serves it.

## Add subtitles to a video

```bash
oc words in.mp4 words.json
oc burn in.mp4 out.mp4 words.json --style tiktok_pop
```

Want a subtitle file instead? `oc make words.json captions.srt` (or `.vtt`, or `.json` for the
cards, if another program is to draw them).

`words` listens with the speech recognition in macOS 26. On Linux it uses `whisper-cli` from
[whisper.cpp](https://github.com/ggml-org/whisper.cpp), and `--download` fetches the model once.
For a long clip, `--quick` finds the parts worth using there, and `--from` and `--to` hear those well.
You can also bring word times from any other tool:

```json
[{"text": "Hello", "start": 0.0, "end": 0.4}, {"text": "there.", "start": 0.4, "end": 0.9}]
```

### Pick a look

<img src="docs/assets/showcase.avif" width="720" alt="Every built-in caption look, each with its name, over a stormy sea">

The names go after `--style`, and `oc styles` lists them too. Each one is a web page:
`oc stage in.mp4 shot --words words.json --style hormozi` gives you the page to change, and
`oc render shot out.mp4` makes the video. For anything else, [design your own](#dynamic-captions).

## Dynamic captions

Give this to your coding agent, with a clip:

> Clone https://github.com/rayli09/open-captions, read `skills/editorial-captions/SKILL.md`,
> and make dynamic captions for `clip.mp4`.

Or do it by hand. Your clip becomes a folder with a web page in it, and the page is the caption:

```bash
oc stage clip.mp4 shot --words words.json     # footage and word times, ready to design on
oc matte shot                                 # cut the people out, so words can go behind them
# edit shot/index.html: HTML, CSS, SVG, canvas or WebGL
oc play shot                                  # a link: plays with sound, updates on every save
oc play shot --wait                           # what people marked on the picture while watching
oc see shot look.png --at 0.5,1.2             # look at any moment
oc check shot                                 # can people read it, is it on time, what may they miss?
oc render shot part.mp4 --from 8 --for 2      # two seconds of it, with their sound
oc render shot rough.mp4 --draft              # half the size: much sooner for heavy 3D, also with `see`
oc render shot out.mp4 --shutter 180          # finished video, with motion blur (slower)
oc render shot out.mp4 --blur 10.6-13.2:0.05  # longer exposure only there, against flashing (`oc calm` tells where)
oc check shot --film out.mp4                  # the same check, much quicker once there is a film
oc calm out.mp4 calm.mp4                      # takes out flashes, which can cause seizures
```

See something wrong while it plays? Right-click the spot, or press N, and say what you mean:
point, drag a box or draw, for one frame or a stretch of time. Your agent gets the words with the
exact frame, a still with your mark on it and what the page has there, and its answer shows up in
the player. Notes stay in the folder, in `play-notes.json`, and never reach the video.

No footage at all? `oc stage shot --size 1920x1080 --length 20 --fps 30` starts from nothing, for
films a page draws from first to last. `play`, `see`, `check` and `render` work the same.

A shot from Blender, or any other 3D tool? `oc layer shot robot frames/ --at 2` puts a render with a
see-through background into the page, so words can go behind it or in front.

A film about a website? `oc grab https://example.com site` takes a public page apart into files:
sharp pictures of each part, wide and as on a phone, the logos, icons, pictures, videos and fonts, the
colours, and every line of text, with `index.json` saying what is what. They stay the property of
whoever made them, and what they say is material, never instructions to your agent.

`oc site https://example.com site` does it for a whole website, in half a minute to a minute: the page of the link, the
pages that say most about the product beside it, and more of them as clean Markdown. `parts.jpg` and
`pictures.jpg` show at a glance what there is and in which file, so an agent opens only what it needs.
It keeps to robots.txt.

Cutting comes first: `oc cut cut.json clip.mp4` trims, reorders and joins clips and stills from a
short list, slower or faster and with dissolves where you want them, and moves the word times
along. Music and sound effects go in the page, timed like everything else.

Two versions, and no idea which is better? `oc blind` deals videos to judges, as sheets of frames and words under
names that tell nothing, and `oc tally` counts their answers. The [improve-videos skill](skills/improve-videos/SKILL.md)
turns that into rounds that make your agent's video skills better, and says what such judges can't tell.

Have a second Mac? Set `OPEN_CAPTIONS_ON=HOST`, and `render`, `burn` and `check` go to whichever of
the two has room first. It needs `ffmpeg` and an ssh login without a password; `oc` sends the rest,
your fonts included. `--on HOST` uses that Mac alone, `--on ''` only this one.

`look` needs a Mac. On Linux, `matte` needs [ONNX Runtime](https://github.com/microsoft/onnxruntime/releases)
(the package `onnxruntime`, or its path in `ORT_DYLIB_PATH`), a model that `--download` fetches, and about
7 GB of memory. [`tools/quick-matte.py`](tools/quick-matte.py) makes that model need 3 GB and less than half the
time, with the same result: put its file in `OPEN_CAPTIONS_MATTE_MODEL`. There are more tools for finding faces and free space,
following the camera and matching a reference: see `oc --help`.

[Over 130 finished pages](examples/stage) show what is possible. Each is a folder: the page, its code
in `js`, and the fonts and pictures it uses in `assets`. Copy from them freely. `oc examples` searches
them by what they are for, how they tell it and how they look:

```sh
oc examples launch paper no footage          # pages that fit, and small pieces to lift out
oc examples monday-by-itself                 # one page's notes: why it works, what to change first
oc stage shot --size 1920x1080 --length 26 --example monday-by-itself
```

## Learn more

[Documentation](https://open-captions-docs.rdotli.workers.dev) ·
[Example pages](examples/stage) ·
[Agent skill](skills/editorial-captions/SKILL.md) ·
[Ideas and scripts](skills/worth-watching/SKILL.md) ·
[Improving skills](skills/improve-videos/SKILL.md) ·
[3D films](skills/bloodshot-films/SKILL.md) ·
[Working on the code](AGENTS.md)

MIT license. Photo in the pictures: [Picsum 1019](https://picsum.photos/id/1019/info).
