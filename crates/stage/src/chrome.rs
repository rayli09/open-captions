//! Headless Chrome over its debugging pipe: calls go in, replies and events
//! come out. The only place it can reach is the stage's own server or, for `grab`,
//! what a guarded way out lets through.

use std::fs::File;
use std::io::{BufRead, BufReader, Write};
use std::net::SocketAddr;
use std::path::{Path, PathBuf};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::mpsc::{Receiver, RecvTimeoutError};
use std::time::{Duration, Instant};

use base64::{engine::general_purpose::STANDARD, Engine};
use image::DynamicImage;
use serde_json::{json, Value};

use crate::once;
use crate::server::{Serve, Server, Take, KEY};

const ORIGIN: &str = "http://stage.localhost";
/// What a page calls to say that a long call goes on.
pub(crate) const ALIVE: &str = "__alive";
/// A busy Mac may need minutes for one picture.
const PATIENCE: Duration = Duration::from_secs(300);
/// The same for a page from the web, which may be stuck for good.
const WEB_PATIENCE: Duration = Duration::from_secs(60);
/// A call that takes this long once the card was reset will not be answered, or with a
/// picture that nobody can trust.
const SLOW: Duration = Duration::from_secs(20);
/// How often a call that waits looks whether what it waits for is still there.
const GLANCE: Duration = Duration::from_secs(2);
/// What a call says that waited for a picture the graphics card will never give.
const GONE: &str = "Chrome's graphics process went away";
/// The same when Chrome itself is gone.
const CLOSED: &str = "Chrome closed";

/// How a page came to lose what it drew.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum Loss {
    /// The card was reset or Chrome's part for it ended, which other programs may have caused.
    Card,
    /// Only this page's canvases are gone.
    Page,
}

pub struct Chrome {
    child: Child,
    stdin: ChildStdin,
    messages: Receiver<Value>,
    session: Option<String>,
    next: u64,
    /// The stage's files. None for a page from the web.
    server: Option<Server>,
    /// How long a call may go without an answer or a sign of life.
    pub(crate) patience: Duration,
    /// What a page from the web asked for and got, for `grab` to take.
    pub(crate) events: Vec<Value>,
    pub(crate) loaded: bool,
    profile: PathBuf,
    /// The process that draws for the page.
    painter: Option<u64>,
    /// How often the graphics card had been reset when the page opened.
    resets: i64,
    /// The question which process that is now, while it waits for its answer.
    asked: Option<u64>,
    looked: Instant,
    /// Whether the page was woken: see `wake`.
    woken: bool,
    /// False once the page has let a call wait for too long.
    answers: bool,
    faults: Vec<String>,
    /// What the page wrote with console.log and the like.
    pub console: Vec<String>,
}

/// The build without windows comes first: on a Mac, each full Chrome shows in the
/// Dock as it starts.
pub fn find() -> Result<PathBuf, String> {
    if let Some(path) = std::env::var_os("OPEN_CAPTIONS_CHROME") {
        return Ok(PathBuf::from(path));
    }
    let path = std::env::var_os("PATH").unwrap_or_default();
    let known = |name: &str| {
        std::env::split_paths(&path)
            .map(|dir| dir.join(name))
            .find(|p| p.exists())
    };
    let app = Path::new("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome");
    known("chrome-headless-shell")
        .or_else(playwright)
        .or_else(|| app.exists().then(|| app.to_path_buf()))
        .or_else(|| known("google-chrome"))
        .or_else(|| known("google-chrome-stable"))
        .or_else(|| known("chromium"))
        .or_else(|| known("chromium-browser"))
        .ok_or_else(|| "Chrome not found: install it or set OPEN_CAPTIONS_CHROME".to_string())
}

