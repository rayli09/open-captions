//! The stage end to end. Needs ffmpeg and Chrome.

use std::path::{Path, PathBuf};
use std::process::Command;

use open_captions::words::Word;
use open_captions_stage::calm::{calm, Open};
use open_captions_stage::check::{self, check, Work};
use open_captions_stage::clip::DRAFT;
use open_captions_stage::layer::{bring, Brought};
use open_captions_stage::page::{frames, render};
use open_captions_stage::video::{self, Quality};
use open_captions_stage::{Footage, Page, Shutter, Stage};

const BLUR: Shutter = Shutter {
    angle: 360.0,
    samples: 8,
};

struct Folder(PathBuf);

impl Drop for Folder {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

/// Half a second of a test pattern on a stage, with this page.
fn stage(name: &str, page: &str) -> (Stage, Folder) {
    let folder = Folder(
        std::env::temp_dir().join(format!("open-captions-test-{}-{name}", std::process::id())),
    );
    std::fs::create_dir_all(&folder.0).unwrap();
    let clip = folder.0.join("clip.mp4");
    let made = Command::new("ffmpeg")
        .args([
            "-y",
            "-v",
            "error",
            "-f",
            "lavfi",
            "-i",
            "testsrc2=s=320x180:r=30:d=0.5",
        ])
        // Tagged as cameras do: Chrome must not take that as a reason to convert.
        .args([
            "-vf",
            "format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709",
        ])
        .arg(&clip)
        .status()
        .unwrap();
    assert!(made.success());
    let words = [Word::new("hi", 0.1, 0.3).unwrap()];
    let dir = folder.0.join("stage");
    let stage = Stage::create(&clip, &dir, 0.0, None, &words, None).unwrap();
    std::fs::write(dir.join("index.html"), page).unwrap();
    (stage, folder)
}

/// Half a second of nothing, with this page.
fn blank(name: &str, page: &str) -> (Stage, Folder) {
    let folder = Folder(
        std::env::temp_dir().join(format!("open-captions-test-{}-{name}", std::process::id())),
    );
    let words = [Word::new("hi", 0.1, 0.3).unwrap()];
    let stage = Stage::blank(&folder.0, (320, 180), 0.5, "30", &words).unwrap();
    std::fs::write(stage.dir.join("index.html"), page).unwrap();
    (stage, folder)
}

fn plate(stage: &Stage, frame: u32) -> image::RgbImage {
    Footage::open(stage).unwrap().picture(frame).unwrap()
}

#[test]
fn footage_comes_through_untouched() {
    let (stage, _folder) = stage(
        "plate",
        "<body style='margin:0'><canvas data-layer=plate style='display:block'>",
    );
    let mut page = Page::open(&stage, "index.html").unwrap();
    for frame in [0, 9, 4] {
        assert_eq!(
            page.frame(frame, Shutter::OFF).unwrap(),
            plate(&stage, frame)
        );
    }
    assert_eq!(page.faults(), Vec::<String>::new());
}

#[test]
fn a_page_can_hold_another_moment() {
    let (stage, _folder) = stage(
        "still",
        "<body style='margin:0'><canvas id=c width=320 height=180 style='display:block'></canvas>
         <script>stage.draw(async () => c.getContext('2d').drawImage(await stage.still('plate', 4 / 30), 0, 0))</script>",
    );
    let mut page = Page::open(&stage, "index.html").unwrap();
    assert_eq!(page.frame(11, Shutter::OFF).unwrap(), plate(&stage, 4));
    assert_eq!(page.faults(), Vec::<String>::new());
}

#[test]
fn the_page_can_have_its_own_size() {
    let (mut stage, _folder) = stage(
        "size",
        "<body style='margin:0'><canvas data-layer=plate style='display:block'></canvas>
         <script>if (stage.footage.width !== 320 || stage.width !== 90) throw new Error('size');</script>",
    );
    (stage.width, stage.height) = (90, 160);
    let mut page = Page::open(&stage, "index.html").unwrap();
    let seen = page.frame(3, Shutter::OFF).unwrap();
    assert_eq!(seen.dimensions(), (90, 160));
    let part = image::imageops::crop_imm(&plate(&stage, 3), 0, 0, 90, 160).to_image();
    assert_eq!(seen, part);
    assert_eq!(page.faults(), Vec::<String>::new());
}

#[test]
fn check_knows_split_and_drawn_words() {
    let page = |script: &str| {
        format!(
            "<p aria-label=hi><b style='display:inline-block'>h</b><b style='display:inline-block'>i</b></p>
             <canvas></canvas><script>{script}</script>"
        )
    };
    let (stage, _folder) = stage(
        "says",
        &page("stage.draw(t => t > .2 && stage.says('drawn'))"),
    );
    let mut stage = stage;
    stage.words.push(Word::new("drawn", 0.2, 0.3).unwrap());
    let found = check(&stage, "index.html", 0.2, None, |_, _, _| {}).unwrap();
    assert_eq!(found.text.len(), 1);
    assert_eq!(found.words[0].seen.unwrap().0, 0.0);
    assert!((found.words[1].seen.unwrap().0 - 7.0 / 30.0).abs() < 0.001);
    assert!(!found.unread);
}

#[test]
fn a_font_of_the_mac_has_a_stand_in() {
    let rows = open_captions_stage::fonts::STAND_INS
        .iter()
        .flat_map(|(_, macs)| macs.iter())
        .map(|name| format!("<p style=\"margin:0;font:6px '{name}'\">{name}</p>"));
    let (stage, _folder) = blank("fonts", &rows.collect::<String>());
    let found = check(&stage, "index.html", 0.1, None, |_, _, _| {}).unwrap();
    assert!(!found.text.is_empty());
    for text in &found.text {
        assert!(text.missing.is_empty(), "{:?} for {}", text.fonts, text.text);
    }
    // Chrome for Ubuntu forgives a file that ends too early. Alpine's drops it whole.
    #[cfg(not(target_os = "macos"))]
    {
        let conf = open_captions_stage::fonts::stand_ins().unwrap();
        let text = std::fs::read_to_string(conf).unwrap();
        assert!(text.trim_end().ends_with("</fontconfig>"));
    }
}

#[test]
fn check_measures_drawn_words() {
    let (mut stage, _folder) = stage(
        "drawn",
        "<body style='margin:0;background:#000'><canvas id=c width=320 height=180 style='display:block'></canvas>
         <script>const g = c.getContext('2d'); let runs = 0;
         stage.draw(t => {
           g.reset(); g.font = '700 40px sans-serif'; g.textBaseline = 'top';
           g.fillStyle = '#222'; g.fillRect(200, 100, 100, 80);
           g.fillStyle = '#fff';
           if (t < .2 || t > .4) stage.says('two', () => g.fillText('TWO', 20, 20));
           g.fillStyle = '#333'; stage.says('dim', () => g.fillText('dim', 210, 120));
           g.fillRect(0, 170, runs++, 10);
         })</script>",
    );
    stage.words = [("2", 0.0), ("2", 0.42), ("dim", 0.1)]
        .map(|(w, at)| Word::new(w, at, at + 0.05).unwrap())
        .into();
    let found = check(&stage, "index.html", 0.1, None, |_, _, _| {}).unwrap();
    let texts: Vec<&str> = found.text.iter().map(|t| t.text.as_str()).collect();
    assert_eq!(texts, ["two", "dim", "two"]);
    let two = &found.text[0];
    assert!((two.end - 0.2).abs() < 0.02, "{}", two.end);
    let [x, y, w, h] = two.area;
    assert!((18..26).contains(&x) && (18..32).contains(&y), "{x},{y}");
    assert!((60..110).contains(&w) && (24..40).contains(&h), "{w}x{h}");
    assert!(two.samples[0].contrast.unwrap().0 > 15.0);
    assert!(found.text[1].samples[0].contrast.unwrap().0 < 2.0);
    // Said twice, shown twice.
    let seen = [0, 1].map(|n| found.words[n].seen.unwrap().0);
    assert_eq!(seen[0], 0.0);
    assert!((seen[1] - 0.4).abs() < 0.04, "{}", seen[1]);
    // It counts how often it was drawn.
    assert!(
        found.notes.iter().any(|n| n.contains("drawn again")),
        "{:?}",
        found.notes
    );
}

#[test]
fn check_tells_many_drawn_words_apart() {
    // "on" lies over "under", and the clock runs in every frame.
    let page = |said: &str| {
        format!(
            "<body style='margin:0;background:#000'><canvas id=c width=320 height=180 style='display:block'></canvas>
             <script>const g = c.getContext('2d'), only = '{said}';
             const say = (text, x, y, ink) => {{
               const draw = () => {{ g.fillStyle = ink; g.fillText(text, x, y); }};
               if (!only || only === text) stage.says(text, draw); else draw();
             }};
             stage.draw(t => {{
               g.reset(); g.font = '700 30px sans-serif'; g.textBaseline = 'top';
               say('one', 10, 10, '#fff'); say('two', 110, 10, '#999'); say('three', 210, 10, '#555');
               say('four', 10, 50, '#f00'); say('five', 110, 50, '#00f'); say('six', 210, 50, '#ff0');
               say('under', 10, 100, '#fff'); say('on', 20, 104, '#e33');
               say((t * 30).toFixed(0).padStart(2, '0') + ' s', 210, 130, '#fff');
             }})</script>"
        )
    };
    let (stage, _folder) = stage("many", &page(""));
    let all = check(&stage, "index.html", 0.2, None, |_, _, _| {}).unwrap().text;
    let texts: Vec<&str> = all.iter().map(|t| t.text.as_str()).collect();
    let words = ["one", "two", "three", "four", "five", "six", "under", "on"];
    assert_eq!(texts[..8], words);
    let clock = &all[8..];
    assert_eq!(clock.len(), 1, "one clock, not one for every frame");
    assert_eq!((clock[0].numbers, all[0].numbers), (stage.frames, 0));
    assert_eq!(clock[0].samples.len(), all[0].samples.len());
    for text in &all[2..8] {
        std::fs::write(stage.dir.join("index.html"), page(&text.text)).unwrap();
        let alone = &check(&stage, "index.html", 0.2, None, |_, _, _| {}).unwrap().text[0];
        assert_eq!(alone.area, text.area, "{}", text.text);
        let contrast = |t: &open_captions_stage::check::Text| t.samples[0].contrast;
        assert_eq!(contrast(alone), contrast(text), "{}", text.text);
    }
}

#[test]
fn check_knows_what_waits_to_be_said() {
    let (mut stage, _folder) = stage(
        "waiting",
        "<style>body { margin: 0; background: #000; font: 700 30px sans-serif; } p { margin: 0; }</style>
         <p id=a>one more</p><p id=b>the other one</p><p>Unsaid title</p><p id=c></p>
         <script>stage.draw((t) => {
           a.style.color = t >= .1 ? '#fff' : '#333';
           b.style.color = t >= .3 ? '#fff' : '#333';
           c.textContent = t < .3 ? 'one' : 'one the';
         })</script>",
    );
    let said = [
        (0.1, "One"),
        (0.2, "more,"),
        (0.3, "the"),
        (0.35, "other"),
        (0.4, "one."),
    ];
    stage.words = said
        .map(|(start, text)| Word {
            text: text.into(),
            start,
            end: start + 0.05,
        })
        .into();
    let found = check(&stage, "index.html", 0.05, None, |_, _, _| {}).unwrap();
    let of = |says: &str| found.text.iter().find(|t| t.text == says).unwrap();
    for (says, said) in [
        ("one more", 0.1),
        ("the other one", 0.3),
        ("Unsaid title", 0.0),
    ] {
        for sample in &of(says).samples {
            assert_eq!(sample.waiting, sample.time < said, "{says} {}", sample.time);
            if says != "Unsaid title" {
                assert_eq!(sample.contrast.unwrap().0 < 3.0, sample.waiting, "{says}");
            }
        }
    }
}

#[test]
fn check_takes_a_typed_line_for_one() {
    let (stage, _folder) = blank(
        "typed",
        "<body style='margin:0;background:#000'><canvas id=c width=320 height=180 style='display:block'></canvas>
         <script>const g = c.getContext('2d'), n = () => stage.frame;
         stage.draw(() => {
           g.reset(); g.font = '20px sans-serif'; g.fillStyle = '#fff';
           const say = (text, y) => stage.says(text, () => g.fillText(text, 9, y));
           say('Send it to Ada at 9.30'.slice(0, n() * 2) + (n() % 4 < 2 ? '|' : ''), 40);
           say('Send it now'.slice(0, n()), 80);
           say(`undefined ${n() + 10}`, 120);
         })</script>",
    );
    let found = check(&stage, "index.html", 0.1, None, |_, _, _| {}).unwrap();
    let texts: Vec<(&str, u32)> = found.text.iter().map(|t| (t.text.as_str(), t.numbers)).collect();
    let [ada, missing, now] = texts[..] else {
        panic!("{texts:?}");
    };
    assert_eq!(ada.0.trim_end_matches('|'), "Send it to Ada at 9.30");
    assert_eq!((now.0, missing.1), ("Send it now", 15));
    let slips: Vec<_> = found.notes.iter().filter(|n| n.contains("missing")).collect();
    assert_eq!(slips.len(), 1, "{:?}", found.notes);
}

#[test]
fn check_measures_text_built_anew_in_every_frame() {
    let page = |draw: &str| {
        format!(
            "<body style='margin:0;background:#000;color:#fff;font:700 40px sans-serif'><div id=a></div>
             <canvas id=c width=320 height=90 style='position:absolute;top:90px;left:0'></canvas>
             <script>const g = c.getContext('2d');
             stage.draw(() => {{ g.reset(); {draw}
               const p = document.createElement('p'); p.style.margin = 0; p.textContent = 'fresh'; a.replaceChildren(p); }})</script>"
        )
    };
    let (stage, _folder) = stage("anew", &page(""));
    let drawn = "g.fillStyle = '#fff'; g.font = '30px sans-serif'; stage.says('ink', () => g.fillText('ink', 20, 50));";
    for draw in ["", drawn] {
        std::fs::write(stage.dir.join("index.html"), page(draw)).unwrap();
        let found = check(&stage, "index.html", 0.2, None, |_, _, _| {}).unwrap();
        let fresh = &found.text[0];
        assert_eq!(fresh.text, "fresh");
        for sample in &fresh.samples {
            assert!(sample.letters.as_ref().unwrap().visible > 0.99);
        }
    }
}

#[test]
fn check_counts_flashes() {
    let page = |size: u32| {
        format!(
            "<body style='margin:0;background:#000'><i style='position:absolute;width:{size}px;height:{size}px'></i>
             <script>const box = document.querySelector('i');
             stage.draw(t => {{ box.style.background = Math.round(t * 30) % 2 ? '#fff' : '#000'; }})</script>"
        )
    };
    let (stage, folder) = stage("flash", &page(100));
    let large = check(&stage, "index.html", 0.2, None, |_, _, _| {}).unwrap().flashes;
    assert_eq!((large.most, large.over.len()), (7, 1));
    assert!(large.over[0].to < stage.duration());
    std::fs::write(stage.dir.join("index.html"), page(20)).unwrap();
    let little = check(&stage, "index.html", 0.2, None, |_, _, _| {}).unwrap().flashes;
    assert_eq!((little.most, little.over.len()), (0, 0));

    // A finished film has them as they came out.
    std::fs::write(stage.dir.join("index.html"), page(100)).unwrap();
    let out = folder.0.join("out.mp4");
    let quality = Quality::Fast;
    render(&stage, "index.html", 0..stage.frames, &out, Shutter::OFF, quality, |_| ()).unwrap();
    let film = check::flashes(&out).unwrap();
    assert_eq!((film.most, film.over.len()), (7, 1));

    // So a check that has the film draws only what it measures.
    std::fs::write(stage.dir.join("index.html"), page(20) + "<p>Hi").unwrap();
    let mut drawn = Vec::new();
    let found = check(&stage, "index.html", 0.2, Some(&out), |work, n, all| drawn.push((work, n, all))).unwrap();
    assert_eq!((found.flashes.most, found.text[0].samples.len()), (7, 3));
    let read = (1..=stage.frames).map(|n| (Work::Read, n, stage.frames));
    let all: Vec<_> = read.chain((1..=3).map(|n| (Work::Draw, n, 3))).collect();
    assert_eq!(drawn, all, "nobody is left waiting in either part");
    assert!(found.notes.iter().any(|n| n.contains("older than the page")), "{:?}", found.notes);
    let part = 0..stage.frames / 2;
    render(&stage, "index.html", part, &out, Shutter::OFF, quality, |_| ()).unwrap();
    let told = check(&stage, "index.html", 0.2, Some(&out), |_, _, _| {}).err().unwrap();
    assert!(told.contains("no film of all of it"), "{told}");
}

#[test]
fn check_reads_pages_that_look_at_their_own_pictures() {
    let page = |fine: &str| {
        format!(
            "<canvas id=c width=64 height=64></canvas><script>const g = c.getContext('2d');
             stage.draw(t => {{
               g.fillStyle = '#ff0000'; g.fillRect(0, 0, 64, 64);
               const [r, green] = g.getImageData(9, 9, 1, 1).data;
               if (!({fine})) throw new Error('a black frame');
               g.fillStyle = '#ffffff';
               stage.says('at ' + stage.frame, () => g.fillText('at ' + stage.frame, 9, 30));
             }})</script>"
        )
    };
    let (stage, _folder) = blank("own", &page("r > 9"));
    for fine in ["r > 9", "r > 9 && green < 9"] {
        std::fs::write(stage.dir.join("index.html"), page(fine)).unwrap();
        let found = check(&stage, "index.html", 0.2, None, |_, _, _| {}).unwrap();
        assert_eq!((found.text.len(), found.text[0].numbers), (1, 15), "{fine}");
        assert!(found.text[0].samples[1].contrast.is_some());
    }
}

#[test]
fn check_stops_at_a_broken_page() {
    let (stage, _folder) = blank("broken", "<p>Hello</p><script>stage.draw(t => { )</script>");
    let told = check(&stage, "index.html", 0.2, None, |_, _, _| {}).err().unwrap();
    assert!(told.contains("broken") && told.contains("SyntaxError"), "{told}");
}

#[test]
fn check_lists_what_the_page_only_tells() {
    let (stage, _folder) = blank(
        "told",
        "<script>stage.draw(t => {
           if (t >= .2) stage.says('Four logos');
           if (t >= .1 && t < .3) stage.says('hi');
           stage.says('Four times now'.slice(0, stage.frame));
         })</script>",
    );
    let found = check(&stage, "index.html", 0.2, None, |_, _, _| {}).unwrap();
    // What is spoken is with the words.
    let told = |text: &str, from: f64| (text.to_string(), from, 0.5);
    assert_eq!(found.told, [told("Four times now", 1.0 / 30.0), told("Four logos", 0.2)]);
    assert_eq!(found.words[0].seen, Some((0.1, 0.3)));
}

