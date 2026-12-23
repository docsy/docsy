# Visual-regression suite

Pixel-compares screenshots of the fixture site (see
`../fixture-site/lib/markup-goldens.mjs`) against goldens, per region × viewport
(desktop, mobile) × color scheme (light, dark). The goldens are generated
snapshots, not hand-written mocks (see `../fixture-site/README.md`). Part of the
semantic-classes migration's check harness: the markup goldens pin what the
templates emit; these pin what the reader sees. Two kinds of shot:

- **region crops**: the element's box plus padding, so neighbor spacing is
  covered too; a failure names the region;
- a **full-page shot**: the coarse safety net for whatever the tracked regions
  don't cover. It must also be exactly as wide as its viewport: a wider page is
  horizontal overflow, which phones zoom out to fit (a long fixture-site title
  alone can overflow a phone navbar).

## Running

`npm run install:browser` (once), then `npm run test:visual`. In CI, the
`visual` job runs this suite apart from the OS build matrix: it needs a browser
install and only Linux is enforced.

Rendering differs across OSs, so goldens live under
`goldens/<platform>/<region>/`:

- **`linux/` is authoritative**: it's what CI enforces. A missing or incomplete
  set **fails** there rather than skipping.
- Other platforms (macOS and Windows included): a local run **skips** the golden
  comparisons when `goldens/<platform>/` doesn't exist (in CI it fails instead).
  Opt in by generating a local, uncommitted baseline on `main`:
  `npm run update:visual-goldens` (best-effort). The baseline belongs to its
  checkout, so a worktree needs its own, generated before your change or copied
  in. It goes stale whenever `main`'s shots change: after a merged visual
  change, or an OS or browser update. To regenerate it, delete the folder and
  rerun the command on `main`.

## Refreshing goldens after a deliberate visual change

- On Linux: `npm run update:visual-goldens`.
- **Linux set, from any machine**: push your branch, let the `visual` CI job
  fail on the change, then `npm run update:visual-goldens:linux`, which
  downloads the failed run's `visual-diffs` artifact and installs the actual
  shots as the Linux goldens. Review, commit, push; CI must then go green.
- A full-page shot wider than its viewport can't be refreshed away:
  `update:visual-goldens` refuses it, and a Linux golden installed from it still
  fails CI. Fix the overflow instead.

## Failure output

Failures write `*-actual.png` (and `*-diff.png` when comparable) under
`tmp/visual/`; CI uploads them as the `visual-diffs` artifact.

Comparisons are bit-exact (pixelmatch threshold 0); same-platform rendering of
the fixture is engineered deterministic (see `lib/harness.mjs`). If CI ever
shows antialiasing flake, loosen deliberately and note it here.

Shots are static page loads: JS-driven states (an open dropdown, scrollspy's
active TOC item) are never pinned. A migration touching a class that Bootstrap's
JS selects on (`.dropdown-menu` and kin) must add an interaction shot
(`page.click` before the screenshot) alongside the swap.