/// The newest build without windows that Playwright has fetched, if any.
fn playwright() -> Option<PathBuf> {
    let home = PathBuf::from(std::env::var_os("HOME")?);
    let folder = ["Library/Caches/ms-playwright", ".cache/ms-playwright"]
        .iter()
        .find_map(|dir| std::fs::read_dir(home.join(dir)).ok())?;
    let version = |dir: &Path| -> Option<u32> {
        let name = dir.file_name()?.to_str()?;
        name.strip_prefix("chromium_headless_shell-")?.parse().ok()
    };
    folder
        .flatten()
        .filter_map(|build| {
            let inside = std::fs::read_dir(build.path()).ok()?;
            let shell = inside
                .flatten()
                .map(|dir| dir.path().join("chrome-headless-shell"))
                .find(|p| p.is_file())?;
            Some((version(&build.path())?, shell))
        })
        .max()
        .map(|(_, shell)| shell)
}

impl Chrome {
    /// For a stage: pages see its server and nothing else.
    pub fn open(
        (width, height): (u32, u32),
        scale: f64,
        serve: Serve,
        take: Take,
    ) -> Result<Self, String> {
        let server = Server::taking(serve, take, once::MOST)?;
        let flags = [
            format!("--window-size={width},{height}"),
            // Pages are agent-written code: they get the stage and nothing else.
            "--no-proxy-server".to_string(),
            format!(
                "--host-resolver-rules=MAP stage.localhost {}, MAP * ~NOTFOUND",
                server.address
            ),
        ];
        let key = json!({KEY: server.key});
        let mut chrome = Self::start(&flags, Some(server), PATIENCE)?;
        chrome.call(
            "Network.enable",
            json!({"maxTotalBufferSize": 0, "maxResourceBufferSize": 0, "maxPostDataSize": 0}),
        )?;
        chrome.call("Network.setExtraHTTPHeaders", json!({"headers": key}))?;
        chrome.call(
            "Emulation.setDeviceMetricsOverride",
            json!({"width": width, "height": height, "deviceScaleFactor": scale, "mobile": false}),
        )?;
        Ok(chrome)
    }

    /// For a page from the web, which it reaches through this proxy alone.
    pub(crate) fn online(proxy: SocketAddr) -> Result<Self, String> {
        let flags = [
            format!("--proxy-server=http://{proxy}"),
            // Even what is on this computer goes through it, and is refused there.
            "--proxy-bypass-list=<-loopback>".to_string(),
            "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1".to_string(),
        ];
        let mut chrome = Self::start(&flags, None, WEB_PATIENCE)?;
        chrome.call(
            "Network.enable",
            json!({"maxTotalBufferSize": 400 << 20, "maxResourceBufferSize": 40 << 20}),
        )?;
        chrome.call("Network.setBypassServiceWorker", json!({"bypass": true}))?;
        chrome.browser(|chrome| {
            chrome.call("Browser.setDownloadBehavior", json!({"behavior": "deny"}))
        })?;
        Ok(chrome)
    }