#[test]
fn check_knows_the_fonts_after_the_graphics_card_went() {
    let page = greedy("++drawn === 8") + "<p id=late style='position:absolute;top:9px;font:30px Arial'>Late</p>
        <script>stage.draw(t => { late.hidden = t < .32; })</script>";
    let (stage, _folder) = blank("lost-fonts", &page);
    let found = check(&stage, "index.html", 0.2, None, |_, _, _| {}).unwrap();
    assert_eq!(found.text[0].fonts, ["Arial"]);
}

#[test]
fn shaders_get_pictures_the_right_way_up() {
    let page = |code: &str, give: &str| {
        format!(
            "<body style='margin:0'><canvas id=c width=320 height=180 style='display:block'></canvas>
             <script>const paint = stage.shader(c, `{code}`);
             stage.draw(t => paint({{plate: stage.image('plate'), {give}}}))</script>"
        )
    };
    let code = "uniform sampler2D plate; uniform vec3 tint; uniform float fade[2];
        void main() { colour = vec4(texture(plate, at).rgb * tint * fade[1], 1); }";
    let (stage, _folder) = stage("shader", &page(code, "tint: [1, 1, 1], fade: [0, 1]"));
    let mut page_ = Page::open(&stage, "index.html").unwrap();
    for frame in [2, 7] {
        let shot = page_.frame(frame, Shutter::OFF).unwrap();
        assert_eq!(shot, plate(&stage, frame));
    }
    assert_eq!(page_.faults(), Vec::<String>::new());

    let write = |text: String| std::fs::write(stage.dir.join("index.html"), text).unwrap();
    write(page(code, "tnt: 1"));
    let mut page_ = Page::open(&stage, "index.html").unwrap();
    let error = page_.frame(0, Shutter::OFF).unwrap_err();
    assert!(error.contains("no uniform \"tnt\""), "{error}");

    write(page("void main() {\n colour = nope; }", ""));
    let mut page_ = Page::open(&stage, "index.html").unwrap();
    let _ = page_.frame(0, Shutter::OFF);
    let faults = page_.faults().join("\n");
    assert!(
        faults.contains("0:2: 'nope'") && faults.contains("line 2: colour = nope;"),
        "{faults}"
    );
}

