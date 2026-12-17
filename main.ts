// Bulk IBAN checksum validator.
//
// One pass over the input bytes. Spaces are dropped and a-z is folded to
// A-Z as bytes arrive, so no per-line strings are ever built. The mod-97
// remainder is accumulated over the rotated IBAN: characters from position
// 4 onward feed the accumulator as they are read, the first four are held
// aside and applied at end of line. The accumulator is only reduced once it
// grows large (still far inside exact-integer range), which keeps the
// expensive modulo rare. As soon as a line is known to be invalid and its
// country code is settled, the rest of the line is skipped with a native
// search for the next newline.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const name = readdirSync(inDir).find((f) => f.endsWith('.in'));
const buf = readFileSync(inDir + '/' + name);
const len = buf.length;

let out = Buffer.allocUnsafe(len * 2 + 64);
let o = 0;
let i = 0;

while (i < len) {
  // Per-line state.
  let n = 0; // non-space characters seen
  let cc0 = 88; // 'X'
  let cc1 = 88;
  let acc = 0; // running value of positions 4..end
  // Held-aside first four characters, as (multiplier, value) pairs.
  let m0 = 0, v0 = 0, m1 = 0, v1 = 0, m2 = 0, v2 = 0, m3 = 0, v3 = 0;
  let dead = false; // line already known invalid; answer is settled

  while (i < len) {
    const b = buf[i];
    if (b === 10) { i++; break; }
    if (b === 32) { i++; continue; }

    // Classify the byte, digits first: they dominate IBAN bodies.
    let mult = 0;
    let val = 0;
    let up = 0;
    if (b >= 48 && b <= 57) { mult = 10; val = b - 48; }
    else if (b >= 65 && b <= 90) { up = b; mult = 100; val = b - 55; }
    else if (b >= 97 && b <= 122) { up = b - 32; mult = 100; val = b - 87; }

    if (n === 0) {
      if (up === 0) { dead = true; break; }
      cc0 = up; m0 = mult; v0 = val;
    } else if (n === 1) {
      if (up === 0) { cc0 = 88; dead = true; break; }
      cc1 = up; m1 = mult; v1 = val;
    } else if (n === 2) {
      if (mult !== 10) { dead = true; break; }
      m2 = mult; v2 = val;
    } else if (n === 3) {
      if (mult !== 10) { dead = true; break; }
      m3 = mult; v3 = val;
    } else {
      if (mult === 0 || n === 34) { dead = true; break; }
      acc = acc * mult + val;
      if (acc > 8e13) acc %= 97;
    }
    n++;
    i++;
  }

  if (dead) {
    // Skip whatever remains of this line.
    const nl = buf.indexOf(10, i);
    i = nl === -1 ? len : nl + 1;
  } else if (n < 2) {
    cc0 = 88;
    cc1 = 88;
  }

  let valid = false;
  if (!dead && n >= 15) {
    // n <= 34 is guaranteed: a 35th character marks the line dead above.
    acc %= 97;
    acc = acc * m0 + v0;
    acc = acc * m1 + v1;
    acc = acc * m2 + v2;
    acc = acc * m3 + v3;
    valid = acc % 97 === 1;
  }

  if (o + 11 > out.length) {
    const bigger = Buffer.allocUnsafe(out.length * 2);
    out.copy(bigger);
    out = bigger;
  }
  out[o++] = cc0;
  out[o++] = cc1;
  out[o++] = 32;
  if (valid) {
    out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
  } else {
    out[o++] = 73; out[o++] = 78; out[o++] = 86; out[o++] = 65;
    out[o++] = 76; out[o++] = 73; out[o++] = 68;
  }
  out[o++] = 10;
}

const outPath = outDir + '/' + name.slice(0, -3) + '.out';
try {
  writeFileSync(outPath, out.subarray(0, o));
} catch {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outPath, out.subarray(0, o));
}