    fn start(flags: &[String], server: Option<Server>, patience: Duration) -> Result<Self, String> {
        static COUNT: std::sync::atomic::AtomicU32 = std::sync::atomic::AtomicU32::new(0);
        let profile = std::env::temp_dir().join(format!(
            "open-captions-chrome-{}-{}",
            std::process::id(),
            COUNT.fetch_add(1, std::sync::atomic::Ordering::Relaxed)
        ));
        // What Chrome says about itself, read only if it doesn't start.
        let told = profile.with_extension("log");
        // Chrome reads its pipe from descriptor 3 and writes to 4.
        let mut shell = Command::new("sh");
        shell
            .args([
                "-c",
                r#"exec 3<&0 4>&1 </dev/null >/dev/null 2>"$0"; exec "$@""#,
            ])
            .arg(&told)
            .arg(find()?);
        if cfg!(target_os = "linux") && !has_card() {
            by_processor(&mut shell);
        }
        #[cfg(not(target_os = "macos"))]
        if let Some(conf) = crate::fonts::stand_ins() {
            shell.env("FONTCONFIG_FILE", conf);
        }
        let mut child = shell
            .args(["--headless=new", "--remote-debugging-pipe"])
            .arg(format!("--user-data-dir={}", profile.display()))
            .args([
                "--no-first-run",
                "--no-default-browser-check",
                "--disable-background-networking",
                "--disable-component-update",
                "--disable-sync",
                "--disable-extensions",
                "--disable-lcd-text",
                "--font-render-hinting=none",
                "--force-color-profile=srgb",
                "--hide-scrollbars",
                "--mute-audio",
                // Lets a canvas draw a page: see `film.html`.
                "--enable-blink-features=CanvasDrawElement",
                // The build without windows leaves the graphics card alone unless told.
                "--enable-gpu",
                "--force-webrtc-ip-handling-policy=disable_non_proxied_udp",
            ])
            // Pictures are asked for, not timed: no waiting for a screen. A page from the web
            // would only draw itself over and over.
            .args(match server {
                Some(_) => &["--disable-gpu-vsync", "--disable-frame-rate-limit"][..],
                None => &[],
            })
            .args(flags)
            .arg("about:blank")
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .spawn()
            .map_err(|e| format!("starting Chrome: {e}"))?;
        let stdin = child.stdin.take().ok_or("Chrome gave no pipe")?;
        let mut stdout = BufReader::new(child.stdout.take().ok_or("Chrome gave no pipe")?);
        let (sender, messages) = std::sync::mpsc::channel();
        std::thread::spawn(move || loop {
            let mut raw = Vec::new();
            match stdout.read_until(0, &mut raw) {
                Ok(n) if n > 0 => {
                    raw.pop();
                    if let Ok(message) = serde_json::from_slice(&raw) {
                        if sender.send(message).is_err() {
                            return;
                        }
                    }
                }
                _ => return,
            }
        });
        let mut chrome = Self {
            child,
            stdin,
            messages,
            session: None,
            next: 0,
            server,
            patience,
            events: Vec::new(),
            loaded: false,
            profile,
            painter: None,
            resets: resets(),
            asked: None,
            looked: Instant::now(),
            woken: false,
            answers: true,
            faults: Vec::new(),
            console: Vec::new(),
        };
        let target = chrome
            .call("Target.createTarget", json!({"url": "about:blank"}))
            .map_err(|error| chrome.refused(&told).unwrap_or(error));
        // Chrome keeps the file open, and nobody else needs it.
        let _ = std::fs::remove_file(&told);
        let target = target?;
        let attached = chrome.call(
            "Target.attachToTarget",
            json!({"targetId": target["targetId"], "flatten": true}),
        )?;
        chrome.session = attached["sessionId"].as_str().map(str::to_string);
        chrome.call("Page.enable", json!({}))?;
        chrome.call("Runtime.enable", json!({}))?;
        chrome.call("Log.enable", json!({}))?;
        let all = chrome.browser(|chrome| chrome.call(PROCESSES, json!({})))?;
        chrome.painter = painter(&all);
        Ok(chrome)
    }

    /// Why Chrome gave up by itself while starting, in its own words. Trying again won't
    /// help then, unlike after a crash, so this isn't an error that `ended` knows.
    fn refused(&mut self, told: &Path) -> Option<String> {
        let until = Instant::now() + Duration::from_secs(1);
        let code = loop {
            match self.child.try_wait() {
                Ok(Some(status)) => break status.code().filter(|code| *code < 128)?,
                Ok(None) if Instant::now() < until => std::thread::sleep(Duration::from_millis(20)),
                _ => return None,
            }
        };
        let said = String::from_utf8_lossy(&std::fs::read(told).unwrap_or_default()).into_owned();
        let last = said.lines().rfind(|line| !line.trim().is_empty());
        let last = last.unwrap_or("it did not say why").trim();
        Some(format!(
            "Chrome does not start (it left with {code}): {last}"
        ))
    }

