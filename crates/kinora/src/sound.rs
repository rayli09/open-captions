//! Web Audio, all of a piece at once, by the same steps as Blink (modules/webaudio, platform/audio), 128 samples at a time.
//! sound.js hands over the finished net of nodes as numbers; it says what is not here yet.

use std::{collections::HashMap, f32::consts::FRAC_PI_2, f64::consts::PI, io::Write, process::{Command, Stdio}, rc::Rc};

const Q: usize = 128;

/// Sides by turns of 128 samples. silent: a promise that all of it is zero, which Blink hands on so that nodes can rest.
#[derive(Clone)]
struct Bus { sides: Vec<[f32; Q]>, silent: bool }
impl Bus {
    fn new(n: usize) -> Self { Self { sides: vec![[0.; Q]; n], silent: true } }
    fn clear(&mut self, n: usize) { self.sides.resize(n, [0.; Q]); for s in &mut self.sides { s.fill(0.); } self.silent = true; }
    /// Adds another with as many sides or not (AudioBus::SumFrom).
    fn add(&mut self, from: &Bus, discrete: bool) {
        if from.silent { return; }
        self.silent = false;
        let (n, m) = (from.sides.len(), self.sides.len());
        let mut put = |to: usize, of: usize, k: f32| for (a, b) in self.sides[to].iter_mut().zip(&from.sides[of]) { *a += b * k; };
        let list: &[(usize, usize, f32)] = match (n, m) {
            _ if discrete || n == m => { for i in 0..n.min(m) { put(i, i, 1.); } return; }
            (1, 2 | 4) => &[(0, 0, 1.), (1, 0, 1.)],
            (1, 6) => &[(2, 0, 1.)],
            (2, 1) => &[(0, 0, 0.5), (0, 1, 0.5)],
            (2, 4 | 6) => &[(0, 0, 1.), (1, 1, 1.)],
            (4, 1) => &[(0, 0, 0.25), (0, 1, 0.25), (0, 2, 0.25), (0, 3, 0.25)],
            (4, 2) => &[(0, 0, 0.5), (0, 2, 0.5), (1, 1, 0.5), (1, 3, 0.5)],
            (4, 6) => &[(0, 0, 1.), (1, 1, 1.), (4, 2, 1.), (5, 3, 1.)],
            (6, 1) => &[(0, 0, HALF), (0, 1, HALF), (0, 2, 1.), (0, 4, 0.5), (0, 5, 0.5)],
            (6, 2) => &[(0, 0, 1.), (0, 2, HALF), (0, 4, HALF), (1, 1, 1.), (1, 2, HALF), (1, 5, HALF)],
            (6, 4) => &[(0, 0, 1.), (0, 2, HALF), (1, 1, 1.), (1, 2, HALF), (2, 4, 1.), (3, 5, 1.)],
            _ => { for i in 0..n.min(m) { put(i, i, 1.); } return; }
        };
        for &(to, of, k) in list { put(to, of, k); }
    }
}
const HALF: f32 = std::f32::consts::FRAC_1_SQRT_2;

struct Read<'a> { list: &'a [f64], at: usize }
impl Read<'_> {
    fn n(&mut self) -> f64 { self.at += 1; self.list[self.at - 1] }
    fn id(&mut self) -> usize { self.n() as usize }
    fn some(&mut self) -> Vec<f64> { let n = self.id(); self.at += n; self.list[self.at - n..self.at].to_vec() }
}

#[derive(Clone, Copy, PartialEq)]
enum Kind { Set, Line, Power, Target, Curve }
struct Event { kind: Kind, value: f32, time: f64, more: f64, curve: Vec<f32> }
/// A setting that may change with time (audio_param_timeline.cc).
struct Param { slow: bool, base: f32, room: (f32, f32), events: Vec<Event>, inputs: Vec<(usize, usize)>, at: usize, value: f32, now: [f32; Q], flat: bool, fresh: bool, slept: bool, next: usize }
impl Param {
    fn read(r: &mut Read) -> Self {
        let (slow, base, room) = (r.n() != 0., r.n() as f32, (r.n() as f32, r.n() as f32));
        let events = (0..r.id()).map(|_| {
            let kind = [Kind::Set, Kind::Line, Kind::Power, Kind::Target, Kind::Curve][r.id()];
            Event { kind, value: r.n() as f32, time: r.n(), more: r.n(), curve: r.some().into_iter().map(|v| v as f32).collect() }
        }).collect();
        Self { slow, base, room, events, inputs: vec![], at: 0, value: base, now: [base; Q], flat: true, fresh: true, slept: false, next: 0 }
    }
    fn one(&self) -> f32 { self.now[0] }
    /// Works out the next 128 values, or the one that holds for all of them.
    fn run(&mut self, frame: usize, rate: f64) {
        self.slept = self.next != frame;
        self.next = frame + Q;
        if self.events.is_empty() { if !self.flat { self.now = [self.base; Q]; self.flat = true; } return; }
        // One value holds for all 128, and nodes work in their simpler way, only by Blink's own rule (HasValues), not whenever it could.
        let (now, first, n) = (frame as f64 / rate, &self.events[0], self.events.len());
        let ramp = matches!(first.kind, Kind::Line | Kind::Power);
        let last = &self.events[n - 1];
        let past = self.at + 1 == n && last.kind != Kind::Target && last.kind != Kind::Curve && last.time < now;
        if !ramp && first.time > (frame + Q) as f64 / rate { self.now = [self.base; Q]; self.flat = true; return; }
        if past && (self.slow || n == 1 || !self.fresh && last.time < now - Q as f64 / rate) { self.value = last.value; self.now = [self.value; Q]; self.flat = true; return; }
        // What was to happen before anybody asked happens now.
        if self.fresh { for e in &mut self.events { e.time = e.time.max(now); } self.fresh = false; }
        let n = if self.slow { 1 } else { Q };
        let step = if self.slow { Q as f64 / rate } else { 1. / rate };
        self.fill(frame, n, rate, step);
        if self.slow { self.now = [self.now[0]; Q]; }
        self.flat = self.slow;
    }
    fn fill(&mut self, frame: usize, n: usize, rate: f64, step: f64) {
        let (mut cur, end, out) = (frame, frame + n, &mut self.now);
        let until = |time: f64| if end as f64 > time * rate { ((time * rate).ceil() as usize).min(end) } else { end };
        if self.events[0].time > cur as f64 / rate {
            let to = until(self.events[0].time);
            out[..to - frame].fill(self.base); (cur, self.value) = (to, self.base);
        }
        let mut i = self.at;
        while i < self.events.len() && cur < end {
            let now = cur as f64 / rate;
            let e = &self.events[i];
            let next = self.events.get(i + 1);
            if let Some(next) = next && next.time * rate < cur as f64 {
                let at = e.time * rate;
                if !(e.kind == Kind::Set && at <= cur as f64 && (cur as f64) < at + 1.) { self.at = i + 1; if self.slept && next.time * rate < frame as f64 && e.kind != Kind::Target { self.value = e.value; } i += 1; continue; }
            }
            let ramp = next.map(|e| e.kind).filter(|k| matches!(k, Kind::Line | Kind::Power));
            // How a way towards a target goes on from where it was a moment ago, or begins between two samples.
            let soft = |value: f32, e: &Event| {
                let at = e.time * rate;
                if e.more == 0. { e.value }
                else if at <= cur as f64 && (cur as f64) < at + 1. { e.value + (value - e.value) * (-(now - e.time) / e.more).exp() as f32 }
                else { value + (e.value - value) * (1. - (-step / e.more).exp()) as f32 }
            };
            if e.kind == Kind::Target && ramp.is_some() {
                let value = soft(self.value, e);
                self.events[i] = Event { kind: Kind::Set, value, time: now, more: 0., curve: vec![] };
                continue;
            }
            let to = next.map_or(end, |e| until(e.time));
            let place = cur - frame..to.max(cur) - frame;
            let (v1, t1, kind_) = (e.value, e.time, e.kind);
            match (ramp, next) {
                (Some(kind), Some(e2)) => {
                    let (v2, t2) = (e2.value, e2.time);
                    for (j, o) in out[place].iter_mut().enumerate() {
                        let x = ((cur + j) as f64 / rate - t1) / (t2 - t1);
                        *o = if t2 <= t1 { v2 } else if kind == Kind::Line { if n == 1 { (f64::from(v1) + f64::from(v2 - v1) * ((cur + j) as f64 / rate - t1) / (t2 - t1)) as f32 } else { v1 + (v2 - v1) * x as f32 } } else if v1 * v2 <= 0. { v1 } else { (f64::from(v1) * (f64::from(v2) / f64::from(v1)).powf(x)) as f32 };
                    }
                }
                _ => match e.kind {
                    Kind::Target => {
                        let mut v = soft(self.value, e);
                        // Near enough: from here on it is there.
                        let there = now > e.time + 10. * e.more || (e.value - v).abs() < 4.539_993e-5 * if e.value == 0. { 1. } else { v.abs() };
                        if there { v = e.value; }
                        let k = if e.more == 0. { 1. } else { (1. - (-step / e.more).exp()) as f32 };
                        for o in &mut out[place] { *o = v; v += (e.value - v) * k; }
                        if there { self.events[i] = Event { kind: Kind::Set, value: v, time: now, more: 0., curve: vec![] }; }
                    }
                    Kind::Curve => {
                        let last = e.curve.len() - 1;
                        for (j, o) in out[place].iter_mut().enumerate() {
                            let x = ((cur + j) as f64 / rate - t1).max(0.) / e.more * last as f64;
                            *o = if x >= last as f64 { e.curve[last] } else { let k = x as usize; e.curve[k] + (e.curve[k + 1] - e.curve[k]) * (x - k as f64) as f32 };
                        }
                    }
                    _ => out[place].fill(v1),
                },
            }
            if to > cur { self.value = out[to - frame - 1]; } else if matches!(kind_, Kind::Set | Kind::Line | Kind::Power) { self.value = v1; }
            cur = to.max(cur);
            if cur < end { i += 1; self.at = i.min(self.events.len() - 1); }
        }
        if cur < end { out[cur - frame..n].fill(self.value); }
    }
    /// What other nodes send into it comes on top, and all of it stays in its room.
    fn close(&mut self, sum: Option<&Bus>) {
        if let Some(b) = sum && !b.silent {
            if self.slow { self.now = [self.now[0] + b.sides[0][0]; Q]; } else { for (a, b) in self.now.iter_mut().zip(&b.sides[0]) { *a += b; } self.flat = false; }
        } else if !self.inputs.is_empty() && self.events.is_empty() { self.now = [self.base; Q]; self.flat = true; }
        for v in &mut self.now { *v = if v.is_nan() { self.base } else { v.clamp(self.room.0, self.room.1) }; }
    }
}