#[test]
fn few_rays_come_out_clean_and_edges_stay() {
    // Squares, dark and pale, under a light that every ray finds as bright as chance has it.
    let (stage, _folder) = stage(
        "rays",
        "<body style='margin:0'><canvas id=c width=320 height=180 style='display:block'></canvas>
         <script>const film = stage.rays(c, `uniform float power;
           void ray() {
             vec2 q = floor(at * vec2(8, 4)); light = vec3(chance() * power);
             paint = vec3(mod(q.x + q.y, 2.) < .5 ? .8 : .2); far = 1.; facing = vec3(0, 0, 1);
           }
           vec3 finish(vec3 seen) { return seen; }`);
         stage.draw(() => film({ power: 2 }))</script>",
    );
    let mut page = Page::open(&stage, "index.html").unwrap();
    let shot = page.frame(3, Shutter::OFF).unwrap();
    assert_eq!(page.faults(), Vec::<String>::new());
    let mut off = 0.0;
    for (x, y, pixel) in shot.enumerate_pixels() {
        let pale = (x / 40 + y / 45) % 2 == 0;
        let should = if pale { 204.0 } else { 51.0 };
        let far = (f64::from(pixel.0[1]) - should).abs();
        assert!(far < 70.0, "{x},{y}: {pixel:?}");
        off += far / f64::from(shot.width() * shot.height());
    }
    // Four rays alone are about 30 off.
    assert!(off < 8.0, "{off} off on average");
}

#[test]
fn rays_know_which_they_are_and_strips_leave_no_seam() {
    // Every ray counts itself, so a point that all 16 saw is brighter than one of 4.
    let (stage, _folder) = stage(
        "strips",
        "<body style='margin:0'><canvas id=c width=320 height=180 style='display:block'></canvas>
         <script>const film = stage.rays(c, `void ray() {
             light = vec3(0); far = at.x < .5 ? 1. : 1. + float(stage_ray);
             glow = vec3(float(stage_ray) / 16.);
           }
           vec3 finish(vec3 seen) { return seen; }`);
         stage.draw(() => film())</script>",
    );
    let mut page = Page::open(&stage, "index.html").unwrap();
    // The first picture comes in many strips, the later ones in few.
    for frame in [0, 1, 2] {
        let shot = page.frame(frame, Shutter::OFF).unwrap();
        for (x, y, pixel) in shot.enumerate_pixels() {
            let should = if x < 160 { 24 } else { 120 };
            if x.abs_diff(160) > 16 {
                assert!(pixel.0[1].abs_diff(should) < 3, "{frame}: {x},{y} {pixel:?}");
            }
        }
    }
    assert_eq!(page.faults(), Vec::<String>::new());
}

#[test]
fn a_moment_always_looks_the_same() {
    // CSS, a clock-reading loop and random numbers, seen in two orders.
    let (stage, _folder) = stage(
        "same",
        "<body style='background:#000'>
         <style>i{position:absolute;width:20px;height:20px;background:red;animation:m .3s .1s both}
         @keyframes m{to{transform:translateX(200px)}}</style><i></i>
         <canvas id=c width=320 height=100></canvas><script>
         const y = Math.random() * 50, g = c.getContext('2d');
         g.fillStyle = 'lime';
         requestAnimationFrame(function loop() {
           g.clearRect(0, 0, 320, 100);
           g.fillRect(performance.now() / 5, y, 20, 20);
           g.fillRect(Math.random() * 300, 80, 4, 20);
           requestAnimationFrame(loop);
         });</script>",
    );
    let mut page = Page::open(&stage, "index.html").unwrap();
    let forward: Vec<_> = [2, 6, 12]
        .map(|f| page.frame(f, Shutter::OFF).unwrap())
        .into();
    assert_ne!(forward[0], forward[1]);
    let mut page = Page::open(&stage, "index.html").unwrap();
    let back: Vec<_> = [12, 6, 2]
        .map(|f| page.frame(f, Shutter::OFF).unwrap())
        .into();
    assert!(forward.iter().eq(back.iter().rev()));
}

#[test]
fn scenes_have_a_clock_of_their_own() {
    // The word "hi" is said at frame 3; the scene starts there and ends at frame 9.
    let (stage, _folder) = stage(
        "scenes",
        "<body style='margin:0; background:#000'>
         <style>i { position: absolute; width: 10px; height: 10px; background: #fff }
           #css { top: 40px; animation: go .1s linear both } @keyframes go { to { translate: 100px } }
           #time { top: 80px; left: calc(var(--time) * 1000px) }</style>
         <div data-scene=word><i id=css></i><i id=time></i></div>
         <i id=js style='top:120px; visibility:hidden'></i><i id=in style='top:160px; visibility:hidden'></i>
         <script>
           const $ = (id) => document.getElementById(id);
           const word = stage.scene('word', stage.cue('Hi!'), .3);
           const show = (id, x) => Object.assign($(id).style, { visibility: 'visible', left: x + 'px' });
           stage.draw(() => { for (const id of ['js', 'in']) $(id).style.visibility = 'hidden'; });
           stage.scene('js', .1, .3, (t, p) => show('js', stage.keys(t, [[0, 0], [.1, 100, 'linear']]) + p * 100));
           word.scene('in', .1, 9, (t) => show('in', t * 1000));
         </script>",
    );
    let mut page = Page::open(&stage, "index.html").unwrap();
    let mut lefts = |frame| {
        let shot = page.frame(frame, Shutter::OFF).unwrap();
        [45, 85, 125, 165].map(|y| (0..320).find(|x| shot.get_pixel(*x, y).0[0] > 200))
    };
    // Out of order, as a render draws them.
    assert_eq!(lefts(9), [None; 4]);
    assert_eq!(lefts(6), [Some(100), Some(100), Some(150), Some(0)]);
    assert_eq!(lefts(2), [None; 4]);
    assert_eq!(lefts(3), [Some(0), Some(0), Some(0), None]);
    assert_eq!(page.faults(), Vec::<String>::new());
}

#[test]
fn keys_mix_numbers_lists_objects_and_colours() {
    let (stage, _folder) = stage(
        "keys",
        "<body><script>
           const { keys } = stage, got = [
             keys(-1, [[0, 5], [1, 9]]), keys(2, [[0, 5], [1, 9]]), keys(.5, [[0, 0], [1, 10]]),
             keys(.5, [[0, 0], [1, 10, 'steps(1)']]), keys(1, [[0, 0], [1, 10, 'steps(1)']]),
             keys(.5, [[0, 0], [1, 10, (x) => x * x]]),
             keys(.5, [[0, [0, { x: 2, y: 4 }]], [1, [10, { x: 4, y: 8 }], 'linear']]),
             keys(.5, [[0, 'red'], [1, 'blue', 'linear']]),
             keys(.5, [[0, 0], [1, 1, 'cubic-bezier(.3, 2, .6, 1)']]) > 1,
           ];
           const want = [5, 9, 5, 0, 10, 2.5, [5, { x: 3, y: 6 }], 'color-mix(in oklab, red, blue 50%)', true];
           if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(JSON.stringify(got));
         </script>",
    );
    let mut page = Page::open(&stage, "index.html").unwrap();
    page.frame(0, Shutter::OFF).unwrap();
    assert_eq!(page.faults(), Vec::<String>::new());
}

#[test]
fn slips_in_the_timeline_are_told() {
    for (page, told) in [
        (
            "<script>stage.words[0].text = 'ha'; stage.cue('ha'); stage.cue('hi')</script>",
            "nobody says \"hi\"",
        ),
        (
            "<script>stage.cue('hi', .2)</script>",
            "nobody says \"hi\" from 0.20 s on",
        ),
        (
            "<script>stage.scene('a', .3, .1)</script>",
            "scene \"a\" has no length",
        ),
        (
            "<p data-scene=b></p><script>stage.scene('a', 0, 1)</script>",
            "no scene \"b\": this page has a",
        ),
        (
            "<script>stage.draw(() => stage.scene('a', 0, 1))</script>",
            "scene \"a\" comes too late",
        ),
    ] {
        let (stage, _folder) = stage("slips", page);
        let mut page = Page::open(&stage, "index.html").unwrap();
        let mut said = page.frame(0, Shutter::OFF).err().unwrap_or_default();
        said += &page.faults().join("\n");
        assert!(said.contains(told), "{told}: {said}");
    }
}

/// A scene that starts at a frame's time is on in that frame.
#[test]
fn a_frame_has_the_same_time_everywhere() {
    let folder = Folder(
        std::env::temp_dir().join(format!("open-captions-test-{}-times", std::process::id())),
    );
    let stage = Stage::blank(&folder.0, (32, 18), 1.0, "24", &[]).unwrap();
    let page = "<body style='margin:0'><script>stage.draw(t => {
        document.body.style.background = t >= Math.round(t * 24) / 24 ? '#fff' : '#000';
    })</script>";
    std::fs::write(stage.dir.join("index.html"), page).unwrap();
    let mut page = Page::open(&stage, "index.html").unwrap();
    let late = |frame: &u32| page.frame(*frame, Shutter::OFF).unwrap().get_pixel(9, 9).0[0] < 250;
    let late: Vec<u32> = (0..24).filter(late).collect();
    assert_eq!(late, [0; 0], "these frames are drawn a moment too early");
}

