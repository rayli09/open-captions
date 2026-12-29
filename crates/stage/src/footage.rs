//! The frames of a stage's clip, read from the clip as they are asked for.

use std::collections::VecDeque;
use std::io::{BufReader, ErrorKind, Read};
use std::process::{Child, ChildStdout, Stdio};
use std::sync::{Arc, Condvar, Mutex, MutexGuard};

use image::{ImageFormat, RgbImage};

use crate::clip::Stage;
use crate::once::Once;
use crate::video::{self, Info};

/// Frames kept, so that pages which draw side by side share one pass.
const KEPT: usize = 64;
/// Places in the clip read from at once: a page may hold or repeat other times.
const READERS: usize = 12;
/// A reader this many frames short of one still reads on to it. More than a page asks for
/// ahead, and less than from one browser's frames to the next one's: those get their own.
const NEAR: u32 = 12;
/// How far before its end a clip is read to count its frames.
const BACK: u32 = 30;
/// Frames read and dropped after a jump: the first may be the wrong one.
const LEAD: u32 = 2;

pub struct Footage {
    stage: Stage,
    /// What else the pages that draw side by side share.
    pub(crate) once: Arc<Once>,
    /// None where the stage has no clip.
    info: Option<Info>,
    open: Mutex<Open>,
    /// Something was read, or a reader is free again.
    news: Condvar,
}

#[derive(Default)]
struct Open {
    /// Most recently used last.
    readers: Vec<Reader>,
    /// What each reader that is reading now gives next, by its number.
    busy: Vec<(u64, u32)>,
    count: u64,
    kept: VecDeque<(u32, Arc<Vec<u8>>)>,
}

impl Footage {
    pub fn open(stage: &Stage) -> Result<Self, String> {
        Ok(Self {
            stage: stage.clone(),
            once: Arc::default(),
            info: stage.source.as_deref().map(video::probe).transpose()?,
            open: Mutex::default(),
            news: Condvar::new(),
        })
    }

    /// One frame, as a BMP file. Readers at different places work side by side.
    pub fn file(&self, frame: u32) -> Result<Arc<Vec<u8>>, String> {
        let near = |next: u32| next <= frame && frame - next < NEAR;
        let mut open = self.lock();
        let (mut turn, idle) = loop {
            if let Some((_, file)) = open.kept.iter().find(|(n, _)| *n == frame) {
                return Ok(file.clone());
            }
            // One that is on its way there, or gets there next.
            if open.busy.iter().any(|(_, next)| near(*next)) {
                open = self.news.wait(open).unwrap_or_else(|e| e.into_inner());
                continue;
            }
            let idle = (0..open.readers.len())
                .filter(|n| near(open.readers[*n].next))
                .min_by_key(|n| frame - open.readers[*n].next)
                .map(|n| open.readers.remove(n));
            if idle.is_none() && open.readers.len() + open.busy.len() >= READERS && !open.readers.is_empty() {
                open.readers.remove(0);
            }
            open.count += 1;
            let id = open.count;
            open.busy.push((id, idle.as_ref().map_or(frame, |reader| reader.next)));
            break (Turn { footage: self, id, reader: None }, idle);
        };
        drop(open);
        turn.reader = Some(idle.map_or_else(|| self.reader(frame), Ok)?);
        loop {
            let reader = turn.reader.as_mut().ok_or("the reader is gone")?;
            let n = reader.next;
            let file = Arc::new(reader.read()?.ok_or_else(|| self.lacks(frame))?);
            let mut open = self.lock();
            if open.kept.len() >= KEPT {
                open.kept.pop_front();
            }
            open.kept.push_back((n, file.clone()));
            for (id, next) in &mut open.busy {
                if *id == turn.id {
                    *next = n + 1;
                }
            }
            drop(open);
            self.news.notify_all();
            if n == frame {
                turn.done();
                return Ok(file);
            }
        }
    }

    pub fn picture(&self, frame: u32) -> Result<RgbImage, String> {
        image::load_from_memory_with_format(&self.file(frame)?, ImageFormat::Bmp)
            .map(|p| p.to_rgb8())
            .map_err(|e| format!("reading frame {frame}: {e}"))
    }

    /// How many frames there are, given the count the clip's length promises.
    pub(crate) fn count(&self, promised: u32) -> Result<u32, String> {
        let mut back = BACK;
        loop {
            let start = promised.saturating_sub(back);
            let mut reader = self.reader(start)?;
            while reader.next < promised && reader.read()?.is_some() {}
            if reader.next > start {
                return Ok(reader.next);
            }
            if start == 0 {
                return Err(format!("{} gave no frames", self.stage.clip()?.display()));
            }
            back = back.saturating_mul(10);
        }
    }