/// When a source plays (audio_scheduled_source_handler.cc). None: not in these 128 samples. Else from which to which, and how far the true start lies before the first.
#[derive(Clone, Copy)]
struct Times { start: f64, end: f64, exact: bool }
impl Times {
    fn frame(time: f64, rate: f64) -> f64 { ((time * rate * 1024.).round() / 1024.).ceil() }
    /// exact: a wave starts at the very next sample; for others a hair past one still counts as that one.
    fn first(&self, rate: f64) -> f64 { if self.exact { (self.start * rate).ceil() } else { Self::frame(self.start, rate) } }
    fn over(&self, frame: usize, rate: f64) -> bool { self.end.is_finite() && Self::frame(self.end, rate) <= frame as f64 }
    fn here(&self, frame: usize, rate: f64) -> Option<(usize, usize, f64)> {
        if !self.start.is_finite() || self.over(frame, rate) { return None; }
        let (now, first) = (frame as f64, self.first(rate));
        if first >= now + Q as f64 { return None; }
        let last = if self.end.is_finite() { (Self::frame(self.end, rate) - now).clamp(0., Q as f64) as usize } else { Q };
        let from = (first - now).max(0.) as usize;
        (from < last).then_some((from, last, if first >= now { self.start * rate - first } else { 0. }))
    }
}

/// One turn of a wave in tables with fewer and fewer overtones (periodic_wave.cc).
struct Wave { real: Vec<f32>, imag: Vec<f32>, size: usize, scale: Option<f32>, tables: Vec<Vec<f32>>, lowest: f32 }
impl Wave {
    const CENTS: f32 = 400.;
    fn new(real: Vec<f32>, imag: Vec<f32>, plain: bool, rate: f64) -> Self {
        let size = if rate <= 24000. { 2048 } else if rate <= 88200. { 4096 } else { 16384 };
        Self { real, imag, size, scale: plain.then_some(1.), tables: vec![vec![]; (0.5 + 3. * (size as f32).log2()) as usize], lowest: (rate * 0.5) as f32 / (size / 2) as f32 }
    }
    fn known(kind: usize, rate: f64) -> Self {
        let imag = (0..2048 * if rate > 88200. { 4 } else { 1 }).map(|n| {
            if n == 0 { return 0.; }
            let (k, odd) = (2. / (n as f32 * std::f32::consts::PI), n % 2 == 1);
            match kind { 0 => f32::from(n == 1), 1 => if odd { 2. * k } else { 0. }, 2 => k * if odd { 1. } else { -1. }, _ => if odd { 2. * k * k * if (n - 1) / 2 % 2 == 1 { -1. } else { 1. } } else { 0. } }
        }).collect::<Vec<_>>();
        Self::new(vec![0.; imag.len()], imag, false, rate)
    }
    fn make(&mut self, range: usize) {
        if !self.tables[range].is_empty() { return; }
        let half = self.size / 2;
        let most = ((-(range as f32) * Self::CENTS / 1200.).exp2() * half as f32) as usize;
        let mut z = vec![(0f64, 0f64); self.size];
        for (k, (z, (re, im))) in z.iter_mut().zip(self.real.iter().zip(&self.imag)).enumerate().take(half.min(most + 1)).skip(1) { let _ = k; *z = (f64::from(*re), -f64::from(*im)); }
        fourier(&mut z, true);
        let mut table: Vec<f32> = z.iter().map(|z| z.0 as f32).collect();
        if range == 0 && self.scale.is_none() { let peak = table.iter().fold(0f32, |a, b| a.max(b.abs())); self.scale = Some(if peak > 0. { 1. / peak } else { 1. }); }
        if self.scale.is_none() { self.make(0); }
        let k = self.scale.unwrap();
        for v in &mut table { *v *= k; }
        self.tables[range] = table;
    }
    /// The two tables a pitch lies between, more overtones first, and how near it is to the second.
    fn at(&self, pitch: f32) -> (usize, usize, f32) {
        let ratio = if pitch.abs() > 0. { pitch.abs() / self.lowest } else { 0.5 };
        let most = self.tables.len() - 1;
        let place = (1. + ratio.log2() * 1200. / Self::CENTS).clamp(0., most as f32);
        let i = place as usize;
        (i, (i + 1).min(most), place - i as f32)
    }
    /// One value: between two neighbours, or from more of them where the wave is slow.
    fn value(table: &[f32], place: f64, step: f32) -> f32 {
        let (mask, i) = (table.len() - 1, place as usize);
        let t = (place - i as f64) as f32;
        let p = |k: isize| table[(i as isize + k) as usize & mask];
        if step >= 0.3 { (1. - t) * p(0) + t * p(1) }
        else if step >= 0.16 { 0.5 * t * (t - 1.) * p(-1) + (1. - t * t) * p(0) + 0.5 * t * (t + 1.) * p(1) }
        else { let s = t * t; t * (s - 1.) * (t - 2.) / 24. * p(-2) - t * (t - 1.) * (s - 4.) / 6. * p(-1) + (s - 1.) * (s - 4.) / 4. * p(0) - t * (t + 1.) * (s - 4.) / 6. * p(1) + t * (s - 1.) * (t + 2.) / 24. * p(2) }
    }
}
/// A Fourier transform in place, not scaled.
fn fourier(z: &mut [(f64, f64)], back: bool) {
    let n = z.len();
    let mut j = 0;
    for i in 1..n { let mut bit = n >> 1; while j & bit != 0 { j ^= bit; bit >>= 1; } j |= bit; if i < j { z.swap(i, j); } }
    let mut len = 2;
    while len <= n {
        let turn = 2. * PI / len as f64 * if back { 1. } else { -1. };
        let around: Vec<(f64, f64)> = (0..len / 2).map(|k| { let (s, c) = (turn * k as f64).sin_cos(); (c, s) }).collect();
        for part in z.chunks_exact_mut(len) {
            let (a, b) = part.split_at_mut(len / 2);
            for ((a, b), w) in a.iter_mut().zip(b).zip(&around) {
                let t = (b.0 * w.0 - b.1 * w.1, b.0 * w.1 + b.1 * w.0);
                (*a, *b) = ((a.0 + t.0, a.1 + t.1), (a.0 - t.0, a.1 - t.1));
            }
        }
        len *= 2;
    }
}