#[test]
fn the_shutter_blurs_what_moves() {
    let (stage, _folder) = stage(
        "blur",
        "<body style='margin:0;background:#000'><i id=i style='position:absolute;width:10px;height:180px;background:#fff'></i>
         <script>stage.draw(t => i.style.left = t * 1200 + 'px')</script>",
    );
    let mut page = Page::open(&stage, "index.html").unwrap();
    let crisp = page.frame(3, Shutter::OFF).unwrap();
    let soft = page.frame(3, BLUR).unwrap();
    let lit = |i: &image::RgbImage| (0..320).filter(|x| i.get_pixel(*x, 90).0[0] > 0).count();
    assert_eq!(lit(&crisp), 10);
    assert!(lit(&soft) > 40, "only {} columns lit", lit(&soft));
}

#[test]
fn the_page_stays_in_its_folder() {
    let (stage, folder) = stage(
        "sealed",
        "<script>
         window.got = [];
         stage.draw(async () => {
           for (const url of ['https://example.com/x', '/..%2fsecret.txt', '/link.txt'])
             await fetch(url).then(r => r.ok && got.push(url), () => {});
           if (got.length) throw new Error('reached ' + got);
         });</script>",
    );
    std::fs::write(folder.0.join("secret.txt"), "secret").unwrap();
    #[cfg(unix)]
    std::os::unix::fs::symlink(folder.0.join("secret.txt"), stage.dir.join("link.txt")).unwrap();
    let mut page = Page::open(&stage, "index.html").unwrap();
    page.frame(0, Shutter::OFF).unwrap();
    let faults = page.faults();
    assert!(
        faults
            .iter()
            .any(|f| f.starts_with("blocked https://example.com/x")),
        "{faults:?}"
    );
}

#[test]
fn mistakes_reach_the_author() {
    let (stage, _folder) = stage(
        "wrong",
        "<img src=nope.png><canvas data-layer=ghost></canvas><script>missing()</script>",
    );
    let mut page = Page::open(&stage, "index.html").unwrap();
    let error = page.frame(0, Shutter::OFF).unwrap_err();
    assert!(
        error.contains("no layer \"ghost\": this stage has plate"),
        "{error}"
    );
    let faults = page.faults().join("\n");
    assert!(faults.contains("missing file: /nope.png"), "{faults}");
    assert!(faults.contains("missing is not defined"), "{faults}");

    // Pictures of a page whose script stopped would show what nobody meant.
    std::fs::write(stage.dir.join("index.html"), "<p>Hi</p><script>missing()</script>").unwrap();
    let told = open_captions_stage::page::frames(&stage, "index.html", &[3], Shutter::OFF, |_, _| {
        panic!("drawn all the same")
    });
    let told = told.unwrap_err();
    assert!(told.contains("broken") && told.contains("missing is not defined"), "{told}");
}

#[test]
fn a_stage_keeps_its_page() {
    let (stage, folder) = stage("kept", "mine");
    let again = |size| {
        let clip = folder.0.join("clip.mp4");
        let made = Stage::create(&clip, &stage.dir, 0.1, Some(0.4), &[], size).unwrap();
        (made.width, made.height)
    };
    let own = again(None);
    assert_eq!(own, stage.footage);
    // A size that was asked for stays until there is another.
    assert_eq!([again(Some((90, 160))), again(None), again(Some(own))], [(90, 160), (90, 160), own]);
    assert_eq!(
        std::fs::read_to_string(stage.dir.join("index.html")).unwrap(),
        "mine"
    );
    let again = Stage::open(Path::new(&stage.dir)).unwrap();
    assert_eq!(
        (again.frames, again.layers()),
        (9, vec!["plate".to_string()])
    );
}

#[test]
fn a_render_from_elsewhere_is_a_layer() {
    let (stage, folder) = blank(
        "layer",
        "<body style='margin:0; background:#00f'><canvas data-layer=robot></canvas>
         <script>stage.draw(() => {})</script>",
    );
    // Five frames of a red square on nothing, numbered from 1 as Blender does.
    let made = folder.0.join("made");
    std::fs::create_dir_all(&made).unwrap();
    let mut square = image::RgbaImage::new(320, 180);
    for (x, y, p) in square.enumerate_pixels_mut() {
        if x < 100 && y < 100 {
            *p = image::Rgba([255, 0, 0, 255]);
        }
    }
    for n in 1..=5 {
        square.save(made.join(format!("robot_{n:04}.png"))).unwrap();
    }
    let video = folder.0.join("made.mov");
    let status = Command::new("ffmpeg")
        .args(["-v", "error", "-framerate", "30", "-i"])
        .arg(made.join("robot_%04d.png"))
        .args(["-c:v", "prores_ks", "-profile:v", "4444", "-pix_fmt", "yuva444p10le"])
        .args(["-vf", "scale=out_color_matrix=bt709", "-colorspace", "bt709"])
        .arg(&video)
        .status()
        .unwrap();
    assert!(status.success());
    let (red, blue) = ([255, 0, 0], [0, 0, 255]);
    for render in [&made, &video] {
        let brought = bring(&stage, "robot", render, 0.1).unwrap();
        assert_eq!(brought, Brought { first: 3, end: 8, left_over: 0, clear: true });
        let mut page = Page::open(&stage, "index.html").unwrap();
        let mut at = |frame, x| page.frame(frame, Shutter::OFF).unwrap().get_pixel(x, 50).0;
        let near = |seen: [u8; 3], told: [u8; 3]| {
            assert!(seen.iter().zip(told).all(|(a, b)| a.abs_diff(b) < 6), "{seen:?} {told:?}");
        };
        near(at(2, 50), blue);
        near(at(3, 50), red);
        near(at(7, 50), red);
        near(at(7, 200), blue);
        near(at(8, 50), blue);
    }
    let late = bring(&stage, "robot", &made, 0.4).unwrap();
    assert_eq!((late.end, late.left_over), (15, 2));

    // What cannot be brought in leaves the layer as it was.
    std::fs::remove_file(made.join("robot_0003.png")).unwrap();
    assert!(bring(&stage, "robot", &made, 0.0).unwrap_err().contains("each frame needs one"));
    let small = folder.0.join("small");
    std::fs::create_dir_all(&small).unwrap();
    image::RgbaImage::new(32, 18).save(small.join("1.png")).unwrap();
    assert!(bring(&stage, "robot", &small, 0.0).unwrap_err().contains("320x180"));
    assert!(bring(&stage, "../out", &made, 0.0).is_err());
    assert_eq!(stage.layers(), ["robot"]);
}

