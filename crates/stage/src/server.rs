//! The stage's files over HTTP on this computer, for whoever has the key: the Chrome
//! that draws it sends a header, and a browser opened by `link` gets a cookie.
//! Frames are too big to pass through the debugging pipe: it only carries text.

use std::hash::{BuildHasher, RandomState};
use std::io::{BufRead, BufReader, Write};
use std::net::{Ipv4Addr, SocketAddr, TcpListener, TcpStream};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};

/// Answers a path with a content type and a body.
pub type Serve = Box<dyn Fn(&str) -> Option<(String, Arc<Vec<u8>>)> + Send + Sync>;

/// The header that carries the key.
pub const KEY: &str = "x-stage";

pub struct Server {
    pub address: SocketAddr,
    /// Other programs can reach the port. They do not know this.
    pub key: String,
    shared: Arc<Shared>,
}

struct Shared {
    serve: Serve,
    key: String,
    cookie: String,
    missing: Mutex<Vec<String>>,
    closed: AtomicBool,
}

impl Server {
    pub fn open(serve: Serve) -> Result<Self, String> {
        let failed = |e| format!("serving the stage: {e}");
        let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).map_err(failed)?;
        let address = listener.local_addr().map_err(failed)?;
        let random = || RandomState::new().hash_one(0);
        let key = format!("{:016x}{:016x}", random(), random());
        let shared = Arc::new(Shared {
            serve,
            key: key.clone(),
            cookie: format!("stage-{}={key}", address.port()),
            missing: Mutex::default(),
            closed: AtomicBool::new(false),
        });
        let here = shared.clone();
        std::thread::spawn(move || {
            for stream in listener.incoming().flatten() {
                if here.closed.load(Ordering::Relaxed) {
                    return;
                }
                let here = here.clone();
                // Ends when Chrome closes the connection.
                std::thread::spawn(move || here.talk(&stream));
            }
        });
        Ok(Self {
            address,
            key,
            shared,
        })
    }

    /// Opens a path in any browser.
    pub fn link(&self, path: &str) -> String {
        format!("http://{}{path}?{}", self.address, self.key)
    }

    /// Files asked for since the last call that are not there.
    pub fn missing(&self) -> Vec<String> {
        std::mem::take(&mut lock(&self.shared.missing))
    }
}

impl Drop for Server {
    fn drop(&mut self) {
        self.shared.closed.store(true, Ordering::Relaxed);
        // Wakes the listener, so that it sees.
        let _ = TcpStream::connect(self.address);
    }
}

impl Shared {
    fn talk(&self, stream: &TcpStream) -> Option<()> {
        stream.set_nodelay(true).ok()?;
        let mut from = BufReader::new(stream);
        loop {
            let mut line = String::new();
            from.read_line(&mut line).ok()?;
            let path = line.split(' ').nth(1)?.to_string();
            let (path, query) = path.split_once('?').unwrap_or((&path, ""));
            let welcome = query == self.key;
            let mut known = welcome;
            loop {
                let mut header = String::new();
                from.read_line(&mut header).ok()?;
                let Some((name, value)) = header.trim_end().split_once(':') else {
                    break;
                };
                known |= name.eq_ignore_ascii_case(KEY) && value.trim() == self.key;
                known |= name.eq_ignore_ascii_case("cookie")
                    && value.split(';').any(|c| c.trim() == self.cookie);
            }
            if !known {
                return None;
            }
            let path = decode(path);
            let (code, (kind, body)) = if let Some(file) = (self.serve)(&path) {
                ("200 OK", file)
            } else {
                if path != "/favicon.ico" {
                    lock(&self.missing).push(format!("missing file: {path}"));
                }
                ("404 Not Found", Default::default())
            };
            let head = format!(
                "HTTP/1.1 {code}\r\nContent-Type: {kind}\r\nContent-Length: {}\r\nCache-Control: no-store\r\n{}\r\n",
                body.len(),
                if welcome {
                    format!("Set-Cookie: {}; HttpOnly; SameSite=Strict; Path=/\r\n", self.cookie)
                } else {
                    String::new()
                }
            );
            let mut to = stream;
            to.write_all(head.as_bytes()).ok()?;
            to.write_all(&body).ok()?;
        }
    }
}

fn lock<T>(what: &Mutex<T>) -> std::sync::MutexGuard<'_, T> {
    what.lock().unwrap_or_else(|e| e.into_inner())
}

fn decode(path: &str) -> String {
    let raw = path.as_bytes();
    let mut out = Vec::with_capacity(raw.len());
    let mut i = 0;
    while i < raw.len() {
        let hex = (raw[i] == b'%')
            .then(|| path.get(i + 1..i + 3))
            .flatten()
            .and_then(|h| u8::from_str_radix(h, 16).ok());
        out.push(hex.unwrap_or(raw[i]));
        i += if hex.is_some() { 3 } else { 1 };
    }
    String::from_utf8_lossy(&out).into_owned()
}

#[cfg(test)]
mod tests {
    use std::io::Read;

    use super::*;

    #[test]
    fn paths_are_decoded() {
        assert_eq!(decode("/my%20font.ttf"), "/my font.ttf");
        assert_eq!(decode("/100%"), "/100%");
        assert_eq!(decode("/%é"), "/%é");
    }

    #[test]
    fn only_who_has_the_key_is_answered() {
        let server = Server::open(Box::new(|path| {
            (path == "/a b").then(|| ("text/plain".to_string(), Arc::new(b"hello".to_vec())))
        }))
        .expect("a port");
        let ask = |key: &str| {
            let mut stream = TcpStream::connect(server.address).expect("it listens");
            write!(stream, "GET /a%20b HTTP/1.1\r\nX-Stage: {key}\r\n\r\n").expect("it reads");
            let _ = stream.shutdown(std::net::Shutdown::Write);
            let mut answer = String::new();
            let _ = stream.read_to_string(&mut answer);
            answer
        };
        assert!(ask(&server.key).ends_with("\r\n\r\nhello"));
        assert_eq!(ask("guess"), "");
        let cookie = format!("\r\nCookie: a=b; stage-{}=", server.address.port());
        assert!(ask(&format!("{cookie}{}", server.key)).ends_with("hello"));
        assert_eq!(ask(&format!("{cookie}guess")), "");
    }
}