/// What an echo's answer is multiplied by so that all of them sound about as loud (reverb.cc).
fn evened(sides: &[Rc<Vec<f32>>], rate: f32) -> f32 {
    let sum: f32 = sides.iter().map(|s| { let mut v = 0.; unsafe { vDSP_svesq(s.as_ptr(), 1, &mut v, s.len()) }; v }).sum();
    let power = (sum / (sides.len() * sides.first().map_or(1, |s| s.len())) as f32).sqrt();
    1. / if power.is_finite() { power.max(0.000_125) } else { 0.000_125 } * 0.001_258_925_4 * (44100. / rate)
}

#[cfg(not(target_os = "macos"))]
use crate::mac::vdsp::{vDSP_create_fftsetup, vDSP_fft_zrip, vDSP_svesq, vDSP_zvma};
#[cfg(target_os = "macos")]
unsafe extern "C" {
    fn vDSP_svesq(a: *const f32, ia: isize, c: *mut f32, n: usize);
    fn vDSP_create_fftsetup(log2n: usize, radix: i32) -> *const std::ffi::c_void;
    fn vDSP_fft_zrip(setup: *const std::ffi::c_void, z: *mut Split, stride: isize, log2n: usize, direction: i32);
    fn vDSP_zvma(a: *const Split, ia: isize, b: *const Split, ib: isize, c: *const Split, ic: isize, d: *mut Split, id: isize, n: usize);
}
#[repr(C)]
pub struct Split { pub real: *mut f32, pub imag: *mut f32 }
/// Half a transform of real numbers, as Accelerate packs it: the first imaginary part is the highest real one.
#[derive(Clone)]
struct Half { re: Vec<f32>, im: Vec<f32> }
impl Half {
    fn new(n: usize) -> Self { Self { re: vec![0.; n], im: vec![0.; n] } }
    fn split(&mut self) -> Split { Split { real: self.re.as_mut_ptr(), imag: self.im.as_mut_ptr() } }
    /// Of n samples and as many zeros.
    fn of(samples: &[f32], n: usize, setup: *const std::ffi::c_void) -> Self {
        let mut h = Self::new(n);
        for (i, v) in samples.iter().enumerate() { if i % 2 == 0 { h.re[i / 2] = *v; } else { h.im[i / 2] = *v; } }
        unsafe { vDSP_fft_zrip(setup, &mut h.split(), 1, n.ilog2() as usize + 1, 1); }
        h
    }
}
/// One size of blocks of an echo: it takes care of the part of the answer that is at least a block away.
struct Echo { size: usize, late: usize, setup: *const std::ffi::c_void, parts: Vec<Half>, before: Vec<Half>, turn: usize, fresh: Vec<f32>, tail: Vec<f32> }
impl Echo {
    fn new(answer: &[f32], size: usize, from: usize) -> Self {
        let setup = unsafe { vDSP_create_fftsetup(size.ilog2() as usize + 1, 0) };
        let parts: Vec<_> = answer.chunks(size).map(|p| Half::of(p, size, setup)).collect();
        Self { size, late: Q + from - size, setup, before: vec![Half::new(size); parts.len()], parts, turn: 0, fresh: Vec::with_capacity(size), tail: vec![0.; size * 2] }
    }
    /// Takes 128 samples; whenever a block is full, adds what comes of it to `out`, from its first place on.
    fn take(&mut self, from: &[f32], out: &mut dyn FnMut(usize, f32)) {
        self.fresh.extend_from_slice(from);
        if self.fresh.len() < self.size { return; }
        let n = self.parts.len();
        if n > 0 {
            self.turn = (self.turn + n - 1) % n;
            self.before[self.turn] = Half::of(&self.fresh, self.size, self.setup);
            let mut sum = Half::new(self.size);
            let (mut low, mut high) = (0f32, 0f32);
            for (i, p) in self.parts.iter_mut().enumerate() {
                let b = &mut self.before[(self.turn + i) % n];
                low += p.re[0] * b.re[0]; high += p.im[0] * b.im[0];
                let (p, b) = (p.split(), b.split());
                let mut s = sum.split();
                unsafe { vDSP_zvma(&p, 1, &b, 1, &Split { real: s.real, imag: s.imag }, 1, &mut s, 1, self.size); }
            }
            (sum.re[0], sum.im[0]) = (low, high);
            unsafe { vDSP_fft_zrip(self.setup, &mut sum.split(), 1, self.size.ilog2() as usize + 1, -1); }
            // Forward gives twice what it should, twice over; back it is size times two.
            let k = 1. / (8. * self.size as f32);
            let at = |i: usize| if i.is_multiple_of(2) { sum.re[i / 2] } else { sum.im[i / 2] };
            for i in 0..self.size { out(self.late + i, at(i) * k + self.tail[i]); self.tail[i] = at(self.size + i) * k; }
        }
        self.fresh.clear();
    }
}
/// One side's echo: small blocks for its beginning, larger ones for what comes later.
struct Hall { echoes: Vec<Echo>, coming: Vec<f32>, at: usize }
impl Hall {
    fn new(answer: &[f32]) -> Self {
        let (mut echoes, mut from) = (vec![], 0);
        for (size, to) in [(Q, 1024), (1024, 8192), (8192, usize::MAX)] { let part = &answer[from.min(answer.len())..to.min(answer.len())]; if part.is_empty() { break; } echoes.push(Echo::new(part, size, from)); from = to; }
        Self { echoes, coming: vec![0.; 32768], at: 0 }
    }
    fn run(&mut self, from: &[f32; Q], out: &mut [f32; Q]) {
        let (now, n) = (self.at, self.coming.len());
        for e in &mut self.echoes {
            let coming = &mut self.coming;
            e.take(from, &mut |i, v| coming[(now + i) % n] += v);
        }
        for (i, o) in out.iter_mut().enumerate() { let p = (now + i) % n; *o = std::mem::take(&mut self.coming[p]); }
        self.at = (now + Q) % n;
    }
}

/// b0 b1 b2 a1 a2 of a filter (biquad.cc), and what it remembers.
type Five = [f64; 5];
fn filter(kind: usize, f: f64, q: f64, db: f64) -> Five {
    let (q, w) = (if kind < 2 { q } else { q.max(0.) }, PI * f);
    let a = 10f64.powf(db / 40.);
    let of = |b0: f64, b1: f64, b2: f64, a0: f64, a1: f64, a2: f64| { let k = 1. / a0; [b0 * k, b1 * k, b2 * k, a1 * k, a2 * k] };
    let (pass, none, all) = ([1., 0., 0., 0., 0.], [0.; 5], [a * a, 0., 0., 0., 0.]);
    let (s, k) = w.sin_cos();
    let inside = f > 0. && f < 1.;
    match kind {
        0 | 1 => {
            if f >= 1. { return if kind == 0 { pass } else { none }; }
            if f <= 0. { return if kind == 0 { none } else { pass }; }
            let alpha = s / (2. * 10f64.powf(q / 20.));
            if kind == 0 { let b = (1. - k) / 2.; of(b, 2. * b, b, 1. + alpha, -2. * k, 1. - alpha) } else { let b = (1. + k) / 2.; of(b, -2. * b, b, 1. + alpha, -2. * k, 1. - alpha) }
        }
        2 => if !inside { none } else if q > 0. { let alpha = s / (2. * q); of(alpha, 0., -alpha, 1. + alpha, -2. * k, 1. - alpha) } else { pass },
        3 | 4 => {
            let low = kind == 3;
            if f >= 1. { return if low { all } else { pass }; }
            if f <= 0. { return if low { pass } else { all }; }
            let k2 = 2. * a.sqrt() * 0.5 * s * 2f64.sqrt();
            let (p, m) = (a + 1., a - 1.);
            if low { of(a * (p - m * k + k2), 2. * a * (m - p * k), a * (p - m * k - k2), p + m * k + k2, -2. * (m + p * k), p + m * k - k2) }
            else { of(a * (p + m * k + k2), -2. * a * (m + p * k), a * (p + m * k - k2), p - m * k + k2, 2. * (m - p * k), p - m * k - k2) }
        }
        5 => if !inside { pass } else if q > 0. { let alpha = s / (2. * q); of(1. + alpha * a, -2. * k, 1. - alpha * a, 1. + alpha / a, -2. * k, 1. - alpha / a) } else { all },
        6 => if !inside { pass } else if q > 0. { let alpha = s / (2. * q); of(1., -2. * k, 1., 1. + alpha, -2. * k, 1. - alpha) } else { none },
        _ => if !inside { pass } else if q > 0. { let alpha = s / (2. * q); of(1. - alpha, -2. * k, 1. + alpha, 1. + alpha, -2. * k, 1. - alpha) } else { [-1., 0., 0., 0., 0.] },
    }
}