#[test]
fn a_stage_needs_no_clip() {
    let (stage, folder) = blank(
        "blank",
        "<body style='margin:0; background:#000'><i style='position:absolute; width:10px; height:180px; background:#fff'></i>
         <script>if (stage.layers.length || stage.duration !== .5 || stage.width !== 320) throw new Error('stage');
         stage.draw(() => document.querySelector('i').style.left = stage.frame * 20 + 'px')</script>",
    );
    let stage = Stage::open(&stage.dir).unwrap();
    assert_eq!((stage.frames, stage.words.len()), (15, 1));
    let mut page = Page::open(&stage, "index.html").unwrap();
    let shot = page.frame(4, Shutter::OFF).unwrap();
    assert_eq!(shot.dimensions(), (320, 180));
    assert_eq!((0..320).find(|x| shot.get_pixel(*x, 90).0[0] > 200), Some(80));
    assert_eq!(page.faults(), Vec::<String>::new());
    assert_eq!(check(&stage, "index.html", 0.2, None, |_, _, _| {}).unwrap().text.len(), 0);

    let out = folder.0.join("out.mp4");
    let sounds = |stage: &Stage, quality| {
        let said = render(stage, "index.html", 0..stage.frames, &out, Shutter::OFF, quality, |_| ());
        assert_eq!(said.unwrap(), Vec::<String>::new());
        let mut count = 0;
        let each = |_, _| {
            count += 1;
            Ok(())
        };
        video::read(&out, 0.0, 9.0, u32::MAX, each).unwrap();
        assert_eq!(count, stage.frames);
        open_captions_stage::hear::Sound::hear(&out, 0.0, 0.5).is_ok()
    };
    assert!(!sounds(&stage, Quality::Fast) && !sounds(&stage, Quality::Best));
    let tone = "<script>stage.score((audio, voice) => {
        voice.connect(audio.destination);
        const tone = audio.createOscillator(); tone.connect(audio.destination); tone.start();
      })</script>";
    std::fs::write(stage.dir.join("index.html"), tone).unwrap();
    assert!(sounds(&stage, Quality::Fast) && sounds(&stage, Quality::Best));

    std::fs::write(stage.dir.join("index.html"), "<canvas data-layer=plate>").unwrap();
    let mut page = Page::open(&stage, "index.html").unwrap();
    let error = page.frame(0, Shutter::OFF).unwrap_err();
    assert!(error.contains("no layer \"plate\": this stage has none"), "{error}");
}

#[test]
fn the_first_page_of_a_stage_without_a_clip_works() {
    let (stage, folder) = blank("first", "");
    std::fs::remove_file(stage.dir.join("index.html")).unwrap();
    for made in [
        Stage::blank(&folder.0, (64, 63), 0.5, "30", &[]),
        Stage::blank(&folder.0, (64, 64), 0.0, "30", &[]),
        Stage::blank(&folder.0, (64, 64), 0.5, "often", &[]),
    ] {
        assert!(made.is_err());
    }
    let stage = Stage::blank(&folder.0, (320, 180), 0.5, "30000/1001", &stage.words).unwrap();
    let style = open_captions::styles::preset("default", 320, 180).unwrap();
    let style = open_captions::styles::Style { bottom: 40, ..style };
    for look in [None, Some(open_captions_stage::captions::page(&style).unwrap())] {
        if let Some(page) = look {
            stage.give_page(&page).unwrap();
        }
        let mut page = Page::open(&stage, "index.html").unwrap();
        let [before, said] = [0, 7].map(|frame| page.frame(frame, Shutter::OFF).unwrap());
        assert!(before.pixels().all(|p| p.0 == before.get_pixel(0, 0).0));
        assert!(before != said, "the word does not show");
        assert_eq!(page.faults(), Vec::<String>::new());
    }
}

#[test]
fn check_measures_what_can_be_seen() {
    let (stage, _folder) = stage(
        "check",
        "<body style='margin:0;background:#000;color:#fff;font:700 40px sans-serif'>
         <style>div{position:absolute;white-space:nowrap} .late{animation:on .1s .2s steps(1) both}
         @keyframes on{from{visibility:hidden}}</style>
         <div style='left:10px;top:10px'><b class=late>h</b><b class=late>i</b></div>
         <div style='left:10px;top:70px;opacity:.5'>half</div>
         <div style='left:290px;top:120px'>edge</div>
         <div style='left:150px;top:70px'>cover</div>
         <div style='left:200px;top:60px;width:200px;height:60px;background:#000'></div>
         <div style='left:150px;top:10px;font-family:Nowhere,sans-serif;color:#222'>dim</div>",
    );
    let found = check(&stage, "index.html", 0.1, None, |_, _, _| {}).unwrap();
    let text = |name: &str| found.text.iter().find(|t| t.text == name).unwrap();
    let last = |name: &str| text(name).samples.last().unwrap();
    let letters = |name: &str| last(name).letters.as_ref().unwrap();
    assert!(
        (text("hi").start - 0.3).abs() < 0.02,
        "{}",
        text("hi").start
    );
    assert!(letters("hi").visible > 0.99);
    assert!(last("hi").contrast.unwrap().0 > 15.0);
    assert!((letters("half").opacity - 0.5).abs() < 0.02);
    assert!(letters("edge").off_screen > 0.5);
    let cover = letters("cover").visible;
    assert!((0.2..0.8).contains(&cover), "{cover}");
    assert!(last("dim").contrast.unwrap().0 < 2.0);
    assert_eq!(text("dim").missing, ["Nowhere"]);
    assert!(text("hi").missing.is_empty());
    let word = &found.words[0];
    assert!((word.seen.unwrap().0 - 0.3).abs() < 0.02);
}

#[test]
fn check_tells_what_someone_may_miss() {
    let page = |more: &str| {
        format!(
            "<body style='margin:0;background:#123;color:#fff;font:700 24px sans-serif'>
             <style>p{{position:absolute;margin:0;white-space:nowrap}}</style>
             <p id=a style='top:10px'>All your orders in one quiet place</p>
             <p id=b style='top:50px'>This one stays for a while</p>
             <p id=c style='top:90px;font-size:3px'>Terms and conditions apply</p>
             <p id=d style='top:130px'>7</p><canvas id=e width=320 height=40 style='position:absolute;top:140px'></canvas>
             <script>stage.draw(t => {{
               const pen = e.getContext('2d'), typed = 'Typed by hand'.slice(0, Math.round((t - .8) * 10));
               pen.clearRect(0, 0, 320, 40);
               pen.fillStyle = '#fff';
               pen.font = '700 24px sans-serif';
               if (typed && t >= .8 && t < 3) stage.says(typed, () => pen.fillText(typed, 4, 28));
               a.hidden = !(t >= .4 && t < .8);
               b.hidden = !(t >= .8 && t < 3);
               c.hidden = !(t >= .8);
               d.hidden = !(t >= .4 && t < 1);
               d.textContent = String(Math.round(t * 1000));
             }}); {more}</script>"
        )
    };
    let folder = Folder(
        std::env::temp_dir().join(format!("open-captions-test-{}-missed", std::process::id())),
    );
    let stage = Stage::blank(&folder.0, (320, 180), 7.0, "10", &[]).unwrap();
    std::fs::write(stage.dir.join("index.html"), page("")).unwrap();
    let missed = check(&stage, "index.html", 0.2, None, |_, _, _| {}).unwrap().missed;
    let texts = |lines: &[open_captions_stage::viewer::Line]| -> Vec<String> {
        lines.iter().map(|l| l.text.clone()).collect()
    };
    assert_eq!(texts(&missed.brief), ["All your orders in one quiet place"]);
    assert!((missed.brief[0].to - missed.brief[0].from - 0.4).abs() < 0.01);
    assert_eq!(texts(&missed.small), ["Terms and conditions apply"]);
    assert!((5.5..7.5).contains(&missed.small[0].points), "{}", missed.small[0].points);
    assert_eq!(missed.still, [(3.0, 7.0)]);
    assert_eq!(missed.empty, Some(0.4));
    assert!(missed.silent);

    // A page that sounds, and says aloud what it shows.
    let heard = "stage.score((audio) => { const o = audio.createOscillator(); o.connect(audio.destination); o.start(); });";
    std::fs::write(stage.dir.join("index.html"), page(heard)).unwrap();
    let words = "All your orders in one quiet place".split(' ').enumerate();
    let words: Vec<Word> = words
        .map(|(n, w)| Word::new(w, 0.4 + n as f64 * 0.05, 0.45 + n as f64 * 0.05).unwrap())
        .collect();
    let stage = Stage::blank(&folder.0, (320, 180), 2.5, "10", &words).unwrap();
    let missed = check(&stage, "index.html", 0.2, None, |_, _, _| {}).unwrap().missed;
    assert!(missed.brief.is_empty() && missed.still.is_empty() && !missed.silent);
}

#[test]
fn render_keeps_the_frames_in_order() {
    let (stage, folder) = stage(
        "render",
        "<body style='margin:0'><canvas data-layer=plate style='display:block'>",
    );
    let out = folder.0.join("out.mp4");
    let mut told = Vec::new();
    render(
        &stage,
        "index.html",
        0..stage.frames,
        &out,
        Shutter::OFF,
        Quality::Best,
        |n| told.push(n),
    )
    .unwrap();
    assert!(told.is_sorted() && told.last() == Some(&stage.frames), "{told:?}");
    let mut count = 0;
    video::read(&out, 0.0, 9.0, u32::MAX, |n, shot| {
        // Each frame is nearest to its own source frame.
        let off = |m: u32| -> u64 {
            let source = plate(&stage, m);
            let pairs = shot.as_raw().iter().zip(source.as_raw());
            pairs.map(|(a, b)| u64::from(a.abs_diff(*b))).sum()
        };
        assert_eq!((0..stage.frames).min_by_key(|m| off(*m)), Some(n));
        count += 1;
        Ok(())
    })
    .unwrap();
    assert_eq!(count, stage.frames);
}