    /// The next frame it gives is `frame`.
    fn reader(&self, frame: u32) -> Result<Reader, String> {
        let clip = self.stage.clip()?;
        let info = self.info.as_ref().ok_or("the clip was never read")?;
        let lead = frame.min(LEAD);
        let from = self.stage.from + f64::from(frame - lead) / self.stage.fps();
        let mut child = video::decode(clip, info, from, None, "")
            .args(["-f", "image2pipe", "-c:v", "bmp", "-"])
            .stdout(Stdio::piped())
            .spawn()
            .map_err(|e| format!("running ffmpeg: {e}"))?;
        let pipe = BufReader::new(child.stdout.take().ok_or("ffmpeg gave no pipe")?);
        let mut reader = Reader {
            child,
            pipe,
            next: frame,
        };
        for _ in 0..lead {
            reader.read()?;
        }
        reader.next = frame;
        Ok(reader)
    }

    fn lacks(&self, frame: u32) -> String {
        match self.stage.clip() {
            Ok(clip) => format!("{} has no frame {frame}", clip.display()),
            Err(e) => e,
        }
    }

    fn lock(&self) -> MutexGuard<'_, Open> {
        self.open.lock().unwrap_or_else(|e| e.into_inner())
    }
}

/// A reader while it reads for one frame. If that fails, nobody goes on waiting for it.
struct Turn<'a> {
    footage: &'a Footage,
    id: u64,
    reader: Option<Reader>,
}

impl Turn<'_> {
    /// Others may use the reader again.
    fn done(mut self) {
        let reader = self.reader.take();
        self.footage.lock().readers.extend(reader);
    }
}

impl Drop for Turn<'_> {
    fn drop(&mut self) {
        self.footage.lock().busy.retain(|(id, _)| *id != self.id);
        self.footage.news.notify_all();
    }
}

/// One ffmpeg, giving frame after frame.
struct Reader {
    child: Child,
    pipe: BufReader<ChildStdout>,
    next: u32,
}

impl Reader {
    /// The next frame's file, or none at the end of the clip.
    fn read(&mut self) -> Result<Option<Vec<u8>>, String> {
        // A BMP opens with "BM" and its whole length.
        let mut file = vec![0; 6];
        match self.pipe.read_exact(&mut file) {
            Err(e) if e.kind() == ErrorKind::UnexpectedEof => return Ok(None),
            done => done.map_err(|e| format!("reading a frame: {e}"))?,
        }
        let length = u32::from_le_bytes([file[2], file[3], file[4], file[5]]) as usize;
        if !file.starts_with(b"BM") || length < file.len() {
            return Err("ffmpeg gave something that is not a frame".to_string());
        }
        file.resize(length, 0);
        self.pipe
            .read_exact(&mut file[6..])
            .map_err(|e| format!("reading a frame: {e}"))?;
        self.next += 1;
        Ok(Some(file))
    }
}

impl Drop for Reader {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::video::Scratch;
    use std::process::Command;

    #[test]
    fn many_ask_at_once_and_each_gets_its_frame() {
        let folder = Scratch::new("stage");
        std::fs::create_dir_all(&folder.0).unwrap();
        let clip = folder.0.join("clip.mp4");
        // Every frame is lighter than the one before.
        let ramp = "color=black:s=64x64:r=30:d=4,geq=lum='16+N':cb=128:cr=128";
        let made = Command::new("ffmpeg")
            .args(["-v", "error", "-f", "lavfi", "-i", ramp, "-c:v", "libx264", "-qp", "0"])
            .arg(&clip)
            .status();
        assert!(made.unwrap().success());
        let blank = Stage::blank(&folder.0, (64, 64), 4.0, "30", &[]).unwrap();
        let stage = Stage { source: Some(clip), ..blank };
        let light = |footage: &Footage, frame| i32::from(footage.picture(frame).unwrap().get_pixel(9, 9).0[0]);
        let alone: Vec<i32> = (0..120).step_by(15).map(|frame| light(&Footage::open(&stage).unwrap(), frame)).collect();
        let footage = Footage::open(&stage).unwrap();
        std::thread::scope(|s| {
            for from in (0..120).step_by(15) {
                let (footage, alone) = (&footage, &alone);
                s.spawn(move || {
                    std::thread::scope(|s| {
                        for frame in from..from + 15 {
                            s.spawn(move || {
                                let own = light(footage, frame) - alone[from as usize / 15];
                                let should = f64::from(frame - from) * 255.0 / 219.0;
                                assert!((f64::from(own) - should).abs() < 1.6, "frame {frame}: {own}");
                            });
                        }
                    });
                });
            }
            // What isn't there is said, and holds nobody up.
            s.spawn(|| assert!(footage.file(500).is_err()));
        });
        assert!(footage.lock().busy.is_empty());
        std::fs::remove_dir_all(&folder.0).unwrap();
    }
}