fn to_db(v: f32) -> f32 { if v == 0. { -1000. } else { 20. * v.log10() } }
fn from_db(v: f32) -> f32 { 10f32.powf(0.05 * v) }
/// dynamics_compressor.cc.
struct Press { asked: [f32; 3], line: f32, slope: f32, knee_db: f32, knee: f32, y_db: f32, k: f32, seen: f32, gain: f32, most: f32, before: Vec<Vec<f32>>, at: usize, delay: usize }
impl Press {
    fn new(rate: f64) -> Self { Self { asked: [f32::NAN; 3], line: 0., slope: 0., knee_db: 0., knee: 0., y_db: 0., k: 0., seen: 0., gain: 1., most: -1., before: vec![], at: 0, delay: ((0.006 * rate) as usize).min(1023) } }
    fn bend(&self, x: f32, k: f32) -> f32 { if x < self.line { x } else { self.line + (1. - (-k * (x - self.line)).exp()) / k } }
    fn shape(&self, x: f32) -> f32 { if x < self.knee { self.bend(x, self.k) } else { from_db(self.y_db + self.slope * (to_db(x) - self.knee_db)) } }
    fn set(&mut self, threshold: f32, knee: f32, ratio: f32) {
        if self.asked == [threshold, knee, ratio] { return; }
        self.asked = [threshold, knee, ratio];
        (self.line, self.slope) = (from_db(threshold), 1. / ratio);
        let x = from_db(threshold + knee);
        let (mut low, mut high, mut k) = (0.1f32, 10000f32, 5f32);
        for _ in 0..15 {
            let steep = if x < self.line { 1. } else { let x2 = (f64::from(x) * 1.001) as f32; (to_db(self.bend(x2, k)) - to_db(self.bend(x, k))) / (to_db(x2) - to_db(x)) };
            if steep < self.slope { high = k; } else { low = k; }
            k = (low * high).sqrt();
        }
        (self.knee_db, self.knee) = (threshold + knee, from_db(threshold + knee));
        (self.y_db, self.k) = (to_db(self.bend(self.knee, k)), k);
    }
    fn run(&mut self, from: &Bus, to: &mut Bus, p: [f32; 5], rate: f32) {
        let [threshold, knee, ratio, attack, release] = p;
        self.set(threshold, knee, ratio);
        self.before.resize(from.sides.len(), vec![0.; 1024]);
        let up = (1. / self.shape(1.)).powf(0.6);
        let (attack, release) = (attack.max(0.001) * rate, rate * release);
        let after = 0.0025 * rate;
        let [y1, y2, y3, y4] = [0.09f32, 0.16, 0.42, 0.98].map(|z| f64::from(release * z));
        let a = (0.9999999999999998 * y1 + 1.8432219684323923e-16 * y2 - 1.9373394351676423e-16 * y3 + 8.824516011816245e-18 * y4) as f32;
        let b = (-1.5788320352845888 * y1 + 2.3305837032074286 * y2 - 0.9141194204840429 * y3 + 0.1623677525612032 * y4) as f32;
        let c = (0.5334142869106424 * y1 - 1.272736789213631 * y2 + 0.9258856042207512 * y3 - 0.18656310191776226 * y4) as f32;
        let d = (0.08783463138207234 * y1 - 0.1694162967925622 * y2 + 0.08588057951595272 * y3 - 0.00429891410546283 * y4) as f32;
        let e = (-0.042416883008123074 * y1 + 0.1115693827987602 * y2 - 0.09764676325265872 * y3 + 0.028494263462021576 * y4) as f32;
        for part in 0..Q / 32 {
            let wanted = self.seen.asin() / FRAC_PI_2;
            let back = wanted > self.gain;
            let mut off = if wanted == 0. { if back { -1. } else { 1. } } else { to_db(self.gain / wanted) };
            let pace = if back {
                self.most = -1.;
                if !off.is_finite() { off = -1.; }
                let x = 0.25 * (off.clamp(-12., 0.) + 12.);
                let (x2, x3) = (x * x, x * x * x);
                from_db(5. / (a + b * x + c * x2 + d * x3 + e * x2 * x2))
            } else {
                if !off.is_finite() { off = 1.; }
                if self.most == -1. || self.most < off { self.most = off; }
                1. - (0.25 / self.most.max(0.5)).powf(1. / attack)
            };
            for i in part * 32..part * 32 + 32 {
                let mut loud = 0f32;
                for (s, b) in from.sides.iter().zip(&mut self.before) { b[self.at] = s[i]; loud = loud.max(s[i].abs()); }
                let less = if loud <= 0.0001 { 1. } else { self.shape(loud) / loud };
                let quick = if less > self.seen { from_db((-to_db(less)).max(2.) / after) - 1. } else { 1. };
                self.seen = (self.seen + (less - self.seen) * quick).min(1.);
                if !self.seen.is_finite() { self.seen = 1.; }
                if pace < 1. { self.gain += (wanted - self.gain) * pace; } else { self.gain = (self.gain * pace).min(1.); }
                let k = up * (FRAC_PI_2 * self.gain).sin();
                for (t, b) in to.sides.iter_mut().zip(&self.before) { t[i] = b[(self.at + 1024 - self.delay) & 1023] * k; }
                self.at = (self.at + 1) & 1023;
            }
        }
    }
}

/// Makes a sound twice as fine, or half as fine, for a bent curve that adds overtones (up_sampler.cc, down_sampler.cc).
struct Finer { kernel: Vec<f32>, before: Vec<f32>, up: bool }
impl Finer {
    fn new(up: bool) -> Self {
        let (n, by) = (if up { 128 } else { 256 }, if up { -0.5 } else { 0. });
        let one = |i: usize| {
            let s = PI * (i as f64 - n as f64 / 2. - by) * if up { 1. } else { 0.5 };
            let x = (i as f64 - by) / n as f64;
            (if s == 0. { 1. } else { s.sin() / s }) * (0.42 - 0.5 * (2. * PI * x).cos() + 0.08 * (4. * PI * x).cos()) * if up { 1. } else { 0.5 }
        };
        Self { kernel: (0..n).filter(|i| up || i % 2 == 1).map(|i| one(i) as f32).collect(), before: vec![0.; 256], up }
    }
    fn run(&mut self, from: &[f32]) -> Vec<f32> {
        let old = self.before.len();
        self.before.extend_from_slice(from);
        let (b, k) = (&self.before, &self.kernel);
        let out = if self.up {
            (0..from.len()).flat_map(|i| { let at = old + i; [b[at - 64], k.iter().enumerate().map(|(j, k)| k * b[at - j]).sum()] }).collect()
        } else {
            // Every other sample lies on one of the kernel's zeros, but for its middle.
            (0..from.len() / 2).map(|i| { let at = old + 2 * i; 0.5 * b[at - 128] + k.iter().enumerate().map(|(j, k)| k * b[at - 1 - 2 * j]).sum::<f32>() }).collect()
        };
        self.before.drain(..from.len());
        out
    }
}
struct Bend { curve: Vec<f32>, steps: usize }

enum What {
    Pass, Gain, Merger, Splitter, Constant(Times), Pan, Press(Box<Press>),
    Wave { times: Times, wave: Rc<std::cell::RefCell<Wave>>, place: f64 },
    Play { times: Times, sides: Vec<Rc<Vec<f32>>>, speed: f64, turning: bool, turn: (f64, f64), end: f64, place: f64, done: bool },
    Filter { kind: usize, rest: Vec<[f64; 4]> },
    Rational { b: Vec<f64>, a: Vec<f64>, rest: Vec<(Vec<f64>, Vec<f64>)> },
    Hall { halls: Vec<Hall>, length: f64, one: bool },
    Bend(Bend, Vec<Vec<[Finer; 2]>>),
    Delay { room: usize, before: Vec<Vec<f32>>, at: usize, most: f64 },
}
struct Node { what: What, inputs: Vec<Input>, count: usize, mode: usize, discrete: bool, params: Vec<Param>, from: Vec<Bus>, heard: f64, to: Vec<(usize, usize, usize)>, dead: bool, tones: bool, rests: bool }
/// What goes into a node at one place: the wires from nodes at work, and how many wires with how many sides come from others that will wake later.
#[derive(Default)]
struct Input { live: Vec<(usize, usize)>, waiting: Vec<usize> }
impl Node {
    fn times(&self) -> Option<&Times> { match &self.what { What::Constant(t) | What::Wave { times: t, .. } | What::Play { times: t, .. } => Some(t), _ => None } }
    /// Whether it can still be heard once nothing comes in.
    fn rings(&self) -> bool { matches!(self.what, What::Press(_) | What::Filter { .. } | What::Rational { .. } | What::Hall { .. } | What::Bend(..) | What::Delay { .. }) }
}

