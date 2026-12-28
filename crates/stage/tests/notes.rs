//! Notes on a page, from the player to the agent and back. Needs Chrome.

use std::io::{Read, Write};
use std::net::TcpStream;
use std::path::PathBuf;

use open_captions::words::Word;
use open_captions_stage::live::Live;
use open_captions_stage::notes::{self, Act, State, Who};
use open_captions_stage::{Page, Shutter, Stage};
use serde_json::{json, Value};

struct Folder(PathBuf);

impl Drop for Folder {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

const PAGE: &str = "<body style='margin:0; background:#000'>
    <h1 id=title style='position:absolute; margin:0; left:20px; top:20px; font:40px/1 Arial; color:#fff; pointer-events:none'>Hello</h1>
    <canvas class=art style='position:absolute; left:0; top:100px' width=100 height=50></canvas>
    <script>stage.scene('intro', 0, .4); stage.scene('end', .4, .5);
    stage.draw(() => stage.says('forty two', () => {}))</script>";

/// Half a second of nothing, with this page.
fn stage(name: &str, page: &str) -> (Stage, Folder) {
    let folder = Folder(
        std::env::temp_dir().join(format!("open-captions-test-{}-{name}", std::process::id())),
    );
    let words = [("say", 0.0, 0.1), ("hi", 0.1, 0.3), ("now", 0.3, 0.5)];
    let words = words.map(|(text, start, end)| Word::new(text, start, end).unwrap());
    let stage = Stage::blank(&folder.0, (320, 180), 0.5, "30", &words).unwrap();
    std::fs::write(stage.dir.join("index.html"), page).unwrap();
    (stage, folder)
}

/// Asks the preview as its own page does.
fn ask(live: &Live, path: &str, body: Option<Value>) -> (String, String) {
    let link = live.link();
    let (address, key) = link
        .strip_prefix("http://")
        .and_then(|link| link.split_once("/__play?"))
        .unwrap();
    let mut stream = TcpStream::connect(address).unwrap();
    let body = body.map(|body| body.to_string());
    let method = if body.is_some() { "POST" } else { "GET" };
    let body = body.unwrap_or_default();
    write!(
        stream,
        "{method} {path} HTTP/1.1\r\nHost: {address}\r\nOrigin: http://{address}\r\nX-Stage: {key}\r\nContent-Length: {}\r\n\r\n{body}",
        body.len()
    )
    .unwrap();
    stream.shutdown(std::net::Shutdown::Write).unwrap();
    let mut answer = String::new();
    stream.read_to_string(&mut answer).unwrap();
    let (head, body) = answer.split_once("\r\n\r\n").unwrap();
    (head.lines().next().unwrap().to_string(), body.to_string())
}

fn send(live: &Live, act: Value) -> Value {
    let (head, body) = ask(live, "/__notes", Some(act));
    assert!(head.contains("200"), "{head} {body}");
    serde_json::from_str(&body).unwrap()
}

#[test]
fn a_note_goes_round() {
    let (stage, _folder) = stage("round", PAGE);
    let live = Live::open(&stage, "index.html").unwrap();
    let stamp = ask(&live, "/__stamp", None).1;
    let text = "Too high <img src=x onerror=alert(1)>";
    let told = send(
        &live,
        json!({"do": "add", "text": text, "frame": 4, "until": null, "mark": {"box": [10, 10, 120, 60]}}),
    );
    assert_eq!(
        (&told["id"], &told["notes"][0]["text"]),
        (&json!(1), &json!(text))
    );

    // The page did not change, so it is not drawn again; the notes did.
    let after = ask(&live, "/__stamp", None).1;
    let [old, new] = [&stamp, &after].map(|s| s.split_once('\n').unwrap());
    assert!(old.0 != new.0 && old.1 == new.1);

    assert!(notes::settle(&stage.dir).unwrap());
    assert!(!notes::settle(&stage.dir).unwrap(), "it is drawn once");
    let note = notes::read(&stage.dir).unwrap().notes.remove(0);
    assert_eq!((note.time, note.frame, note.state), (0.134, 4, State::Open));
    assert_eq!(note.still.as_deref(), Some("play-notes/1.png"));
    assert_eq!(note.said, "say [hi] now");
    let under = note.under.clone().unwrap();
    assert_eq!(
        (under.text, under.drawn),
        (vec!["Hello".to_string()], vec!["forty two".to_string()])
    );
    assert_eq!(under.elements[0].is, "h1#title");
    assert_eq!(
        (under.scenes.len(), under.scenes[0].name.as_str()),
        (1, "intro")
    );
    let still = image::open(stage.dir.join("play-notes/1.png"))
        .unwrap()
        .to_rgb8();
    assert_eq!(still.dimensions(), (320, 180));
    assert_eq!(still.get_pixel(60, 10).0, [255, 77, 46]);
    assert_eq!(still.get_pixel(200, 100).0, [0; 3]);
    let words = note.tell(&stage);
    for part in [
        "note 1  0.134 s, frame 4  open",
        text,
        "box 10,10 120x60",
        "h1#title",
        "say [hi] now",
        "intro  0.00-0.40 s",
    ] {
        assert!(words.contains(part), "no {part:?} in\n{words}");
    }
    // The file is there to be read: a mark is one line of it.
    let file = std::fs::read_to_string(stage.dir.join(notes::FILE)).unwrap();
    assert!(file.contains("\"box\": [10, 10, 120, 60]"), "{file}");

    // The film never has it.
    let mut page = Page::open(&stage, "index.html").unwrap();
    assert_eq!(
        page.frame(4, Shutter::OFF).unwrap().get_pixel(60, 10).0,
        [0; 3]
    );

    let say = |id, text: &str| Act::Say {
        id,
        text: text.to_string(),
    };
    notes::act(&stage, "index.html", Who::Agent, say(1, "Moved it down")).unwrap();
    notes::act(&stage, "index.html", Who::Agent, Act::Done { id: 1 }).unwrap();
    let shown: Value = serde_json::from_str(&ask(&live, "/__notes", None).1).unwrap();
    assert_eq!(shown["notes"][0]["state"], "done");
    assert_eq!(
        shown["notes"][0]["answers"][0],
        json!({"by": "agent", "text": "Moved it down"})
    );

    // The person is not happy, and the agent has it again.
    let told = send(
        &live,
        json!({"do": "say", "id": 1, "text": "Still too high"}),
    );
    assert_eq!(told["notes"][0]["state"], "open");
    let told = send(&live, json!({"do": "delete", "id": 1}));
    assert_eq!(told["notes"], json!([]));
    assert!(!stage.dir.join("play-notes/1.png").exists());
    let told = send(&live, json!({"do": "add", "text": "Next", "frame": 0}));
    assert_eq!(told["id"], 2, "a number is not used twice");
}

#[test]
fn a_changed_note_is_drawn_again_when_its_place_is_another() {
    let (stage, _folder) = stage("changed", PAGE);
    let live = Live::open(&stage, "index.html").unwrap();
    send(
        &live,
        json!({"do": "add", "text": "here", "frame": 2, "until": 9, "mark": {"point": [40, 40]}}),
    );
    notes::settle(&stage.dir).unwrap();
    let change = |text: &str, x: i32| json!({"do": "change", "id": 1, "text": text, "frame": 2, "until": 9, "mark": {"point": [x, 40]}});
    let told = send(&live, change("here!", 40));
    assert_eq!(told["notes"][0]["still"], "play-notes/1.png");
    let told = send(&live, change("here!", 9000));
    assert_eq!(told["notes"][0]["still"], Value::Null);
    assert_eq!(
        told["notes"][0]["mark"],
        json!({"point": [320, 40]}),
        "it stays on the page"
    );
    assert_eq!(told["notes"][0]["until"], json!({"time": 0.3, "frame": 9}));
}

#[test]
fn nothing_else_can_be_written() {
    let (stage, _folder) = stage("shut", PAGE);
    let live = Live::open(&stage, "index.html").unwrap();
    for (path, body) in [
        ("/index.html", json!({"do": "add", "text": "x", "frame": 0})),
        ("/__notes", json!({"do": "add", "text": " ", "frame": 0})),
        ("/__notes", json!({"do": "add", "text": "x", "frame": -1})),
        (
            "/__notes",
            json!({"do": "add", "text": "x", "frame": 0, "mark": {"box": [5, 5, 0, 9]}}),
        ),
        (
            "/__notes",
            json!({"do": "add", "text": "x", "frame": 0, "mark": {"lines": []}}),
        ),
        (
            "/__notes",
            json!({"do": "add", "text": "x".repeat(20_000), "frame": 0}),
        ),
        ("/__notes", json!({"do": "delete", "id": 7})),
        ("/__notes", json!({"do": "write", "id": 7})),
    ] {
        let (head, _) = ask(&live, path, Some(body.clone()));
        assert!(head.contains("400"), "{path} {body}: {head}");
    }
    assert!(!stage.dir.join(notes::FILE).exists());
    assert_eq!(
        std::fs::read_to_string(stage.dir.join("index.html")).unwrap(),
        PAGE
    );

    // A file that is not ours, or was broken by hand, is left as it is.
    std::fs::write(stage.dir.join(notes::FILE), "mine").unwrap();
    let (head, body) = ask(
        &live,
        "/__notes",
        Some(json!({"do": "add", "text": "x", "frame": 0})),
    );
    assert!(
        head.contains("400") && body.contains("play-notes.json cannot be read"),
        "{body}"
    );
    assert_eq!(
        std::fs::read_to_string(stage.dir.join(notes::FILE)).unwrap(),
        "mine"
    );
}

#[test]
fn a_note_stays_at_its_time_and_says_what_moved() {
    let (stage, folder) = stage("moved", PAGE);
    let live = Live::open(&stage, "index.html").unwrap();
    send(
        &live,
        json!({"do": "add", "text": "late", "frame": 12, "mark": {"point": [40, 40]}}),
    );
    let shown =
        |live: &Live| -> Value { serde_json::from_str(&ask(live, "/__notes", None).1).unwrap() };
    assert_eq!(shown(&live)["notes"][0]["moved"], json!([]));

    Stage::blank(&folder.0, (320, 180), 0.3, "30", &[]).unwrap();
    let note = &shown(&live)["notes"][0];
    assert_eq!((&note["time"], &note["frame"]), (&json!(0.4), &json!(12)));
    let moved = note["moved"].to_string();
    for part in [
        "0.50 s long then and is 0.30 s now",
        "ends before this note",
        "[now]",
        "Now: nothing",
    ] {
        assert!(moved.contains(part), "no {part:?} in {moved}");
    }
    // The preview goes by the new length too: 0.3 s of 16 bit stereo.
    let page = ask(&live, "/index.html", None).1;
    assert!(page.contains("\"frames\":9"));

    // Its still is the last frame there is.
    notes::settle(&stage.dir).unwrap();
    assert!(notes::read(&stage.dir).unwrap().notes[0].still.is_some());
}

#[test]
fn a_broken_page_keeps_the_note() {
    let (stage, _folder) = stage(
        "broken",
        "<script>stage.draw(() => { throw new Error('oh no') })</script>",
    );
    let live = Live::open(&stage, "index.html").unwrap();
    send(&live, json!({"do": "add", "text": "black", "frame": 0}));
    notes::settle(&stage.dir).unwrap();
    let note = notes::read(&stage.dir).unwrap().notes.remove(0);
    assert!(note.still.is_none() && note.trouble.unwrap().contains("oh no"));
}

#[test]
fn the_still_is_the_frame_the_person_saw() {
    let page = "<style>body { margin: 0; background: #000 } b { position: absolute; inset: 0; background: #0f0 }</style>
        <b data-scene=new></b><script>stage.scene('new', 31 / 24, 2)</script>";
    let (stage, folder) = stage("same", page);
    let stage = Stage::blank(&folder.0, (320, 180), 2.0, "24", &stage.words).unwrap();
    let live = Live::open(&stage, "index.html").unwrap();
    // A rounding error away from the end of what was there before.
    send(&live, json!({"do": "add", "text": "green", "frame": 31}));
    notes::settle(&stage.dir).unwrap();
    let still = image::open(stage.dir.join("play-notes/1.png"))
        .unwrap()
        .to_rgb8();
    assert_eq!(still.get_pixel(5, 5).0, [0, 255, 0]);
}