    fn send(&mut self, method: &str, params: Value) -> Result<u64, String> {
        self.next += 1;
        self.looked = Instant::now();
        let mut message = json!({"id": self.next, "method": method, "params": params});
        if let Some(session) = &self.session {
            message["sessionId"] = json!(session);
        }
        let mut raw = message.to_string().into_bytes();
        raw.push(0);
        self.stdin
            .write_all(&raw)
            .and_then(|()| self.stdin.flush())
            .map_err(|e| format!("{CLOSED} during {method}: {e}"))?;
        Ok(self.next)
    }

    pub fn call(&mut self, method: &str, params: Value) -> Result<Value, String> {
        let id = self.send(method, params)?;
        let mut deadline = Instant::now() + self.patience;
        loop {
            let message = self.receive(deadline, method)?;
            if message["method"] == "Runtime.bindingCalled" {
                deadline = Instant::now() + self.patience;
            }
            if message["id"].as_u64() == Some(id) {
                if let Some(error) = message["error"]["message"].as_str() {
                    return Err(format!("{method}: {error}"));
                }
                return Ok(message["result"].clone());
            }
            self.handle(message)?;
        }
    }

    /// The next message. Chrome never answers a call that its graphics process took down
    /// with it, so while a page keeps a call waiting, that process is looked after.
    fn receive(&mut self, deadline: Instant, what: &str) -> Result<Value, String> {
        loop {
            let now = Instant::now();
            if now >= deadline {
                self.answers = false;
                let long = self.patience.as_secs();
                return Err(format!("the page did not answer within {long}s ({what})"));
            }
            let waited = self.patience.saturating_sub(deadline - now);
            if self.server.is_some() && waited >= SLOW && resets() != self.resets {
                return Err(format!("{GONE} ({what})"));
            }
            if self.server.is_some() && !self.woken && waited >= GLANCE {
                self.wake()?;
            }
            if self.session.is_some() && self.asked.is_none() && now - self.looked >= GLANCE {
                self.asked = Some(self.browser(|chrome| chrome.send(PROCESSES, json!({})))?);
            }
            match self.messages.recv_timeout(GLANCE.min(deadline - now)) {
                Ok(message) if self.asked.is_some() && message["id"].as_u64() == self.asked => {
                    self.asked = None;
                    if self.replaced(&message["result"]) {
                        return Err(format!("{GONE} ({what})"));
                    }
                }
                Ok(message) => return Ok(message),
                Err(RecvTimeoutError::Timeout) => {}
                Err(RecvTimeoutError::Disconnected) => {
                    return Err(format!("{CLOSED} during {what}"))
                }
            }
        }
    }

    /// Speaks to the browser itself and not to the page.
    fn browser<T>(&mut self, ask: impl FnOnce(&mut Self) -> T) -> T {
        let page = self.session.take();
        let answer = ask(self);
        self.session = page;
        answer
    }

    /// On a busy computer a page may open without ever being told to draw its next frame. It
    /// then keeps every picture waiting, for minutes. Someone who watches it has it draw on.
    fn wake(&mut self) -> Result<(), String> {
        self.woken = true;
        // Hardly any of what they see, as nobody wants it.
        let watch = json!({"format": "jpeg", "quality": 1, "maxWidth": 16, "maxHeight": 16, "everyNthFrame": 1000});
        self.send("Page.startScreencast", watch).map(|_| ())
    }

    /// Whether another process draws for the page than when it was opened.
    fn replaced(&mut self, processes: &Value) -> bool {
        let now = painter(processes);
        // It may start later than the browser.
        self.painter = self.painter.or(now);
        now != self.painter
    }

    /// Takes in what happens on the page for a while.
    pub(crate) fn listen(&mut self, long: Duration) -> Result<(), String> {
        let end = Instant::now() + long;
        loop {
            let left = end.saturating_duration_since(Instant::now());
            match self.messages.recv_timeout(left) {
                Ok(message) if self.asked.is_some() && message["id"].as_u64() == self.asked => {
                    self.asked = None;
                }
                Ok(message) => self.handle(message)?,
                Err(RecvTimeoutError::Timeout) => return Ok(()),
                Err(RecvTimeoutError::Disconnected) => return Err(CLOSED.to_string()),
            }
        }
    }