/// Nodes are kept in the order in which they work, each after all that it hears. One that has nothing to do yet sleeps, one that is over is gone.
pub struct Sound { nodes: Vec<Node>, outs: Vec<Vec<Bus>>, active: Vec<usize>, later: Vec<(usize, usize)>, over: Vec<usize>, last: usize, rate: f64, frame: usize, frames: usize, sides: usize }
impl Sound {
    /// list: what sound.js wrote; samples: the sides of all its buffers.
    pub fn new(list: &[f64], samples: Vec<Vec<f32>>) -> Self {
        let samples: Vec<_> = samples.into_iter().map(Rc::new).collect();
        let mut r = Read { list, at: 0 };
        let (frames, sides, rate, n) = (r.id(), r.id(), r.n(), r.id());
        let mut waves: HashMap<Vec<u64>, Rc<std::cell::RefCell<Wave>>> = HashMap::new();
        let mut outputs = vec![];
        let mut nodes: Vec<Node> = (0..n).map(|_| {
            let [kind, inputs, gives, count, mode, discrete] = std::array::from_fn(|_| r.id());
            outputs.push(gives);
            let mut params: Vec<_> = (0..r.id()).map(|_| Param::read(&mut r)).collect();
            let m = r.some();
            let times = |m: &[f64]| Times { start: m[0], end: m[1], exact: kind == 7 };
            let singles = |m: &[f64]| m.iter().map(|v| *v as f32).collect::<Vec<_>>();
            let what = match kind {
                0 => What::Pass, 1 => What::Gain, 2 => What::Merger, 3 => What::Splitter, 4 => What::Constant(times(&m)), 5 => What::Pan, 6 => What::Press(Box::new(Press::new(rate))),
                // start, end, 0 to 3 for a known shape; or 4, whether as it is, how many, the cosines, the sines.
                7 => {
                    let wave = waves.entry(m[2..].iter().map(|v| v.to_bits()).collect()).or_insert_with(|| Rc::new(std::cell::RefCell::new(if m[2] < 4. { Wave::known(m[2] as usize, rate) } else { let k = m[4] as usize; Wave::new(singles(&m[5..5 + k]), singles(&m[5 + k..]), m[3] != 0., rate) })));
                    What::Wave { times: times(&m), wave: wave.clone(), place: 0. }
                }
                // start, end, offset, duration, turning, from, to, rate of the buffer, its sides.
                8 => {
                    let sides: Vec<_> = m[8..].iter().map(|i| samples[*i as usize].clone()).collect();
                    let (length, own) = (sides.first().map_or(0, |s| s.len()) as f64, m[7]);
                    let place = ((m[2] * own * 1024.).round() / 1024.).round();
                    let end = if m[3].is_finite() && m[4] == 0. { (place + (m[3] * own).ceil()).min(length) } else { length };
                    What::Play { times: times(&m), speed: own / rate, turning: m[4] != 0., turn: (m[5] * own, if m[6] == 0. { length } else { m[6] * own }), end, place, done: length == 0., sides }
                }
                9 => What::Filter { kind: m[0] as usize, rest: vec![] },
                10 => { let k = m[0] as usize; What::Rational { b: m[1..=k].to_vec(), a: m[1 + k..].to_vec(), rest: vec![] } }
                // Whether the answer is brought to an even loudness, then its sides.
                11 => {
                    let answers: Vec<_> = m[1..].iter().map(|i| samples[*i as usize].clone()).collect();
                    let loud = if m[0] == 0. { 1. } else { evened(&answers, rate as f32) };
                    // One answer serves two sides, each of which has its own past.
                    let halls = answers.iter().chain((answers.len() == 1).then(|| &answers[0])).map(|a| Hall::new(&a.iter().map(|v| v * loud).collect::<Vec<_>>())).collect();
                    What::Hall { one: answers.len() == 1, length: answers.first().map_or(0, |a| a.len()) as f64 / rate, halls }
                }
                12 => What::Bend(Bend { curve: singles(&m[1..]), steps: m[0] as usize }, vec![]),
                _ => { let room = (m[0] * rate).ceil() as usize + Q + 1; What::Delay { room, before: vec![], at: 0, most: m[0] } }
            };
            let inputs = (0..inputs).map(|_| Input::default()).collect::<Vec<_>>();
            // Only the settings of a source are looked at no sooner than it plays.
            if !matches!(what, What::Constant(_) | What::Wave { .. } | What::Play { .. }) { for p in &mut params { p.fresh = false; } }
            Node { what, from: inputs.iter().map(|_| Bus::new(1)).collect(), inputs, count, mode, discrete: discrete != 0, params, heard: 0., to: vec![], dead: false, tones: false, rests: false }
        }).collect();
        let wires: Vec<[usize; 4]> = (0..r.id()).map(|_| std::array::from_fn(|_| r.id())).collect();
        // The order: a walk against the wires from the end of it all, each node after what it hears.
        let mut into = vec![vec![]; n];
        for w in &wires { into[w[2]].push(w[0]); }
        let (mut place, mut order, mut walk) = (vec![usize::MAX; n], vec![], vec![(0, 0)]);
        place[0] = 0;
        while let Some((i, k)) = walk.last_mut() {
            if let Some(&next) = into[*i].get(*k) { *k += 1; if place[next] == usize::MAX { place[next] = 0; walk.push((next, 0)); } } else { place[*i] = order.len(); order.push(*i); walk.pop(); }
        }
        let mut nodes: Vec<Node> = { let mut all: Vec<_> = nodes.drain(..).map(Some).collect(); order.iter().map(|i| all[*i].take().unwrap()).collect() };
        for [from, out, to, into] in wires {
            let (from, to) = (place[from], place[to]);
            nodes[from].to.push((out, to, into));
            if into >= 100 { nodes[to].params[into - 100].inputs.push((from, out)); } else { nodes[to].inputs[into].live.push((from, out)); }
        }
        let outs = order.iter().map(|i| vec![Bus::new(1); outputs[*i]]).collect();
        let mut all = Self { last: nodes.len() - 1, active: (0..nodes.len()).collect(), nodes, outs, later: vec![], over: vec![], rate, frame: 0, frames, sides };
        all.sleep();
        all
    }

