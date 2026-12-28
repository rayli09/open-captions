//! Work that is the same for every Chrome of a render: one does it and the others get it.
//! The page's side is `stage.once`.

use std::collections::{HashMap, HashSet};
use std::sync::{Arc, Condvar, Mutex, MutexGuard};
use std::time::Duration;

use crate::server::Answer;

/// Where pages ask for it, before its name.
const PATH: &str = "/__once/";
/// The most one piece of work may weigh.
pub(crate) const MOST: usize = 1 << 30;
/// How long an answer is held back. Not longer: a page has only a few connections, and
/// needs one to hand over what it made itself.
const HOLD: Duration = Duration::from_secs(1);

#[derive(Default)]
pub(crate) struct Once {
    state: Mutex<State>,
    changed: Condvar,
}

#[derive(Default)]
struct State {
    next: u64,
    /// Whose Chrome still runs.
    here: HashSet<u64>,
    work: HashMap<String, Work>,
}

enum Work {
    /// By this one.
    Making(u64),
    Made(Arc<Vec<u8>>),
}

/// One Chrome's part in it.
#[derive(Clone)]
pub(crate) struct Hand {
    once: Arc<Once>,
    id: u64,
}

impl Hand {
    pub fn new(once: &Arc<Once>) -> Self {
        let mut state = once.lock();
        state.next += 1;
        let id = state.next;
        state.here.insert(id);
        let once = once.clone();
        Self { once, id }
    }

    /// What was made under this name, or whether to make it or to ask again.
    pub fn get(&self, path: &str) -> Option<Answer> {
        let name = path.strip_prefix(PATH)?;
        let say = |what: &str| Some((format!("stage/{what}"), Arc::default()));
        let mut state = self.once.lock();
        for held in [false, true] {
            if !state.here.contains(&self.id) {
                break;
            }
            match state.work.get(name) {
                Some(Work::Made(body)) => return Some(("stage/made".to_string(), body.clone())),
                // One who asks again was loaded anew in the middle of it.
                Some(Work::Making(id)) if *id != self.id => {}
                _ => {
                    state.work.insert(name.to_string(), Work::Making(self.id));
                    return say("make");
                }
            }
            if !held {
                let wait = self.once.changed.wait_timeout(state, HOLD);
                state = wait.unwrap_or_else(|e| e.into_inner()).0;
            }
        }
        say("wait")
    }

    /// Takes what this one made. Nothing means that it could not: then another may try.
    pub fn put(&self, path: &str, body: &[u8]) -> Result<Answer, String> {
        let name = path
            .strip_prefix(PATH)
            .ok_or_else(|| format!("nothing is taken at {path}"))?;
        let mut state = self.once.lock();
        if body.is_empty() {
            state.work.remove(name);
        } else {
            let made = Work::Made(Arc::new(body.to_vec()));
            state.work.insert(name.to_string(), made);
        }
        self.once.changed.notify_all();
        Ok(("stage/made".to_string(), Arc::default()))
    }

    /// Its Chrome is gone: what it was making is for others to make.
    pub fn leave(&self) {
        let mut state = self.once.lock();
        state.here.remove(&self.id);
        let id = self.id;
        state
            .work
            .retain(|_, work| !matches!(work, Work::Making(by) if *by == id));
        self.once.changed.notify_all();
    }
}

impl Once {
    fn lock(&self) -> MutexGuard<'_, State> {
        self.state.lock().unwrap_or_else(|e| e.into_inner())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn one_makes_it_and_the_others_get_it() {
        let once = Arc::default();
        let [a, b, c] = [0; 3].map(|_| Hand::new(&once));
        let told = |hand: &Hand| hand.get("/__once/light").unwrap().0;
        assert!(a.get("/index.html").is_none());
        assert!(a.put("/notes", b"x").is_err());
        assert_eq!(told(&a), "stage/make");
        assert_eq!(told(&b), "stage/wait");
        // Loaded anew.
        assert_eq!(told(&a), "stage/make");
        // It could not, and then the next one went away over it.
        a.put("/__once/light", b"").unwrap();
        assert_eq!(told(&b), "stage/make");
        std::thread::scope(|s| {
            let waits = s.spawn(|| told(&c));
            b.leave();
            assert_eq!(waits.join().unwrap(), "stage/make");
        });
        assert_eq!(told(&b), "stage/wait", "one that is gone gets no work");
        c.put("/__once/light", b"rays").unwrap();
        let (kind, body) = a.get("/__once/light").unwrap();
        assert_eq!(
            (kind.as_str(), body.as_slice()),
            ("stage/made", b"rays".as_slice())
        );
    }
}
