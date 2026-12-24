// Array.prototype.sort as V8 does it (its array-sort.tq, a port of Python's list sort). Any sort gives the same for a rule that holds
// together, but pages shuffle with `sort(() => random() - .5)`: there the picture hangs on which two are compared, and when.
(() => {
  const plain = Array.prototype.sort;
  function sorted(work, rule) {
    const size = work.length; let gallop = 7; const runs = [], cmp = (a, b) => { const v = +rule(a, b); return v !== v ? 0 : v; };
    const left_of = (a, key, base, len, hint) => {   // where key goes, before what is equal
      let last = 0, off = 1; if (cmp(a[base + hint], key) < 0) { const max = len - hint; while (off < max) { if (cmp(a[base + hint + off], key) >= 0) break; last = off; off = off * 2 + 1; } if (off > max) off = max; last += hint; off += hint; }
      else { const max = hint + 1; while (off < max) { if (cmp(a[base + hint - off], key) < 0) break; last = off; off = off * 2 + 1; } if (off > max) off = max; [last, off] = [hint - off, hint - last]; }
      last++; while (last < off) { const m = last + (off - last >> 1); if (cmp(a[base + m], key) < 0) last = m + 1; else off = m; } return off;
    };
    const right_of = (a, key, base, len, hint) => {   // and behind it
      let last = 0, off = 1; if (cmp(key, a[base + hint]) < 0) { const max = hint + 1; while (off < max) { if (cmp(key, a[base + hint - off]) >= 0) break; last = off; off = off * 2 + 1; } if (off > max) off = max; [last, off] = [hint - off, hint - last]; }
      else { const max = len - hint; while (off < max) { if (cmp(key, a[base + hint + off]) < 0) break; last = off; off = off * 2 + 1; } if (off > max) off = max; last += hint; off += hint; }
      last++; while (last < off) { const m = last + (off - last >> 1); if (cmp(key, a[base + m]) < 0) off = m; else last = m + 1; } return off;
    };
    const copy = (from, at, to, dest, n) => { if (from === to) to.copyWithin(dest, at, at + n); else for (let i = 0; i < n; i++) to[dest + i] = from[at + i]; };
    function low(a, na, b, nb) {
      const temp = work.slice(a, a + na); let dest = a, t = 0; const done = () => { if (na > 0) copy(temp, t, work, dest, na); }, rest = () => { copy(work, b, work, dest, nb); work[dest + nb] = temp[t]; };
      work[dest++] = work[b++]; if (--nb === 0) return done(); if (na === 1) return rest(); let min = gallop;
      for (;;) {
        let wa = 0, wb = 0; for (;;) { if (cmp(work[b], temp[t]) < 0) { work[dest++] = work[b++]; wb++; nb--; wa = 0; if (nb === 0) return done(); if (wb >= min) break; } else { work[dest++] = temp[t++]; wa++; na--; wb = 0; if (na === 1) return rest(); if (wa >= min) break; } }
        min++; for (let first = true; wa >= 7 || wb >= 7 || first; first = false) {
          min = Math.max(1, min - 1); gallop = min;
          wa = right_of(temp, work[b], t, na, 0); if (wa > 0) { copy(temp, t, work, dest, wa); dest += wa; t += wa; na -= wa; if (na === 1) return rest(); if (na === 0) return done(); }
          work[dest++] = work[b++]; if (--nb === 0) return done();
          wb = left_of(work, temp[t], b, nb, 0); if (wb > 0) { copy(work, b, work, dest, wb); dest += wb; b += wb; nb -= wb; if (nb === 0) return done(); }
          work[dest++] = temp[t++]; if (--na === 1) return rest();
        } gallop = ++min;
      }
    }
    function high(a, na, b, nb) {
      const temp = work.slice(b, b + nb); let dest = b + nb - 1, t = nb - 1, c = a + na - 1; const done = () => { if (nb > 0) copy(temp, 0, work, dest - (nb - 1), nb); }, rest = () => { dest -= na; c -= na; copy(work, c + 1, work, dest + 1, na); work[dest] = temp[t]; };
      work[dest--] = work[c--]; if (--na === 0) return done(); if (nb === 1) return rest(); let min = gallop;
      for (;;) {
        let wa = 0, wb = 0; for (;;) { if (cmp(temp[t], work[c]) < 0) { work[dest--] = work[c--]; wa++; na--; wb = 0; if (na === 0) return done(); if (wa >= min) break; } else { work[dest--] = temp[t--]; wb++; nb--; wa = 0; if (nb === 1) return rest(); if (wb >= min) break; } }
        min++; for (let first = true; wa >= 7 || wb >= 7 || first; first = false) {
          min = Math.max(1, min - 1); gallop = min;
          wa = na - right_of(work, temp[t], a, na, na - 1); if (wa > 0) { dest -= wa; c -= wa; copy(work, c + 1, work, dest + 1, wa); na -= wa; if (na === 0) return done(); }
          work[dest--] = temp[t--]; if (--nb === 1) return rest();
          wb = nb - left_of(temp, work[c], 0, nb, nb - 1); if (wb > 0) { dest -= wb; t -= wb; copy(temp, t + 1, work, dest + 1, wb); nb -= wb; if (nb === 1) return rest(); if (nb === 0) return done(); }
          work[dest--] = work[c--]; if (--na === 0) return done();
        } gallop = ++min;
      }
    }
    function merge(i) {
      let [a, na] = runs[i], [b, nb] = runs[i + 1]; runs[i][1] = na + nb; runs.splice(i + 1, 1);
      const k = right_of(work, work[b], a, na, 0); a += k; na -= k; if (na === 0) return; nb = left_of(work, work[a + na - 1], b, nb, nb - 1); if (nb === 0) return; if (na <= nb) low(a, na, b, nb); else high(a, na, b, nb);
    }
    const insert = (at, from, to) => { for (let s = from; s < to; s++) { let l = at, r = s; const pivot = work[s]; while (l < r) { const m = l + (r - l >> 1); if (cmp(pivot, work[m]) < 0) r = m; else l = m + 1; } for (let p = s; p > l; p--) work[p] = work[p - 1]; work[l] = pivot; } };
    if (size < 16) return insert(0, 1, size);
    // The least a run may hold: size / 2^e, by turns rounded down and up. A run's power says how deep in an even tree of merges it stands (powersort).
    let e = 0, held = 0; while (size >> e >= 64) e++; const least = () => { held += size; const n = held >> e; held &= (1 << e) - 1; return n; };
    const power = (at, n, m) => { let k = 0, a = 2 * at + n, b = a + n + m; for (;;) { k++; if (a >= size) { a -= size; b -= size; } else if (b >= size) return k; a *= 2; b *= 2; } };
    for (let at = 0, left = size; left;) {
      const end = at + left; let run = 1; if (left > 1) { run = 2; const down = cmp(work[at + 1], work[at]) < 0; for (let i = at + 2; i < end; i++, run++) if (cmp(work[i], work[i - 1]) >= 0 === down) break; if (down) for (let i = at, j = at + run - 1; i < j; i++, j--) [work[i], work[j]] = [work[j], work[i]]; }
      const want = Math.min(least(), left); if (run < want) { insert(at, at + run, at + want); run = want; }
      if (runs.length) { const [a, n] = runs.at(-1), k = power(a, n, run); while (runs.length > 1 && runs.at(-2)[2] > k) merge(runs.length - 2); runs.at(-1)[2] = k; }
      runs.push([at, run, 0]); at += run; left -= run;
    }
    while (runs.length > 1) { let n = runs.length - 2; if (n > 0 && runs[n - 1][1] < runs[n + 1][1]) n--; merge(n); }
  }
  const by_rule = (list, rule) => { const work = [], size = list.length; let none = 0; for (let i = 0; i < size; i++) { if (list[i] === undefined) { if (i in list) none++; } else work.push(list[i]); } if (work.length > 1) sorted(work, rule); let i = 0; for (const v of work) list[i++] = v; for (; none--;) list[i++] = undefined; for (; i < size; i++) delete list[i]; return list; };
  Object.defineProperty(Array.prototype, "sort", { value: { sort(rule) { return rule === undefined || typeof rule !== "function" ? plain.call(this, rule) : by_rule(this, rule); } }.sort, writable: true, configurable: true });
  Object.defineProperty(Array.prototype, "toSorted", { value: { toSorted(rule) { return Array.from(this).sort(rule); } }.toSorted, writable: true, configurable: true });
})();
// Math.hypot as V8 adds it up, which differs in the last digit (math.tq).
{
  const many = (list) => {
    let most = 0, odd = false; const all = Array.from(list, (v) => Math.abs(v)); for (const v of all) { if (v === Infinity) return Infinity; if (v !== v) odd = true; else if (v > most) most = v; } if (odd) return NaN; if (!most) return 0;
    let sum = 0, lost = 0; for (const v of all) { const n = v / most, more = n * n - lost, next = sum + more; lost = next - sum - more; sum = next; } return Math.sqrt(sum) * most;
  };
  const three = (a, b, c) => {
    a = Math.abs(a); b = Math.abs(b); c = Math.abs(c); let most = a > b ? a : b; if (c > most) most = c; if (!(a + b + c < Infinity) || !most) return many([a, b, c]);
    let n = a / most, sum = n * n, lost = sum - sum; n = b / most; let more = n * n - lost, next = sum + more; lost = next - sum - more; sum = next; n = c / most; more = n * n - lost; next = sum + more; return Math.sqrt(next) * most;
  };
  Math.hypot = function hypot(a, b) {
    "use strict"; const n = arguments.length;
    if (n === 2) { const x = Math.abs(a), y = Math.abs(b); if (x < Infinity && y < Infinity) { const most = x > y ? x : y; if (!most) return 0; const p = x / most, q = y / most; return Math.sqrt(p * p + q * q) * most; } }
    return n === 3 ? three(a, b, arguments[2]) : many(arguments);
  };
}