    /// Finds out from when on each node has to work.
    fn sleep(&mut self) {
        let (n, rate) = (self.nodes.len(), self.rate);
        let begin = |f: f64| if f.is_finite() { f.max(0.) as usize / Q * Q } else { usize::MAX };
        // From when on anything can come out of it, and from when on anybody asks.
        let mut wake: Vec<usize> = self.nodes.iter().map(|n| match n.times() {
            Some(t) => begin(t.first(rate)),
            None if matches!(n.what, What::Press(_)) => 0,
            // A way towards a target is walked step by step.
            None => n.params.iter().flat_map(|p| &p.events).filter(|e| e.kind == Kind::Target).map(|e| begin(e.time * rate)).min().unwrap_or(usize::MAX),
        }).collect();
        let mut asked = vec![usize::MAX; n];
        asked[self.last] = 0;
        loop {
            let before = (wake.clone(), asked.clone());
            for i in 0..n { if self.nodes[i].times().is_none() { wake[i] = self.nodes[i].inputs.iter().flat_map(|l| &l.live).map(|w| wake[w.0]).min().unwrap_or(usize::MAX).min(wake[i]); } }
            for i in (0..n).rev() { for &(_, to, _) in &self.nodes[i].to { asked[i] = asked[i].min(if self.nodes[to].times().is_some() { asked[to].max(wake[to]) } else { asked[to] }); } }
            if before == (wake.clone(), asked.clone()) { break; }
        }
        wake[self.last] = 0;
        // What only sets a source, as a slow wave does, stands still whenever none of its sources plays.
        for i in (0..self.last).rev() { let n = &self.nodes; let tones = !n[i].to.is_empty() && n[i].to.iter().all(|&(_, to, _)| n[to].tones || n[to].times().is_some()); self.nodes[i].tones = tones; }
        // All work once, which also tells how many sides each gives. A source that nobody asks yet stays at its beginning: a slow wave, say, for a tone that comes later.
        for i in 0..n {
            if self.nodes[i].times().is_some() && wake[i].max(asked[i]) > 0 { let sides = if let What::Play { sides, .. } = &self.nodes[i].what { sides.len().max(1) } else { 1 }; self.outs[i][0].clear(sides); } else { self.work(i); }
        }
        self.active.clear();
        for i in 0..n { let from = wake[i].max(asked[i]); if from <= Q { self.active.push(i); } else { self.later.push((from, i)); } }
        self.later.sort_by(|a, b| b.cmp(a));
        for &(_, i) in &self.later { for (out, to, into) in self.nodes[i].to.clone() { if into < 100 {
            let input = &mut self.nodes[to].inputs[into];
            input.live.retain(|w| *w != (i, out)); input.waiting.push(self.outs[i][out].sides.len());
        } } }
    }
    fn wake(&mut self) {
        while let Some(&(from, i)) = self.later.last() && from <= self.frame {
            self.later.pop();
            if self.nodes[i].dead { continue; }
            let at = self.active.partition_point(|k| *k < i);
            self.active.insert(at, i);
            for (out, to, into) in self.nodes[i].to.clone() { if into < 100 {
                let sides = self.outs[i][out].sides.len();
                let input = &mut self.nodes[to].inputs[into];
                if let Some(k) = input.waiting.iter().position(|s| *s == sides) { input.waiting.swap_remove(k); input.live.push((i, out)); }
            } }
        }
    }
    /// It is over: nobody hears it any more, and it hears nobody.
    fn end(&mut self, i: usize) {
        if self.nodes[i].dead || i == self.last { return; }
        self.nodes[i].dead = true;
        for (out, to, into) in std::mem::take(&mut self.nodes[i].to) {
            let n = &mut self.nodes[to];
            if into >= 100 { n.params[into - 100].inputs.retain(|w| *w != (i, out)); continue; }
            n.inputs[into].live.retain(|w| *w != (i, out));
            if !n.rings() && n.inputs.iter().all(|l| l.live.is_empty() && l.waiting.is_empty()) { self.end(to); }
        }
        let heard: Vec<_> = self.nodes[i].inputs.iter().flat_map(|l| &l.live).chain(self.nodes[i].params.iter().flat_map(|p| &p.inputs)).map(|w| w.0).collect();
        for from in heard { let n = &mut self.nodes[from]; n.to.retain(|t| t.1 != i); if n.to.is_empty() { self.end(from); } }
    }

    fn work(&mut self, i: usize) {
        let (frame, rate) = (self.frame, self.rate);
        let mut out = std::mem::take(&mut self.outs[i]);
        let n = &mut self.nodes[i];
        for (input, b) in n.inputs.iter().zip(&mut n.from) {
            let sides = |w: &(usize, usize)| if w.0 == i { out[w.1].sides.len() } else { self.outs[w.0][w.1].sides.len() };
            let most = input.live.iter().map(sides).chain(input.waiting.iter().copied()).max().unwrap_or(1);
            b.clear(match n.mode { 0 => most, 1 => most.min(n.count), _ => n.count });
            for w in &input.live { b.add(if w.0 == i { &out[w.1] } else { &self.outs[w.0][w.1] }, n.discrete); }
        }
        // Nobody asks for the settings of a source that is not playing.
        if n.times().is_none_or(|t| t.here(frame, rate).is_some()) { for p in &mut n.params {
            p.run(frame, rate);
            let sum = (!p.inputs.is_empty()).then(|| { let mut b = Bus::new(1); for w in &p.inputs { if let Some(o) = self.outs[w.0].get(w.1) { b.add(o, false); } } b });
            p.close(sum.as_ref());
        } }
        let quiet = n.from.iter().all(|b| b.silent);
        // It rests when nothing has come in for as long as it could still be heard.
        let tail = match &n.what {
            What::Constant(_) | What::Wave { .. } | What::Play { .. } | What::Press(_) => f64::MAX,
            What::Filter { kind, .. } if quiet => ringing(filter(*kind, pitch(&n.params, 0, rate).clamp(0., 1.), f64::from(n.params[1].one()), f64::from(n.params[2].one())), rate),
            What::Rational { .. } => 30.,
            What::Hall { length, .. } => *length,
            What::Bend(b, _) => [0., 128., 192.][b.steps] / rate,
            What::Delay { most, .. } => *most,
            _ => 0.,
        };
        let over = quiet && n.heard + tail < frame as f64 / rate;
        if over { for o in &mut out { let k = o.sides.len(); o.clear(k); } } else { let from = std::mem::take(&mut n.from); n.run(&from, &mut out, frame, rate); n.from = from; }
        if !quiet { n.heard = (frame + Q) as f64 / rate; }
        let ends = match &n.what {
            What::Constant(t) | What::Wave { times: t, .. } => t.over(frame + Q, rate),
            What::Play { times, done, .. } => *done || times.over(frame + Q, rate),
            _ => over && n.inputs.iter().all(|l| l.live.is_empty() && l.waiting.is_empty()),
        };
        self.outs[i] = out;
        if ends && frame > 0 { self.over.push(i); }
    }
    /// All of it, side after side.
    pub fn play(mut self) -> Vec<f32> {
        let mut out = vec![0.; self.frames * self.sides];
        while self.frame < self.frames {
            if self.frame > 0 {
                self.wake();
                let list = std::mem::take(&mut self.active);
                for &i in list.iter().rev() { if self.nodes[i].tones {
                    let n = &self.nodes;
                    let rests = !n[i].to.iter().any(|&(_, to, _)| !n[to].rests && n[to].times().is_none_or(|t| t.here(self.frame, self.rate).is_some()));
                    self.nodes[i].rests = rests;
                } }
                for &i in &list { if !self.nodes[i].dead && !self.nodes[i].rests { self.work(i); } }
                self.active = list;
                let nodes = &self.nodes;
                self.active.retain(|i| !nodes[*i].dead);
            }
            let n = Q.min(self.frames - self.frame);
            for (side, s) in out.chunks_exact_mut(self.frames).zip(&self.outs[self.last][0].sides) { side[self.frame..self.frame + n].copy_from_slice(&s[..n]); }
            while let Some(i) = self.over.pop() { self.end(i); }
            self.frame += Q;
        }
        out
    }
}
/// How high a filter lies, one for the highest there is.
fn pitch(p: &[Param], i: usize, rate: f64) -> f64 { let k = f64::from(p[3].now[i]); f64::from(p[0].now[i]) / (rate / 2.) * if k == 0. { 1. } else { (k / 1200.).exp2() } }
/// How long a filter rings on until only a 32768th is left.
fn ringing([b0, b1, b2, a1, a2]: Five, rate: f64) -> f64 {
    let inside = a1 * a1 - 4. * a2;
    // The larger root, and how loud what it leaves is at first.
    let (far, loud) = if inside > 0. {
        let big = if a1 > 0. { -a1 - inside.sqrt() } else { -a1 + inside.sqrt() } / 2.;
        let at = |r: f64| (b0 * r * r + b1 * r + b2).abs();
        (big.abs(), (at(big) + at(a2 / big)) / (big - a2 / big).abs())
    } else {
        let (x, y) = (-a1 / 2., (-inside).sqrt() / 2.);
        let (re, im) = (b0 * (x * x - y * y) + b1 * x + b2, 2. * b0 * x * y + b1 * y);
        (x.hypot(y), if y == 0. { 32768. } else { re.hypot(im) / y })
    };
    if far <= 0. || loud == 0. { 0. } else if far >= 1. { 30. } else { ((1. - (32768. * loud).ln() / far.ln()) / rate).clamp(0., 30.) }
}