    fn handle(&mut self, message: Value) -> Result<(), String> {
        if self.server.is_none() {
            return self.handle_web(message);
        }
        let params = &message["params"];
        match message["method"].as_str() {
            Some("Network.requestWillBeSent") => {
                let url = params["request"]["url"].as_str().unwrap_or("");
                if ![ORIGIN, "data:", "blob:"]
                    .iter()
                    .any(|own| url.starts_with(own))
                {
                    self.faults.push(format!(
                        "blocked {url}: the page may only use files in its folder"
                    ));
                }
            }
            Some("Runtime.exceptionThrown") => {
                let details = &params["exceptionDetails"];
                self.faults.push(error_text(details));
            }
            Some("Runtime.consoleAPICalled") => {
                let text: Vec<String> = params["args"]
                    .as_array()
                    .into_iter()
                    .flatten()
                    .map(|a| match (&a["value"], a["description"].as_str()) {
                        (Value::String(text), _) => text.clone(),
                        (Value::Null, Some(text)) => text.to_string(),
                        (value, _) => value.to_string(),
                    })
                    .collect();
                let text = text.join(" ");
                if params["type"] == "error" {
                    self.faults.push(text);
                } else {
                    self.console.push(text);
                }
            }
            // What Chrome itself advises. Most of it is about the web, but this makes pages slow.
            Some("Log.entryAdded") => {
                let text = params["entry"]["text"].as_str().unwrap_or("");
                if text.contains("willReadFrequently") {
                    self.console.push(text.to_string());
                }
            }
            Some("Inspector.targetCrashed") => return Err("the page crashed".to_string()),
            Some("Page.loadEventFired") => self.loaded = true,
            _ => {}
        }
        Ok(())
    }

    fn handle_web(&mut self, message: Value) -> Result<(), String> {
        let method = message["method"].as_str().unwrap_or("");
        match method {
            "Inspector.targetCrashed" => return Err("the page crashed".to_string()),
            "Page.loadEventFired" => self.loaded = true,
            // Nothing goes on until it is answered, and the answer is no.
            "Page.javascriptDialogOpening" => {
                self.send("Page.handleJavaScriptDialog", json!({"accept": false}))?;
            }
            "Network.requestWillBeSent"
            | "Network.responseReceived"
            | "Network.loadingFinished"
            | "Network.loadingFailed"
            | "CSS.fontsUpdated" => self.events.push(message),
            _ => {}
        }
        Ok(())
    }

    /// What went wrong on the page since the last call: script errors, blocked
    /// and missing files.
    pub fn faults(&mut self) -> Vec<String> {
        self.faults
            .extend(self.server.iter().flat_map(Server::missing));
        std::mem::take(&mut self.faults)
    }

    pub fn goto(&mut self, path: &str) -> Result<(), String> {
        self.loaded = false;
        let shown = self.call("Page.navigate", json!({"url": format!("{ORIGIN}{path}")}))?;
        if let Some(error) = shown["errorText"].as_str() {
            return Err(format!("opening {path}: {error}"));
        }
        let deadline = Instant::now() + self.patience;
        while !self.loaded {
            let message = self.receive(deadline, "loading the page")?;
            self.handle(message)?;
        }
        Ok(())
    }

    /// Runs a script and waits for its promise.
    pub fn run(&mut self, script: &str) -> Result<Value, String> {
        self.evaluate(json!({"expression": script}))
    }

    /// The same beside the page's own scripts, which it cannot be fooled by: a world is
    /// what `Page.createIsolatedWorld` gives.
    pub(crate) fn run_apart(&mut self, world: &Value, script: &str) -> Result<Value, String> {
        self.evaluate(json!({"expression": script, "contextId": world}))
    }