#[test]
fn a_silent_film_does_not_ask_for_the_sound() {
    let page = "<i>hi</i><script>stage.score(() => { throw new Error('no such note'); })</script>";
    let (stage, folder) = stage("silent", page);
    let stage = Stage { silent: true, ..stage };
    let out = folder.0.join("out.mp4");
    for quality in [Quality::Fast, Quality::Best] {
        render(&stage, "index.html", 0..3, &out, Shutter::OFF, quality, |_| ()).unwrap();
        assert!(open_captions_stage::hear::Sound::hear(&out, 0.0, 0.1).is_err());
    }
}

#[test]
fn a_part_is_the_same_as_in_the_whole() {
    // By the video chip, by ffmpeg, and over footage that is not in the page.
    let bar = "<body style='margin:0;background:#000'><i style='position:absolute;height:180px;background:#fff'></i>
        <script>stage.draw(t => { document.querySelector('i').style.width = t * 600 + 'px' });
        stage.score((audio) => { const o = audio.createOscillator(); o.connect(audio.destination); o.start(.3); })</script>";
    let under = format!("{bar}<canvas data-layer=plate data-under style='position:absolute;z-index:-1'></canvas>")
        .replace("background:#000", "");
    for (name, page, quality) in [
        ("part-fast", bar, Quality::Fast),
        ("part-best", bar, Quality::Best),
        ("part-under", &under, Quality::Fast),
    ] {
        let (stage, folder) = stage(name, page);
        let film = |part: std::ops::Range<u32>| {
            let out = folder.0.join(format!("{}.mp4", part.start));
            let (mut told, mut shots) = (0, Vec::new());
            let count = part.len() as u32;
            let done = |n| told = n;
            let said = render(&stage, "index.html", part, &out, Shutter::OFF, quality, done);
            assert_eq!((said, told), (Ok(Vec::new()), count), "{name}");
            video::read(&out, 0.0, 9.0, u32::MAX, |_, shot| {
                shots.push(shot);
                Ok(())
            })
            .unwrap();
            let heard = open_captions_stage::hear::Sound::hear(&out, 0.0, 0.5).unwrap();
            (shots, heard)
        };
        let (whole, _) = film(0..stage.frames);
        let (part, heard) = film(6..12);
        assert_eq!(part.len(), 6, "{name}");
        for (n, shot) in part.iter().enumerate() {
            let pairs = shot.iter().zip(whole[n + 6].iter());
            let off: u64 = pairs.map(|(a, b)| u64::from(a.abs_diff(*b))).sum();
            assert!(off / (shot.len() as u64) < 4, "{name}: frame {n} is another");
        }
        // The tone begins at .3 s, so .1 s into this part.
        let loud = |t: f64| heard.loud[(t / heard.step) as usize];
        assert!(loud(0.04) < 0.1 && loud(0.16) > 0.5, "{name}: {:?}", heard.loud);
    }
}

/// `Fast` is encoded inside Chrome, `Best` is not.
#[test]
fn a_film_shows_what_the_screen_shows() {
    let bar = "const d = c.getContext('2d'); d.clearRect(0, 0, 320, 180);
        d.fillStyle = '#e33a'; d.fillRect(20 + stage.frame * 16, 40, 40, 90);";
    let pages = [
        ("canvas", String::new(), bar.to_string()),
        (
            "words",
            "<p id=p style='position:absolute; left:9px; top:0; margin:0; color:#fff'>".to_string(),
            format!("{bar} p.textContent = stage.frame === 4 ? 'now' : '';"),
        ),
        // The footage is wanted only later.
        (
            "late",
            String::new(),
            format!("{bar} if (stage.frame === 4) d.drawImage(stage.image('plate'), 0, 0);"),
        ),
        // It is wanted for something that is made once. What that shows of the footage would
        // hang on the frame each Chrome starts at, so it only shows that it was made.
        (
            "once",
            String::new(),
            "if (!window.made) { made = true;
             stage.image('plate');
             const d = c.getContext('2d'); d.fillStyle = '#fff'; d.fillRect(40, 40, 200, 90); }"
                .to_string(),
        ),
        // A canvas that is not in the corner.
        (
            "beside",
            "<canvas id=b width=90 height=70 style='position:absolute; left:120px; top:60px'></canvas>"
                .to_string(),
            "const d = b.getContext('2d'); d.fillStyle = '#3c5'; d.fillRect(0, 0, 90, 70);
             d.fillStyle = '#fff'; d.fillRect(0, stage.frame * 4, 90, 9);"
                .to_string(),
        ),
    ];
    for (name, more, script) in pages {
        let (stage, folder) = stage(
            name,
            &format!(
                "<body style='margin:0; background:#123'>
                 <canvas id=c width=320 height=180 style='display:block'></canvas>{more}
                 <script>stage.draw(() => {{ {script} }})</script>"
            ),
        );
        let films = [Quality::Fast, Quality::Best].map(|quality| {
            let out = folder.0.join("out.mp4");
            let said = render(&stage, "index.html", 0..stage.frames, &out, Shutter::OFF, quality, |_| ());
            assert_eq!(said.unwrap(), Vec::<String>::new(), "{name}");
            let mut shots = Vec::new();
            video::read(&out, 0.0, 9.0, u32::MAX, |_, shot| {
                shots.push(shot);
                Ok(())
            })
            .unwrap();
            shots
        });
        assert_eq!(films[0].len(), stage.frames as usize, "{name}");
        assert_eq!(films[0].len(), films[1].len(), "{name}");
        for (frame, (a, b)) in films[0].iter().zip(&films[1]).enumerate() {
            // Both lose some colour detail, each in its own way.
            let [a, b] = [a, b].map(image::imageops::grayscale);
            let pairs = a.as_raw().iter().zip(b.as_raw());
            let off: u64 = pairs.map(|(a, b)| u64::from(a.abs_diff(*b))).sum();
            let mean = off as f64 / a.len() as f64;
            assert!(mean < 2.0, "{name}, frame {frame}: {mean}");
        }
    }
}

/// Chrome keeps sixteen WebGL contexts and takes the oldest away. `when` it does that here.
fn greedy(when: &str) -> String {
    format!(
        r#"<body style="margin:0;background:#000"><canvas id=c width=320 height=180 style="display:block"></canvas><script>
        const draw = stage.shader(c, "uniform float t; void main() {{ colour = vec4(1. - t * .001, 1, gl_FragCoord.x / 320., 1); }}");
        let drawn = 0;
        stage.draw((t) => {{
          draw({{ t }});
          if ({when}) for (let i = 0; i < 20; i++) document.createElement("canvas").getContext("webgl2").clear(0);
        }});
        </script>"#
    )
}

#[test]
fn a_page_that_loses_the_graphics_card_is_opened_again() {
    let black = |shot: image::RgbImage| shot.pixels().all(|p| p.0 == [0; 3]);
    let (stage, _folder) = stage("lost", &greedy("++drawn === 2"));
    let all: Vec<u32> = (0..stage.frames).collect();
    let mut count = 0;
    open_captions_stage::page::frames(&stage, "index.html", &all, Shutter::OFF, |frame, shot| {
        assert!(!black(shot), "frame {frame} is black");
        count += 1;
        Ok(())
    })
    .unwrap();
    assert_eq!(count, stage.frames);
}

#[test]
fn a_film_that_loses_the_graphics_card_is_not_black() {
    let (stage, folder) = stage("lost-film", &greedy("++drawn === 5"));
    let out = folder.0.join("out.mp4");
    render(
        &stage,
        "index.html",
        0..stage.frames,
        &out,
        Shutter::OFF,
        Quality::Fast,
        |_| (),
    )
    .unwrap();
    let mut count = 0;
    video::read(&out, 0.0, 9.0, u32::MAX, |frame, shot| {
        assert!(
            shot.pixels().any(|p| p.0[1] > 200),
            "frame {frame} is black"
        );
        count += 1;
        Ok(())
    })
    .unwrap();
    assert_eq!(count, stage.frames);
}

/// Black in the frames that `empty` picks, by the frame `n` and how often it was `drawn`.
/// Frame 9 is meant to be black.
fn short_of_memory(empty: &str) -> String {
    format!(
        "<body style='margin:0'><script>const times = {{}};
        stage.draw(t => {{
          const n = Math.round(t * 30), drawn = times[n] = (times[n] ?? 0) + 1;
          document.body.style.background = n === 9 || {empty} ? '#000' : 'linear-gradient(90deg, #0f0, #fff)';
        }})</script>"
    )
}

#[test]
fn a_frame_that_comes_out_empty_is_drawn_again() {
    let (stage, folder) = blank("empty", &short_of_memory("(n === 7 || n === 14) && drawn === 1"));
    let black = |shot: &image::RgbImage| shot.pixels().all(|p| p.0.iter().all(|v| *v < 20));
    let all: Vec<u32> = (0..stage.frames).collect();
    let mut dark = Vec::new();
    open_captions_stage::page::frames(&stage, "index.html", &all, Shutter::OFF, |frame, shot| {
        dark.extend(black(&shot).then_some(frame));
        Ok(())
    })
    .unwrap();
    assert_eq!(dark, [9]);

    let out = folder.0.join("out.mp4");
    let draw = |stage: &Stage| {
        render(stage, "index.html", 0..stage.frames, &out, Shutter::OFF, Quality::Fast, |_| ())
    };
    draw(&stage).unwrap();
    let (mut frame, mut dark) = (0, Vec::new());
    video::read(&out, 0.0, 9.0, u32::MAX, |_, shot| {
        dark.extend(black(&shot).then_some(frame));
        frame += 1;
        Ok(())
    })
    .unwrap();
    assert_eq!((frame, dark), (stage.frames, vec![9]));

    // Every other time: the film never comes out whole.
    std::fs::write(stage.dir.join("index.html"), short_of_memory("n === 7 && drawn % 2")).unwrap();
    assert!(draw(&stage).unwrap_err().contains("frame 7 "));
}