impl Node {
    fn run(&mut self, from: &[Bus], out: &mut [Bus], frame: usize, rate: f64) {
        let p = &self.params;
        let input = from.first();
        let sides = input.map_or(1, |b| b.sides.len());
        match &mut self.what {
            What::Pass => out[0].clone_from(input.unwrap()),
            What::Gain => {
                out[0].clone_from(input.unwrap());
                if out[0].silent { return; }
                for s in &mut out[0].sides { for (v, g) in s.iter_mut().zip(&p[0].now) { *v *= g; } }
            }
            What::Merger => { let o = &mut out[0]; o.clear(from.len()); for (s, b) in o.sides.iter_mut().zip(from) { *s = b.sides[0]; o.silent &= b.silent; } }
            What::Splitter => for (i, o) in out.iter_mut().enumerate() { o.clear(1); if let Some(s) = input.unwrap().sides.get(i) { o.sides[0] = *s; o.silent = input.unwrap().silent; } },
            What::Constant(times) => { let o = &mut out[0]; o.clear(1); if let Some((a, b, _)) = times.here(frame, rate) { o.sides[0][a..b].copy_from_slice(&p[0].now[a..b]); o.silent = false; } }
            What::Pan => {
                let b = input.unwrap();
                out[0].clear(2);
                if b.silent { return; }
                out[0].silent = false;
                let [left, right] = &mut out[0].sides[..] else { return };
                for i in 0..Q {
                    let pan = p[0].now[i].clamp(-1., 1.);
                    if sides == 1 { let x = (pan + 1.) * 0.5 * FRAC_PI_2; (left[i], right[i]) = (b.sides[0][i] * x.cos(), b.sides[0][i] * x.sin()); continue; }
                    let (l, r, x) = (b.sides[0][i], b.sides[1][i], (if pan <= 0. { pan + 1. } else { pan }) * FRAC_PI_2);
                    (left[i], right[i]) = if pan <= 0. { (l + r * x.cos(), r * x.sin()) } else { (l * x.cos(), r + l * x.sin()) };
                }
            }
            What::Press(press) => { out[0].clear(sides); out[0].silent = false; press.run(input.unwrap(), &mut out[0], [0, 1, 2, 3, 4].map(|i| p[i].one()), rate as f32); }
            What::Wave { times, wave, place } => {
                let o = &mut out[0];
                o.clear(1);
                let Some((a, b, early)) = times.here(frame, rate) else { return };
                o.silent = false;
                let mut w = wave.borrow_mut();
                let (scale, size, top) = ((w.size as f64 / rate) as f32, w.size as f64, (rate / 2.) as f32);
                let flat = p[0].flat && p[1].flat;
                // Blink takes changing pitches from the first of these 128 on, even if the wave starts later among them.
                let cents = |d: f32| if d == 0. { 1. } else { (d / 1200.).exp2() };
                let high = |_: usize| (p[0].now[0] * cents(p[1].now[0])).clamp(-top, top);
                // What stays as it is goes into the scale, in this order.
                let mut own = scale;
                if p[0].flat { own *= p[0].now[0]; }
                if p[1].flat { own *= cents(p[1].now[0]); }
                let pace = |i: usize| if flat { high(0) * scale } else {
                    let a = if p[1].flat { 1. } else { (p[1].now[i] * (1. / 1200.)).exp2() };
                    (if p[0].flat { a } else { p[0].now[i] * a }).clamp(-top, top) * own
                };
                if early < 0. && flat { *place = -early * f64::from(high(0) * scale); }
                let around = |v: f64| v - (v / size).floor() * size;
                if flat && high(0) * scale >= 0.3 {
                    // The usual case, once more by itself: one pitch, and all of it between two neighbours.
                    let f = high(0);
                    let (x, y, t) = w.at(f);
                    w.make(x); w.make(y);
                    let (x, y, step, wide, mask) = (&w.tables[x][..], &w.tables[y][..], f * scale, size as f32, w.size - 1);
                    let mut spots = [0, 1, 2, 3].map(|k| (*place + f64::from(k as f32 * step)) as f32);
                    let n = (b - a) & !3;
                    for four in o.sides[0][a..a + n].as_chunks_mut::<4>().0 {
                        for (o, s) in four.iter_mut().zip(&mut spots) {
                            let i = *s as usize;
                            let (u, i, j) = (*s - i as f32, i & mask, (i + 1) & mask);
                            *o = (1. - t) * ((1. - u) * x[i] + u * x[j]) + t * ((1. - u) * y[i] + u * y[j]);
                            *s += 4. * step;
                            *s -= (*s * (1. / wide)).floor() * wide;
                        }
                    }
                    *place = around(*place + n as f64 * f64::from(step));
                    for o in &mut o.sides[0][a + n..b] {
                        *o = (1. - t) * Wave::value(x, *place, step) + t * Wave::value(y, *place, step);
                        *place = around(*place + f64::from(step));
                    }
                    return;
                }
                let (mut last, mut now) = (None, (0, 0, 0f32, 0f32));
                // Four at a time, whose places are kept in short numbers.
                let (mut spots, mut ahead) = ([0f32; 4], 0f32);
                let n = (b - a) & !3;
                for j in 0..b - a {
                    let step = pace(j);
                    let f = if flat { high(0) } else { step * (1. / scale) };
                    if last != Some(f) { let (x, y, t) = w.at(f); w.make(x); w.make(y); now = (x, y, t, step); last = Some(f); }
                    let (x, y, t, step) = now;
                    let quick = j < n && !flat && (j - j % 4..j - j % 4 + 4).all(|i| pace(i) >= 0.3);
                    let spot = if !quick { *place } else {
                        if j % 4 == 0 { let mut far = 0f32; for (k, s) in spots.iter_mut().enumerate() { *s = (*place + f64::from(far)) as f32; far += pace(j + k); } ahead = far; }
                        f64::from(spots[j % 4])
                    };
                    let v = Wave::value(&w.tables[x], spot, step.abs());
                    o.sides[0][a + j] = (1. - t) * v + t * Wave::value(&w.tables[y], spot, step.abs());
                    if !quick { *place = around(*place + f64::from(step)); }
                    else if j % 4 == 3 { *place = around(*place + f64::from(ahead)); }
                }
            }
            What::Play { times, sides, speed, turning, turn, end, place, done } => {
                let o = &mut out[0];
                o.clear(sides.len().max(1));
                if *done { return; }
                let Some((a, b, early)) = times.here(frame, rate) else { return };
                let length = sides[0].len();
                let (mut last, mut round) = (*end, *end);
                if *turning && (turn.0 != 0. || turn.1 != 0.) && turn.0 >= 0. && turn.1 > 0. && turn.0 < turn.1 { last = turn.1.min(last); round = last - turn.0; }
                if *turning && *place >= last { *place = turn.0.max(0.).min(length as f64 - 1.); }
                let d = p[1].one();
                let step = (*speed * f64::from(p[0].one()) * if d == 0. { 1. } else { f64::from(d / 1200.).exp2() }).clamp(0., 1024.);
                if step > round { return; }
                o.silent = false;
                if early < 0. { *place += -early * step; }
                for i in a..b {
                    let (k, t) = (*place as usize, *place - (*place).floor());
                    if k >= length { break; }
                    let mut k2 = k + 1;
                    if *turning && k2 as f64 >= last { k2 = (*place + 1. - round).max(0.) as usize; } else if k2 >= length { k2 = k; }
                    for (o, s) in o.sides.iter_mut().zip(sides.iter()) {
                        o[i] = if t == 0. { s[k] } else if k2 == k && k > 0 { (f64::from(s[k]) + f64::from(s[k] - s[k - 1]) * t) as f32 } else { ((1. - t) * f64::from(s[k]) + t * f64::from(s[k2])) as f32 };
                    }
                    *place += step;
                    if *place >= last { *place -= round; if !*turning { *done = true; break; } }
                }
            }
            What::Filter { kind, rest } => {
                out[0].clear(sides);
                out[0].silent = false;
                rest.resize(sides, [0.; 4]);
                let still = p.iter().all(|p| p.flat);
                let of = |i: usize| filter(*kind, pitch(p, i, rate).clamp(0., 1.), f64::from(p[1].now[i]), f64::from(p[2].now[i]));
                let list: Vec<Five> = if still { vec![of(0)] } else { (0..Q).map(of).collect() };
                for ((o, s), [x1, x2, y1, y2]) in out[0].sides.iter_mut().zip(&input.unwrap().sides).zip(rest) {
                    for i in 0..Q {
                        let [b0, b1, b2, a1, a2] = list[if still { 0 } else { i }];
                        let x = f64::from(s[i]);
                        let y = b0 * x + b1 * *x1 + b2 * *x2 - a1 * *y1 - a2 * *y2;
                        o[i] = y as f32;
                        (*x2, *x1, *y2, *y1) = (*x1, x, *y1, y);
                    }
                }
            }
            What::Rational { b, a, rest } => {
                out[0].clear(sides);
                out[0].silent = false;
                rest.resize(sides, (vec![0.; b.len()], vec![0.; a.len()]));
                for ((o, s), (xs, ys)) in out[0].sides.iter_mut().zip(&input.unwrap().sides).zip(rest) {
                    for i in 0..Q {
                        xs.rotate_right(1); xs[0] = f64::from(s[i]);
                        let y = b.iter().zip(xs.iter()).map(|(k, v)| k * v).sum::<f64>() - a[1..].iter().zip(ys.iter()).map(|(k, v)| k * v).sum::<f64>();
                        ys.rotate_right(1); ys[0] = y;
                        o[i] = y as f32;
                    }
                }
            }
            What::Hall { halls, one, .. } => {
                let b = input.unwrap();
                out[0].clear(if *one && sides == 1 { 1 } else { 2 });
                if halls.is_empty() { return; }
                out[0].silent = false;
                for (k, (hall, o)) in halls.iter_mut().zip(&mut out[0].sides).enumerate() { hall.run(&b.sides[k.min(sides - 1)], o); }
            }
            What::Bend(bend, finer) => {
                out[0].clone_from(input.unwrap());
                if bend.curve.is_empty() { return; }
                out[0].silent = false;
                let last = bend.curve.len() - 1;
                let curve = |v: f32| { let x = 0.5 * (f64::from(v) + 1.) * last as f64; if x < 0. { bend.curve[0] } else if x >= last as f64 { bend.curve[last] } else { let k = x as usize; let t = (x - k as f64) as f32; (1. - t) * bend.curve[k] + t * bend.curve[k + 1] } };
                while finer.len() < sides { finer.push((0..bend.steps).map(|_| [Finer::new(true), Finer::new(false)]).collect()); }
                for (s, finer) in out[0].sides.iter_mut().zip(finer) {
                    let mut v = s.to_vec();
                    for [up, _] in finer.iter_mut() { v = up.run(&v); }
                    for x in &mut v { *x = curve(*x); }
                    for [_, down] in finer.iter_mut().rev() { v = down.run(&v); }
                    s.copy_from_slice(&v);
                }
            }
            What::Delay { room, before, at, most } => {
                out[0].clear(sides);
                out[0].silent = false;
                before.resize(sides, vec![0.; *room]);
                for ((o, s), b) in out[0].sides.iter_mut().zip(&input.unwrap().sides).zip(before) {
                    for i in 0..Q { b[(*at + i) % *room] = s[i]; }
                    for i in 0..Q {
                        let far = p[0].now[i].clamp(0., *most as f32) * rate as f32;
                        // In short numbers, as Blink counts.
                        let first = if p[0].flat { 0 } else { i };
                        let mut x = (*at + first) as f32 + (*room as f32 - far);
                        if x >= *room as f32 { x -= *room as f32; }
                        let (k, t) = ((x as usize + i - first) % *room, x - x.floor());
                        o[i] = (1. - t) * b[k] + t * b[(k + 1) % *room];
                    }
                }
                *at = (*at + Q) % *room;
            }
        }
    }
}

