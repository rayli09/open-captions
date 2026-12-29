//! The one way out for a page from the web: a proxy on this computer that connects to
//! public addresses only. It looks a name up itself and goes to the very address it looked
//! at, for every request and every redirect, so a name cannot turn into a private one later.

use std::io::{BufRead, BufReader, Read, Write};
use std::net::{IpAddr, Ipv4Addr, Shutdown, SocketAddr, TcpListener, TcpStream, ToSocketAddrs};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

const CONNECT: Duration = Duration::from_secs(10);
/// More than any browser sends ahead of a request.
const HEAD: u64 = 256 << 10;

/// Which addresses may be opened.
#[derive(Debug, Clone, Copy, Default)]
pub struct Reach {
    /// Besides all public ones.
    also: Option<SocketAddr>,
}

impl Reach {
    pub const PUBLIC: Self = Self { also: None };

    /// One more address, private or not. For tests, whose sites are on this computer: `oc`
    /// has no way to ask for it.
    pub fn and(address: SocketAddr) -> Self {
        Self {
            also: Some(address),
        }
    }

    fn allows(&self, address: SocketAddr) -> bool {
        public(address.ip()) || self.also == Some(address)
    }
}

/// Whether an address is on the open internet, not on this computer, in this network or
/// kept for something special.
fn public(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(ip) => {
            let [a, b, c, _] = ip.octets();
            !(ip.is_private()
                || ip.is_loopback()
                || ip.is_link_local()
                || ip.is_documentation()
                || a == 0
                || (a == 100 && (64..128).contains(&b))
                || (a, b, c) == (192, 0, 0)
                || (a == 198 && (b == 18 || b == 19))
                || a >= 224)
        }
        IpAddr::V6(ip) => {
            let parts = ip.segments();
            let inner = Ipv4Addr::from(((parts[6] as u32) << 16) | parts[7] as u32);
            match parts {
                // Networks without IPv4 of their own reach it through these.
                [0x64, 0xff9b, 0, 0, 0, 0, ..] | [0, 0, 0, 0, 0, 0xffff, ..] => {
                    public(IpAddr::V4(inner))
                }
                // Tunnels hide another address inside.
                [0x2002, ..] | [0x2001, 0, ..] | [0x2001, 0xdb8, ..] => false,
                [first, ..] => first & 0xe000 == 0x2000,
            }
        }
    }
}

pub(crate) struct Guard {
    pub address: SocketAddr,
    shared: Arc<Shared>,
}

struct Shared {
    reach: Reach,
    refused: Mutex<Vec<String>>,
    closed: AtomicBool,
}

impl Guard {
    pub fn open(reach: Reach) -> Result<Self, String> {
        let failed = |e| format!("opening the way to the web: {e}");
        let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).map_err(failed)?;
        let address = listener.local_addr().map_err(failed)?;
        let shared = Arc::new(Shared {
            reach,
            refused: Mutex::default(),
            closed: AtomicBool::new(false),
        });
        let here = shared.clone();
        std::thread::spawn(move || {
            for stream in listener.incoming().flatten() {
                if here.closed.load(Ordering::Relaxed) {
                    return;
                }
                let here = here.clone();
                std::thread::spawn(move || here.talk(stream));
            }
        });
        Ok(Self { address, shared })
    }

    /// Hosts that were asked for and are not public.
    pub fn refused(&self) -> Vec<String> {
        lock(&self.shared.refused).clone()
    }
}

impl Drop for Guard {
    fn drop(&mut self) {
        self.shared.closed.store(true, Ordering::Relaxed);
        // Wakes the listener, so that it sees.
        let _ = TcpStream::connect(self.address);
    }
}

/// What is read from a connection that another thread writes to.
struct Half(Arc<TcpStream>);

impl Read for Half {
    fn read(&mut self, into: &mut [u8]) -> std::io::Result<usize> {
        (&*self.0).read(into)
    }
}

