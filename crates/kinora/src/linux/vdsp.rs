//! The four functions of Apple's Accelerate that src/sound.rs calls, with the same names, scales and packing.
#![allow(non_snake_case)]

use crate::sound::Split;
use rustfft::{Fft, FftPlanner, num_complex::Complex};
use std::{ffi::c_void, slice::from_raw_parts, sync::Arc};

struct Setup { forward: Arc<dyn Fft<f32>>, back: Arc<dyn Fft<f32>> }
/// It stays, as it does on a Mac.
pub unsafe fn vDSP_create_fftsetup(log2n: usize, _: i32) -> *const c_void { let mut p = FftPlanner::new(); let n = 1 << log2n; Box::into_raw(Box::new(Setup { forward: p.plan_fft_forward(n), back: p.plan_fft_inverse(n) })).cast_const().cast() }
pub unsafe fn vDSP_svesq(a: *const f32, _: isize, c: *mut f32, n: usize) { unsafe { *c = from_raw_parts(a, n).iter().map(|v| v * v).sum() } }
/// Forward gives twice the sums, back the sums as they are.
pub unsafe fn vDSP_fft_zrip(setup: *const c_void, z: *mut Split, _: isize, log2n: usize, direction: i32) {
    let half = 1 << (log2n - 1);
    let (setup, z) = unsafe { (&*setup.cast::<Setup>(), &mut *z) };
    let (re, im) = unsafe { (std::slice::from_raw_parts_mut(z.real, half), std::slice::from_raw_parts_mut(z.imag, half)) };
    let mut all = vec![Complex::new(0f32, 0.); half * 2];
    if direction > 0 {
        for i in 0..half { all[i * 2].re = re[i]; all[i * 2 + 1].re = im[i]; }
        setup.forward.process(&mut all);
        for i in 1..half { re[i] = all[i].re * 2.; im[i] = all[i].im * 2.; }
        (re[0], im[0]) = (all[0].re * 2., all[half].re * 2.);
    } else {
        (all[0].re, all[half].re) = (re[0], im[0]);
        for i in 1..half { all[i] = Complex::new(re[i], im[i]); all[half * 2 - i] = Complex::new(re[i], -im[i]); }
        setup.back.process(&mut all);
        for i in 0..half { re[i] = all[i * 2].re; im[i] = all[i * 2 + 1].re; }
    }
}
pub unsafe fn vDSP_zvma(a: *const Split, _: isize, b: *const Split, _: isize, c: *const Split, _: isize, d: *mut Split, _: isize, n: usize) {
    unsafe {
        let (a, b, c, d) = (&*a, &*b, &*c, &*d);
        for i in 0..n {
            let (ar, ai, br, bi) = (*a.real.add(i), *a.imag.add(i), *b.real.add(i), *b.imag.add(i));
            let (r, m) = (ar * br - ai * bi + *c.real.add(i), ar * bi + ai * br + *c.imag.add(i));
            *d.real.add(i) = r; *d.imag.add(i) = m;
        }
    }
}