/// The stage's footage, for its sound.
pub struct Clip { pub path: String, pub from: f64, pub length: f64, coming: Option<std::thread::JoinHandle<Vec<u8>>> }
impl Clip {
    pub fn new(path: String, from: f64, length: f64, soon: bool) -> Self {
        let clip = path.clone();
        Self { coming: soon.then(|| std::thread::spawn(move || read(&clip, from, length))), path, from, length }
    }
    /// Its sound as a WAV file, or silence if it has none.
    pub fn voice(&mut self) -> Vec<u8> { self.coming.take().and_then(|c| c.join().ok()).unwrap_or_else(|| read(&self.path, self.from, self.length)) }
}
/// 48000 pairs a second, by the same command as `oc`.
fn read(clip: &str, from: f64, length: f64) -> Vec<u8> {
    let mut pairs = if clip.is_empty() { vec![] } else {
        Command::new("ffmpeg").args(["-v", "error", "-nostdin", "-ss", &from.to_string(), "-t", &length.to_string(), "-i", clip])
            .args(["-map", "0:a:0", "-af", "aresample=async=1:first_pts=0", "-ac", "2", "-ar", "48000", "-f", "s16le", "-"]).output().map(|d| d.stdout).unwrap_or_default()
    };
    pairs.resize((length * 48000.).ceil() as usize * 4, 0);
    let n = pairs.len() as u32;
    let mut file: Vec<u8> = [0x4646_4952, 36 + n, 0x4556_4157, 0x2074_6d66, 16, 0x2_0001, 48000, 192_000, 0x10_0004, 0x6174_6164, n].into_iter().flat_map(u32::to_le_bytes).collect();
    file.append(&mut pairs);
    file
}
/// Any sound file as a WAV file of the numbers that ffmpeg's decoder gave. None: it is no sound.
pub fn unpack(file: &[u8]) -> Option<Vec<u8>> {
    static COUNT: std::sync::atomic::AtomicU32 = std::sync::atomic::AtomicU32::new(0);
    let path = std::env::temp_dir().join(format!("kinora-{}-{}", std::process::id(), COUNT.fetch_add(1, std::sync::atomic::Ordering::Relaxed)));
    std::fs::write(&path, file).ok()?;
    let given = |program: &str, before: &[&str], after: &[&str]| Command::new(program).args(["-v", "error"]).args(before).arg(&path).args(after).stdin(Stdio::null()).output().ok().filter(|d| d.status.success()).map(|d| d.stdout);
    let kind = given("ffprobe", &["-select_streams", "a:0", "-show_entries", "stream=sample_fmt", "-of", "csv=p=0"], &[]).unwrap_or_default();
    let numbers = match kind.first() { Some(b'f' | b'd') => "pcm_f32le", Some(b'u') => "pcm_u8", _ if kind.starts_with(b"s16") => "pcm_s16le", _ => "pcm_s32le" };
    let wav = given("ffmpeg", &["-nostdin", "-i"], &["-map", "0:a:0", "-c:a", numbers, "-f", "wav", "-"]);
    drop(std::fs::remove_file(&path));
    wav.filter(|w| w.len() > 44)
}
/// Which ffmpeg this is, as far as its file says.
pub fn packer() -> Vec<i64> {
    use std::os::unix::fs::MetadataExt;
    let found = std::env::var_os("PATH").and_then(|p| std::env::split_paths(&p).find_map(|d| std::fs::metadata(d.join("ffmpeg")).ok()));
    found.map_or(vec![], |m| vec![m.size() as i64, m.mtime(), m.mtime_nsec(), m.ino() as i64])
}
/// The clip's sound or a WAV file, from this second on and so long, as AAC.
pub fn pack(clip: Option<&str>, wav: Option<Vec<u8>>, from: f64, length: f64, out: &str) -> bool {
    let mut ffmpeg = Command::new("ffmpeg");
    ffmpeg.args(["-y", "-v", "error"]);
    let part = ["-ss", &from.to_string(), "-t", &length.to_string()];
    // In what comes through a pipe ffmpeg cannot go to a place, not even to the first: asked to, it loses most of it. So there it reads on until it is there.
    if let Some(clip) = clip { ffmpeg.args(part).args(["-i", clip]).stderr(Stdio::null()); } else { ffmpeg.args(["-i", "-"]).args(part); }
    let Ok(mut child) = ffmpeg.args(["-map", "0:a:0", "-c:a", "aac", "-b:a", "192k", out]).stdin(if wav.is_some() { Stdio::piped() } else { Stdio::null() }).spawn() else { return false };
    if let (Some(wav), Some(mut into)) = (wav, child.stdin.take()) { drop(into.write_all(&wav)); }
    child.wait().is_ok_and(|s| s.success())
}
/// The pieces that a list for ffmpeg names, and the sound, into one file, all as they are.
pub fn join(list: &str, sound: Option<&str>, out: &str) -> bool {
    let mut ffmpeg = Command::new("ffmpeg");
    ffmpeg.args(["-y", "-v", "error", "-nostdin", "-f", "concat", "-safe", "0", "-i", list]);
    if let Some(sound) = sound { ffmpeg.args(["-i", sound, "-map", "0:v", "-map", "1:a"]); }
    ffmpeg.args(["-c", "copy", "-video_track_timescale", "90000", "-movflags", "+faststart", out]).status().is_ok_and(|s| s.success())
}