impl Shared {
    /// Both directions share the two connections. A copy of each would be two more open files, and a page
    /// with hundreds of pictures used up the 1,024 that many computers allow.
    fn talk(&self, stream: TcpStream) -> Option<()> {
        let stream = Arc::new(stream);
        let mut from = BufReader::new(Half(stream.clone()));
        let mut head = Vec::new();
        let mut limited = from.by_ref().take(HEAD);
        while !head.ends_with(b"\r\n\r\n") {
            if limited.read_until(b'\n', &mut head).ok()? == 0 {
                return None;
            }
        }
        let head = String::from_utf8_lossy(&head).into_owned();
        let (line, headers) = head.split_once("\r\n")?;
        let mut words = line.split(' ');
        let (method, target) = (words.next()?, words.next()?);
        let tunnel = method == "CONNECT";
        let (host, path) = if tunnel {
            (target, "")
        } else {
            let rest = target.strip_prefix("http://")?;
            rest.split_at(rest.find(['/', '?']).unwrap_or(rest.len()))
        };
        let there = match self.connect(host) {
            Ok(there) => Arc::new(there),
            Err(code) => {
                let answer =
                    format!("HTTP/1.1 {code}\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
                return (&*stream).write_all(answer.as_bytes()).ok();
            }
        };
        if tunnel {
            (&*stream).write_all(b"HTTP/1.1 200 OK\r\n\r\n").ok()?;
        } else {
            // One request each, so that the next is looked at too.
            let kept = headers.split("\r\n").filter(|header| {
                let name = header.split(':').next().unwrap_or("");
                !name.eq_ignore_ascii_case("connection")
                    && !name.eq_ignore_ascii_case("proxy-connection")
                    && !header.is_empty()
            });
            let kept: Vec<&str> = kept.collect();
            let slash = if path.starts_with('/') { "" } else { "/" };
            let head = format!(
                "{method} {slash}{path} HTTP/1.1\r\n{}\r\nConnection: close\r\n\r\n",
                kept.join("\r\n")
            );
            (&*there).write_all(head.as_bytes()).ok()?;
        }
        let up = there.clone();
        std::thread::spawn(move || {
            let _ = std::io::copy(&mut from, &mut &*up);
            let _ = up.shutdown(Shutdown::Write);
        });
        let _ = std::io::copy(&mut &*there, &mut &*stream);
        let _ = stream.shutdown(Shutdown::Both);
        let _ = there.shutdown(Shutdown::Both);
        Some(())
    }

    fn connect(&self, host: &str) -> Result<TcpStream, &'static str> {
        const MISSING: &str = "502 Bad Gateway";
        let port = |tail: &str| !tail.is_empty() && tail.bytes().all(|b| b.is_ascii_digit());
        let whole = match host.rsplit_once(':') {
            Some((_, tail)) if port(tail) => host.to_string(),
            _ => format!("{host}:80"),
        };
        let all: Vec<SocketAddr> = whole.to_socket_addrs().map_err(|_| MISSING)?.collect();
        if let Some(address) = all.iter().find(|address| !self.reach.allows(**address)) {
            let mut refused = lock(&self.refused);
            let told = format!("{whole} ({})", address.ip());
            if !refused.contains(&told) {
                refused.push(told);
            }
            return Err("403 Forbidden");
        }
        if let Some(proxy) = way_out().filter(|_| whole.ends_with(":443")) {
            return through(&proxy, &whole).ok_or(MISSING);
        }
        let mut open = all
            .iter()
            .map(|address| TcpStream::connect_timeout(address, CONNECT));
        open.find_map(Result::ok).ok_or(MISSING)
    }
}

/// The proxy to go through where a computer has no other way out, such as `http://127.0.0.1:3128`
/// in `OPEN_CAPTIONS_PROXY`. It has a name of its own because such a proxy looks names up once
/// more itself: that a name stays what it was is then the proxy's promise and no longer ours.
fn way_out() -> Option<String> {
    let proxy = std::env::var("OPEN_CAPTIONS_PROXY").ok()?;
    let host = proxy.strip_prefix("http://")?.trim_end_matches('/');
    Some(host.to_string())
}

fn through(proxy: &str, host: &str) -> Option<TcpStream> {
    let all = proxy.to_socket_addrs().ok()?;
    let mut there = all
        .into_iter()
        .find_map(|address| TcpStream::connect_timeout(&address, CONNECT).ok())?;
    let ask = format!("CONNECT {host} HTTP/1.1\r\nHost: {host}\r\n\r\n");
    there.write_all(ask.as_bytes()).ok()?;
    // Byte by byte, so that nothing of what follows is taken.
    let mut head = Vec::new();
    let mut byte = [0];
    while !head.ends_with(b"\r\n\r\n") {
        if head.len() > 16 << 10 || there.read(&mut byte).ok()? == 0 {
            return None;
        }
        head.push(byte[0]);
    }
    let answer = String::from_utf8_lossy(&head);
    (answer.split(' ').nth(1) == Some("200")).then_some(there)
}