#[test]
fn a_page_that_always_loses_the_graphics_card_is_not_rendered() {
    let (stage, _folder) = stage("greedy", &greedy("true"));
    let told =
        open_captions_stage::page::frames(&stage, "index.html", &[3], Shutter::OFF, |_, _| Ok(()));
    assert!(told.unwrap_err().contains("lost the graphics card"));
}

#[test]
fn a_frame_is_the_same_however_it_is_reached() {
    let folder = Folder(
        std::env::temp_dir().join(format!("open-captions-test-{}-jump", std::process::id())),
    );
    std::fs::create_dir_all(&folder.0).unwrap();
    let clip = folder.0.join("clip.mp4");
    let made = Command::new("ffmpeg")
        .args(["-y", "-v", "error", "-f", "lavfi", "-i"])
        .arg("testsrc2=s=160x90:r=30000/1001:d=6")
        .arg(&clip)
        .status()
        .unwrap();
    assert!(made.success());
    let dir = folder.0.join("stage");
    let stage = Stage::create(&clip, &dir, 0.51, None, &[], None).unwrap();
    let through = Footage::open(&stage).unwrap();
    let all: Vec<_> = (0..stage.frames)
        .map(|n| through.picture(n).unwrap())
        .collect();
    let jumps = Footage::open(&stage).unwrap();
    for n in [100, 3, 150, 101, 60, 0, stage.frames - 1, 20, 99, 61] {
        assert_eq!(jumps.picture(n).unwrap(), all[n as usize], "frame {n}");
    }
    assert!(through.picture(stage.frames + 1).is_err());
}

#[test]
fn every_look_draws_its_words() {
    let (stage, _folder) = stage("looks", "");
    for (name, style) in open_captions::styles::presets(320, 180) {
        // Some looks sit at a fixed height, made for a tall video.
        let style = open_captions::styles::Style {
            bottom: 40,
            ..style
        };
        let page = open_captions_stage::captions::page(&style).unwrap();
        std::fs::write(stage.dir.join("index.html"), page).unwrap();
        let mut page = Page::open(&stage, "index.html").unwrap();
        let mut differs = |frame| page.frame(frame, Shutter::OFF).unwrap() != plate(&stage, frame);
        assert!(!differs(0), "{name} draws before the first word");
        assert!(differs(7), "{name} draws nothing");
        assert_eq!(page.faults(), Vec::<String>::new(), "{name}");
    }
}

#[test]
fn footage_under_the_page_looks_the_same() {
    let pages = [
        // Moves by CSS, then rests, then is gone.
        "<style>i { position: absolute; left: 21px; top: 33px; width: 90px; height: 41px; background: #e33a;
           animation: go .2s .1s both } @keyframes go { to { translate: 80px 9px } }</style><i></i>
         <script>stage.draw(t => document.querySelector('i').style.display = t < .4 ? '' : 'none')</script>",
        "<style>i { position: absolute; width: 40px; height: 40px; background: #3c5;
           left: calc(var(--time) * 400px) }</style><i></i>",
        "<canvas id=c width=320 height=180 style='position:absolute; left:0; top:0'></canvas>
         <script>stage.draw(t => { const d = c.getContext('2d'); d.clearRect(0, 0, 320, 180);
           d.fillStyle = '#fff8'; d.fillRect(t * 300, 50, 60, 60) })</script>",
        // A scene that comes, moves, rests and goes.
        "<style>i { position: absolute; left: 21px; top: 33px; width: 90px; height: 41px; background: #e33a;
           animation: go .1s both } @keyframes go { to { translate: 80px 9px } }</style><i data-scene=a></i>
         <script>stage.scene('a', .1, .4)</script>",
    ];
    for (n, page) in pages.iter().enumerate() {
        let (stage, folder) = stage(&format!("under-{n}"), "");
        let films = ["", "data-under"].map(|under| {
            let page = format!(
                "<body style='margin:0; background: black'>
                 <canvas data-layer=plate {under} style='position:absolute'></canvas>{page}"
            );
            std::fs::write(stage.dir.join("index.html"), page).unwrap();
            let out = folder.0.join("out.mp4");
            let faults = render(
                &stage,
                "index.html",
                0..stage.frames,
                &out,
                Shutter::OFF,
                Quality::Best,
                |_| (),
            );
            assert_eq!(faults.unwrap(), Vec::<String>::new());
            let mut shots = Vec::new();
            video::read(&out, 0.0, 9.0, u32::MAX, |_, shot| {
                shots.push(shot);
                Ok(())
            })
            .unwrap();
            shots
        });
        assert_eq!(films[0].len(), films[1].len());
        for (frame, (a, b)) in films[0].iter().zip(&films[1]).enumerate() {
            let pairs = a.as_raw().iter().zip(b.as_raw());
            let off: u64 = pairs.map(|(a, b)| u64::from(a.abs_diff(*b))).sum();
            let mean = off as f64 / a.len() as f64;
            // Footage that went through the browser lost a little colour detail.
            assert!(mean < 2.5, "page {n}, frame {frame}: {mean}");
        }
    }
}

#[test]
fn footage_under_the_page_must_stay_as_it_is() {
    for (n, page) in [
        "<canvas data-layer=plate data-under style='scale: 1.1'></canvas>",
        "<canvas data-layer=plate data-under></canvas><script>stage.draw(() => stage.image('plate'))</script>",
    ]
    .iter()
    .enumerate()
    {
        let (stage, _folder) = stage(&format!("stay-{n}"), &format!("<body style='margin:0'>{page}"));
        let mut page = Page::open(&stage, "index.html").unwrap();
        let error = page.frame(0, Shutter::OFF).unwrap_err();
        assert!(error.contains("take data-under off"), "{error}");
    }
}

#[test]
fn a_wrong_sound_stops_the_film() {
    let folder = Folder(
        std::env::temp_dir().join(format!("open-captions-test-{}-mute", std::process::id())),
    );
    let stage = Stage::blank(&folder.0, (320, 180), 60.0, "30", &[]).unwrap();
    let page = "<p>hi</p><script>
        stage.draw(() => new Promise((done) => setTimeout(done, 20)));
        stage.score(() => { throw new Error('no such note'); })</script>";
    std::fs::write(stage.dir.join("index.html"), page).unwrap();
    let out = folder.0.join("out.mp4");
    for quality in [Quality::Fast, Quality::Best] {
        let mut told = 0;
        let done = |n| told = n;
        let all = 0..stage.frames;
        let said = render(&stage, "index.html", all, &out, Shutter::OFF, quality, done);
        let said = said.unwrap_err();
        assert!(said.contains("the page's sound") && said.contains("no such note"), "{said}");
        assert!(told < stage.frames / 2, "{told} frames were drawn");
    }
}

#[test]
fn a_page_makes_its_own_sound() {
    let (stage, folder) = stage(
        "score",
        "<canvas data-layer=plate data-under></canvas>
         <style>body { margin: 0 } canvas { display: block; width: 100%; height: 100% }</style>
         <script>stage.score((audio, voice) => {
           if (Math.abs(voice.buffer.duration - stage.duration) > .001) throw new Error('voice');
           const tone = audio.createOscillator(), loud = audio.createGain();
           loud.gain.value = 1.5;
           tone.connect(loud).connect(audio.destination);
           tone.start(stage.cue('hi') + .1);
         })</script>",
    );
    let out = folder.0.join("out.mp4");
    let said = render(
        &stage,
        "index.html",
        0..stage.frames,
        &out,
        Shutter::OFF,
        Quality::Fast,
        |_| {},
    )
    .unwrap();
    assert_eq!(said.len(), 1, "{said:?}");
    assert!(said[0].contains("3.5 dB too loud at 0.2"), "{said:?}");
    let heard = open_captions_stage::hear::Sound::hear(&out, 0.0, 0.5).unwrap();
    let loud = |t: f64| heard.loud[(t / heard.step) as usize];
    assert!(loud(0.1) < 0.1 && loud(0.35) > 0.8, "{:?}", heard.loud);

    // Without a score, the clip's sound is left alone.
    std::fs::write(stage.dir.join("index.html"), "<p>hi").unwrap();
    assert!(open_captions_stage::page::score(&stage, "index.html")
        .unwrap()
        .is_none());
}

#[test]
fn what_one_browser_made_ready_the_others_get() {
    // By chance that no two browsers share, so that work done twice shows.
    let page = "<style>body { margin: 0 }</style><canvas id=c width=64 height=64></canvas><script>
        const pen = c.getContext('2d');
        stage.draw(async () => {
          const { name, much } = await stage.once('a colour/1', async () => ({
            name: 'é', much: [crypto.getRandomValues(new Uint8Array(3)), new Float32Array([.5])] }));
          if (name !== 'é' || much[1][0] !== .5 || !(much[1] instanceof Float32Array)) throw new Error('changed on its way');
          pen.fillStyle = `rgb(${much[0].join(' ')})`; pen.fillRect(0, 0, 64, 64);
        });</script>";
    let (stage, _folder) = blank("shared", page);
    let all: Vec<u32> = (0..6).collect();
    let mut seen = Vec::new();
    frames(&stage, "index.html", &all, Shutter::OFF, |_, shot| {
        seen.push(*shot.get_pixel(9, 9));
        Ok(())
    })
    .unwrap();
    assert_eq!(seen.len(), 6);
    assert!(seen.iter().all(|colour| *colour == seen[0]), "{seen:?}");
}