    fn evaluate(&mut self, mut ask: Value) -> Result<Value, String> {
        ask["awaitPromise"] = json!(true);
        ask["returnByValue"] = json!(true);
        let done = self.call("Runtime.evaluate", ask)?;
        if done["exceptionDetails"].is_object() {
            return Err(error_text(&done["exceptionDetails"]));
        }
        Ok(done["result"]["value"].clone())
    }

    /// Whether the graphics card was taken from the page or reset since it opened, or the
    /// browser itself is gone. What it drew is gone then, and Chrome goes on with black or an
    /// older picture and says nothing.
    pub(crate) fn lost(&mut self) -> Option<Loss> {
        if resets() != self.resets {
            return Some(Loss::Card);
        }
        match self.browser(|chrome| chrome.call(PROCESSES, json!({}))) {
            Ok(all) if !self.replaced(&all) => {
                let own = self.answers && self.run("__lost()") == Ok(json!(true));
                own.then_some(Loss::Page)
            }
            _ => Some(Loss::Card),
        }
    }

    /// As if the card had been reset.
    #[cfg(test)]
    pub(crate) fn forget_resets(&mut self) {
        self.resets -= 1;
    }

    /// The page as it is now, or only the part at x, y, width, height.
    pub fn screenshot(&mut self, part: Option<[u32; 4]>) -> Result<DynamicImage, String> {
        self.shoot(part.map(|[x, y, w, h]| ([x, y, w, h], 1.0)))
    }

    /// The whole page, so many pixels wide and high, much smaller.
    pub fn small(&mut self, (w, h): (u32, u32), scale: f64) -> Result<DynamicImage, String> {
        self.shoot(Some(([0, 0, w, h], scale)))
    }

    fn shoot(&mut self, part: Option<([u32; 4], f64)>) -> Result<DynamicImage, String> {
        let png = self.png(part)?;
        image::load_from_memory_with_format(&png, image::ImageFormat::Png)
            .map_err(|e| format!("reading the screenshot: {e}"))
    }

    /// The same as a file: enough to see whether two pictures are the same.
    pub(crate) fn png(&mut self, part: Option<([u32; 4], f64)>) -> Result<Vec<u8>, String> {
        let mut ask = json!({"format": "png", "optimizeForSpeed": true});
        if let Some(([x, y, w, h], scale)) = part {
            ask["clip"] = json!({"x": x, "y": y, "width": w, "height": h, "scale": scale});
        }
        let shot = self.call("Page.captureScreenshot", ask)?;
        STANDARD
            .decode(shot["data"].as_str().unwrap_or(""))
            .map_err(|e| format!("reading the screenshot: {e}"))
    }

    /// Pictures are clear from here on where the page draws nothing.
    pub fn see_through(&mut self) -> Result<(), String> {
        self.call(
            "Emulation.setDefaultBackgroundColorOverride",
            json!({"color": {"r": 0, "g": 0, "b": 0, "a": 0}}),
        )
        .map(|_| ())
    }

    /// The fonts Chrome really used for the text of one element, given by a
    /// script. A font the page loaded itself comes back as `None`.
    pub fn fonts(&mut self, element: &str) -> Result<Vec<Option<String>>, String> {
        self.call("DOM.enable", json!({}))?;
        self.call("CSS.enable", json!({}))?;
        self.call("DOM.getDocument", json!({}))?;
        let object = self.call("Runtime.evaluate", json!({"expression": element}))?;
        let node = self.call(
            "DOM.requestNode",
            json!({"objectId": object["result"]["objectId"]}),
        )?;
        let used = self.call(
            "CSS.getPlatformFontsForNode",
            json!({"nodeId": node["nodeId"]}),
        )?;
        let fonts = used["fonts"].as_array().into_iter().flatten();
        Ok(fonts
            .map(|f| {
                let own = f["isCustomFont"].as_bool().unwrap_or(false);
                (!own).then(|| f["familyName"].as_str().unwrap_or("").to_string())
            })
            .collect())
    }
}

impl Drop for Chrome {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
        let _ = std::fs::remove_dir_all(&self.profile);
    }
}

