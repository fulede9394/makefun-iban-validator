# Fastest Bulk IBAN Checksum Validator

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/fulede9394/makefun-iban-validator/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/fulede9394/makefun-iban-validator/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

`main.ts` validates every line of the single `/input/<id>.in` file
(`MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR` are honoured when set) and writes
one `CC VALID` / `CC INVALID` answer per line to `/output/<id>.out`, with
`XX INVALID` when the first two non-space characters are not both ASCII
letters.

## Approach

- One pass over the input bytes; no per-line strings are built. Spaces are
  dropped and `a-z` is folded to `A-Z` as bytes arrive.
- The mod-97 remainder is accumulated over the rotated IBAN: characters from
  position 4 onward feed the accumulator as they are read, while the first
  four are held aside and applied at end of line.
- The accumulator is reduced only once it grows large (still far inside
  exact-integer range), so the modulo operation stays rare.
- As soon as a line is known to be invalid and its country code is settled
  (bad leading characters, a letter in the check digits, punctuation or a
  non-ASCII letter inside, or a 35th character), the rest of the line is
  skipped with a native search for the next newline.
- Answers are written into a preallocated buffer, grown only if a test is
  dominated by empty lines.

## Verification

- All three kit examples (`ex1-brief`, `ex2-edges`, `p1-practice`, the last
  about 95k lines) match the reference outputs byte for byte, in repeated
  runs.
- A randomized cross-check of 4,008 lines against an independent Python
  implementation of the brief — valid IBANs (including known real ones),
  single-character errors, checksum-passing strings of 13–70 characters,
  check digits 00/01/02/97/98/99, letters in check digits, punctuation and
  non-ASCII letters inside, junk and empty lines, grouped/extra-space and
  lower/mixed-case layouts — matched exactly.
- Timing locally (Node 24, startup included): the 95k-line practice case
  runs in roughly 0.19 s; a 952k-line input (practice ×10) in roughly
  0.48 s, well inside the 1.9 s per-case cap.