fn lock<T>(what: &Mutex<T>) -> std::sync::MutexGuard<'_, T> {
    what.lock().unwrap_or_else(|e| e.into_inner())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_the_open_internet_is_public() {
        let is = |ip: &str| public(ip.parse().unwrap());
        for ip in [
            "93.184.215.14",
            "172.32.0.1",
            "100.128.0.1",
            "2606:4700::6810:84e5",
            "64:ff9b::5db8:d70e",
            "::ffff:93.184.215.14",
        ] {
            assert!(is(ip), "{ip}");
        }
        for ip in [
            "127.0.0.1",
            "0.0.0.0",
            "10.1.2.3",
            "172.16.0.1",
            "192.168.1.1",
            "169.254.169.254",
            "100.100.100.200",
            "198.18.0.1",
            "224.0.0.1",
            "255.255.255.255",
            "::1",
            "::",
            "fe80::1",
            "fd00::1",
            "ff02::1",
            "::ffff:127.0.0.1",
            "64:ff9b::a00:1",
            "2002:7f00:1::",
        ] {
            assert!(!is(ip), "{ip}");
        }
    }

    /// What the guard answers to a request, and what it says it refused.
    fn ask(reach: Reach, request: &str) -> (String, Vec<String>) {
        let guard = Guard::open(reach).unwrap();
        let mut stream = TcpStream::connect(guard.address).unwrap();
        stream.write_all(request.as_bytes()).unwrap();
        let mut answer = String::new();
        let _ = stream.read_to_string(&mut answer);
        (answer, guard.refused())
    }

    #[test]
    fn a_proxy_is_asked_for_the_host_and_may_say_no() {
        for (says, open) in [("200 OK", true), ("403 Forbidden", false)] {
            let proxy = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).unwrap();
            let address = proxy.local_addr().unwrap().to_string();
            let asked = std::thread::spawn(move || {
                let (mut stream, _) = proxy.accept().unwrap();
                let mut line = String::new();
                let mut from = BufReader::new(stream.try_clone().unwrap());
                from.read_line(&mut line).unwrap();
                let answer = format!("HTTP/1.1 {says}\r\nVia: us\r\n\r\nfirst");
                stream.write_all(answer.as_bytes()).unwrap();
                line
            });
            let there = through(&address, "a.com:443");
            assert_eq!(asked.join().unwrap(), "CONNECT a.com:443 HTTP/1.1\r\n");
            assert_eq!(there.is_some(), open);
            if let Some(mut there) = there {
                let mut rest = [0; 5];
                there.read_exact(&mut rest).unwrap();
                assert_eq!(&rest, b"first");
            }
        }
    }

    #[test]
    fn a_private_address_is_refused_by_any_name() {
        let site = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).unwrap();
        let address = site.local_addr().unwrap();
        let port = address.port();
        for host in ["127.0.0.1", "localhost", "2130706433", "[::1]"] {
            for request in [
                format!("GET http://{host}:{port}/a HTTP/1.1\r\n\r\n"),
                format!("CONNECT {host}:{port} HTTP/1.1\r\n\r\n"),
            ] {
                let (answer, refused) = ask(Reach::PUBLIC, &request);
                assert!(answer.starts_with("HTTP/1.1 403"), "{request}: {answer}");
                assert_eq!(refused.len(), 1);
            }
        }
        // The one that is let through is asked in its own words.
        let site = std::thread::spawn(move || {
            let (mut stream, _) = site.accept().unwrap();
            let mut asked = String::new();
            let mut from = BufReader::new(stream.try_clone().unwrap());
            while !asked.ends_with("\r\n\r\n") {
                from.read_line(&mut asked).unwrap();
            }
            stream
                .write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nhi")
                .unwrap();
            asked
        });
        let request = format!(
            "GET http://{address}?q HTTP/1.1\r\nHost: {address}\r\nProxy-Connection: keep-alive\r\n\r\n"
        );
        let (answer, refused) = ask(Reach::and(address), &request);
        assert!(answer.ends_with("\r\n\r\nhi"), "{answer}");
        assert!(refused.is_empty());
        let asked = site.join().unwrap();
        assert_eq!(
            asked,
            format!("GET /?q HTTP/1.1\r\nHost: {address}\r\nConnection: close\r\n\r\n")
        );
    }
}