/// Whether this Linux computer has a graphics card that we may use.
fn has_card() -> bool {
    let usable = |path: &Path| File::options().read(true).write(true).open(path).is_ok();
    let cards = std::fs::read_dir("/dev/dri")
        .into_iter()
        .flatten()
        .flatten();
    cards
        .map(|card| card.path())
        .filter(|path| {
            path.file_name()
                .is_some_and(|name| name.as_encoded_bytes().starts_with(b"renderD"))
        })
        .chain(["/dev/nvidiactl", "/dev/dxg"].map(PathBuf::from))
        .any(|path| usable(&path))
}

/// Has the processor draw. Left alone, Chrome looks for a card first: its graphics process
/// ends a few times, which we take for a card that fails, and wait for.
/// Mesa compiles each shader for speed and Chrome's own SwiftShader does not: heavy 3D takes
/// a second a frame instead of minutes.
fn by_processor(chrome: &mut Command) {
    let set = ["VK_DRIVER_FILES", "VK_ICD_FILENAMES"];
    let chosen = set.iter().any(|name| std::env::var_os(name).is_some());
    let mesa = if chosen { None } else { mesa() };
    if !chosen && mesa.is_none() {
        chrome.args([
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
        ]);
        return;
    }
    if let Some(driver) = mesa {
        chrome
            .env("VK_DRIVER_FILES", &driver)
            .env("VK_ICD_FILENAMES", &driver);
    }
    chrome.args([
        "--use-gl=angle",
        "--use-angle=vulkan",
        "--enable-features=Vulkan",
        "--disable-vulkan-surface",
        "--ignore-gpu-blocklist",
        // Otherwise 2D canvases come out empty.
        "--disable-gpu-compositing",
    ]);
}

/// Where Mesa says how to draw with the processor, if it is installed.
fn mesa() -> Option<PathBuf> {
    ["/etc", "/usr/local/share", "/usr/share"]
        .iter()
        .filter_map(|dir| std::fs::read_dir(Path::new(dir).join("vulkan/icd.d")).ok())
        .flat_map(|dir| dir.flatten().map(|file| file.path()))
        .find(|path| {
            path.file_name()
                .is_some_and(|name| name.as_encoded_bytes().starts_with(b"lvp_icd"))
        })
}

/// How often this Mac's graphics card has been reset, by whatever program.
fn resets() -> i64 {
    #[cfg(target_os = "macos")]
    {
        extern "C" {
            fn oc_card_resets() -> i64;
        }
        // SAFETY: takes nothing and gives a number.
        unsafe { oc_card_resets() }
    }
    #[cfg(not(target_os = "macos"))]
    0
}

/// Only the browser itself answers this, not the page.
const PROCESSES: &str = "SystemInfo.getProcessInfo";

/// Whether this went wrong because Chrome or its part for the graphics card ended, as they do
/// when a computer is short of memory. It may go well later.
pub(crate) fn ended(error: &str) -> bool {
    error.contains(GONE) || error.contains(CLOSED)
}

/// The process that draws for the page: when it fails, Chrome starts another.
fn painter(processes: &Value) -> Option<u64> {
    let mut all = processes["processInfo"].as_array().into_iter().flatten();
    let painter = all.find(|process| process["type"] == "GPU")?;
    painter["id"].as_u64()
}

fn error_text(details: &Value) -> String {
    let text = details["exception"]["description"]
        .as_str()
        .or(details["exception"]["value"].as_str())
        .or(details["text"].as_str())
        .unwrap_or("script error");
    text.to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_reset_card_is_a_lost_page() {
        let mut chrome = Chrome::open(
            (64, 64),
            1.0,
            Box::new(|_| None),
            Box::new(|_, _| Err(String::new())),
        )
        .unwrap();
        chrome.answers = false;
        assert_eq!(chrome.lost(), None);
        chrome.forget_resets();
        assert_eq!(chrome.lost(), Some(Loss::Card));
    }
}