#[test]
fn a_draft_is_the_same_picture_with_fewer_points() {
    // Our shader in the page and beside it, stuff read point by point, and a layout.
    let page = "<style>body { margin: 0 } div { position: absolute; right: 0; bottom: 0; width: 80px; height: 60px; background: #0f0 }</style>
        <canvas id=c width=160 height=180 style='display: block'></canvas>
        <canvas id=d width=160 height=100 style='position: absolute; left: 160px; top: 0'></canvas>
        <canvas id=e width=80 height=60 style='position: absolute; left: 160px; top: 120px'></canvas><div></div><script>
        const half = 'void main() { colour = vec4(gl_FragCoord.x < 80. ? 1. : 0., 0, at.y, 1); }';
        const canvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
        const other = canvas(320, 180), stuff = canvas(80, 60);
        const weave = stage.shader(stuff, 'void main() { colour = vec4(gl_FragCoord.x < 40. ? 1. : 0., .5, 0, 1); }');
        const read = stage.shader(e, 'uniform sampler2D stuff; void main() { colour = texelFetch(stuff, ivec2(gl_FragCoord.xy), 0); }');
        const [here, there] = [c, other].map((canvas) => stage.shader(canvas, half)), pen = d.getContext('2d');
        stage.draw(() => {
          here(); there(); weave(); read({ stuff });
          if (c.width !== 160 || innerWidth !== 320) throw new Error('the page sees that it is a draft');
          pen.drawImage(other, 0, 0); pen.drawImage(other, 80, 90, 80, 90, 0, 50, 160, 50);
        });</script>";
    let (stage, folder) = blank("draft", page);
    let draft = Stage { scale: DRAFT, ..stage.clone() };
    let [whole, small] = [&stage, &draft]
        .map(|stage| Page::open(stage, "index.html").unwrap().frame(3, Shutter::OFF).unwrap());
    assert_eq!((whole.dimensions(), small.dimensions()), ((320, 180), (160, 90)));
    for (x, y, seen) in small.enumerate_pixels() {
        // An edge lies between two points of a draft.
        if [39, 40, 79, 80, 99, 100, 119, 120].contains(&x) || [24, 25, 49, 50, 59, 60].contains(&y) {
            continue;
        }
        let near = whole.get_pixel(x * 2, y * 2).0.iter().zip(seen.0).all(|(a, b)| a.abs_diff(b) < 8);
        assert!(near, "at {x}, {y}: {seen:?} is not {:?}", whole.get_pixel(x * 2, y * 2));
    }
    let out = folder.0.join("draft.mp4");
    let quality = Quality::Fast;
    let said = render(&draft, "index.html", 0..5, &out, Shutter::OFF, quality, |_| ());
    assert_eq!(said, Ok(Vec::new()));
    let mut sizes = Vec::new();
    video::read(&out, 0.0, 9.0, u32::MAX, |_, shot| {
        sizes.push(shot.dimensions());
        Ok(())
    })
    .unwrap();
    assert_eq!(sizes, [(160, 90); 5]);
}

#[test]
fn hyperframes_clips_show_only_inside_their_window() {
    let page = "<style>body{margin:0;background:#000}div{position:absolute;inset:0}</style>
        <div style='background:#f00' data-start='0' data-duration='0.25'></div>
        <div style='background:#0f0' data-start='0.25' data-duration='0.25'></div>";
    let (stage, _folder) = blank("hfclips", page);
    let mut page = Page::open(&stage, "index.html").unwrap();
    let first = page.frame(0, Shutter::OFF).unwrap().get_pixel(160, 90).0;
    let last = page.frame(12, Shutter::OFF).unwrap().get_pixel(160, 90).0;
    assert!(first[0] > 200 && first[1] < 30, "{first:?}");
    assert!(last[1] > 200 && last[0] < 30, "{last:?}");
    assert_eq!(page.faults(), Vec::<String>::new());
}

#[test]
fn hyperframes_timelines_events_and_adapters_are_seeked() {
    let page = "<style>body{margin:0;background:#000}i{position:absolute;left:0;width:10px;height:10px}</style>
        <i id=tl style='top:0'></i><i id=ev style='top:20px'></i>
        <i id=lo style='top:40px'></i><i id=an style='top:60px'></i>
        <script>
        document.addEventListener('DOMContentLoaded', () => {
          const set = (id, on) => document.getElementById(id).style.background = on ? '#f00' : '#0f0';
          window.__timelines = { main: { pause() {}, totalDuration() { return 5; }, totalTime(t) { set('tl', t < 0.25); } } };
          window.__hfLottie = [{ totalFrames: 30, frameRate: 30, loop: false, goToAndStop(frame) { set('lo', frame < 15); } }];
          window.__hfAnime = [{ pause() {}, seek(ms) { set('an', ms < 250); } }];
          window.addEventListener('hf-seek', (e) => {
            e.detail.waitUntil(Promise.resolve().then(() => set('ev', e.detail.time < 0.25)));
          });
        });
        </script>";
    let (stage, _folder) = blank("hfadapters", page);
    let mut page = Page::open(&stage, "index.html").unwrap();
    for (frame, early) in [(0, true), (9, false)] {
        let shot = page.frame(frame, Shutter::OFF).unwrap();
        for (y, what) in [(2, "timeline"), (22, "hf-seek"), (42, "lottie"), (62, "anime")] {
            let pixel = shot.get_pixel(2, y).0;
            let red = pixel[0] > 200 && pixel[1] < 30;
            let green = pixel[1] > 200 && pixel[0] < 30;
            assert!(
                if early { red } else { green },
                "{what} at frame {frame}: {pixel:?}"
            );
        }
    }
    assert_eq!(page.faults(), Vec::<String>::new());
}

#[test]
fn a_page_draws_the_trails_that_calm_its_film() {
    // Bars race past from 1 s to 2.2 s, five a second at every spot.
    let page = "<body><style>body{margin:0;background:#fff}i{position:absolute;top:0;width:24px;height:180px;background:#444}</style><script>
        const bars = Array.from({ length: 7 }, () => document.body.appendChild(document.createElement('i')));
        stage.draw((t) => bars.forEach((bar, n) => (bar.style.left = n * 64 - 64 + ((Math.min(Math.max(t, 1), 2.2) * 320) % 64) + 'px')));
    </script>";
    let (_, folder) = blank("calm", page);
    let stage = Stage::blank(&folder.0, (320, 180), 3.5, "30", &[]).unwrap();
    let (film, out) = (folder.0.join("film.mp4"), folder.0.join("calm.mp4"));
    render(&stage, "index.html", 0..105, &film, Shutter::OFF, Quality::Fast, |_| {}).unwrap();
    assert!(!check::flashes(&film).unwrap().over.is_empty());
    let (parts, _) = calm(&film, Some(Open::Page(&stage, "index.html")), Quality::Fast, &out).unwrap();
    assert!(parts.iter().all(|part| part.trail.is_some()), "{parts:?}");
    assert!(check::flashes(&out).unwrap().over.is_empty());
    // Another length is another film.
    let longer = Stage::blank(&folder.0, (320, 180), 4.0, "30", &[]).unwrap();
    assert!(calm(&film, Some(Open::Page(&longer, "index.html")), Quality::Fast, &out).is_err());
}

#[test]
fn hard_squares_and_turned_letters_are_filmed_the_quick_way() {
    let page = "<style>body { margin: 0; background: #246 } canvas { width: 160px; height: 160px; margin: 10px; image-rendering: pixelated }
          p { position: absolute; left: 150px; top: 20px; margin: 0; font: 900 40px sans-serif; color: #fff; filter: drop-shadow(0 4px 3px #0008); transform-origin: 0 0 }</style>
        <canvas width=8 height=8></canvas><p>Turned</p><script>
        const pen = document.querySelector('canvas').getContext('2d');
        stage.draw((t) => {
          for (let i = 0; i < 64; i++) { pen.fillStyle = (i + (i >> 3)) % 2 ? '#fff' : '#000'; pen.fillRect(i % 8, i >> 3, 1, 1); }
          document.querySelector('p').style.transform = `rotate(${3 + t * 5}deg)`;
        });</script>";
    let (stage, folder) = blank("squares", page);
    let out = folder.0.join("film.mp4");
    // Nothing said of the slow way.
    assert_eq!(render(&stage, "index.html", 0..5, &out, Shutter::OFF, Quality::Best, |_| ()), Ok(Vec::new()));
    let mut shots = Vec::new();
    video::read(&out, 0.0, 9.0, u32::MAX, |_, shot| {
        shots.push(shot.clone());
        Ok(())
    })
    .unwrap();
    // A pixel from an edge a square has its whole colour, where a smooth one is grey.
    let (dark, light) = (shots[2].get_pixel(27, 20).0[0], shots[2].get_pixel(33, 20).0[0]);
    assert!(dark < 40 && light > 215, "{dark} {light}");
}
