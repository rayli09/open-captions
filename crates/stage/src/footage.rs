//! The frames of a stage's clip, read from the clip as they are asked for.

use std::collections::VecDeque;
use std::io::{BufReader, ErrorKind, Read};
use std::process::{Child, ChildStdout, Stdio};
use std::sync::{Arc, Mutex, MutexGuard};

use image::{ImageFormat, RgbImage};

use crate::clip::Stage;
use crate::once::Once;
use crate::video::{self, Info};

/// Frames kept, so that pages which draw side by side share one pass.
const KEPT: usize = 64;
/// Places in the clip read from at once: a page may hold or repeat other times.
const READERS: usize = 12;
/// A reader this many frames short of one still reads on to it.
const NEAR: u32 = 30;
/// Frames read and dropped after a jump: the first may be the wrong one.
const LEAD: u32 = 2;

pub struct Footage {
    stage: Stage,
    /// What else the pages that draw side by side share.
    pub(crate) once: Arc<Once>,
    /// None where the stage has no clip.
    info: Option<Info>,
    open: Mutex<Open>,
}

#[derive(Default)]
struct Open {
    /// Most recently used last.
    readers: Vec<Reader>,
    kept: VecDeque<(u32, Arc<Vec<u8>>)>,
}

impl Footage {
    pub fn open(stage: &Stage) -> Result<Self, String> {
        Ok(Self {
            stage: stage.clone(),
            once: Arc::default(),
            info: stage.source.as_deref().map(video::probe).transpose()?,
            open: Mutex::default(),
        })
    }

    /// One frame, as a BMP file.
    pub fn file(&self, frame: u32) -> Result<Arc<Vec<u8>>, String> {
        let mut open = self.lock();
        if let Some((_, file)) = open.kept.iter().find(|(n, _)| *n == frame) {
            return Ok(file.clone());
        }
        let near = |r: &Reader| r.next <= frame && frame - r.next < NEAR;
        let mut reader = match open.readers.iter().position(near) {
            Some(n) => open.readers.remove(n),
            None => {
                if open.readers.len() >= READERS {
                    open.readers.remove(0);
                }
                self.reader(frame)?
            }
        };
        loop {
            let n = reader.next;
            let file = reader
                .read()?
                .ok_or_else(|| self.lacks(frame))?;
            let file = Arc::new(file);
            if open.kept.len() >= KEPT {
                open.kept.pop_front();
            }
            open.kept.push_back((n, file.clone()));
            if n == frame {
                open.readers.push(reader);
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
        let mut back = NEAR;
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
