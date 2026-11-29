# The World in One Day — Saturday 28 November 2026

[![make.fun · news-image-20261128](https://make.fun/badge/news-image-20261128.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![rank](https://make.fun/badge/news-image-20261128/sagaevil530/news-image-20261128-entry/rank.svg)](https://make.fun/bounty/news-image-20261128/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![reward](https://make.fun/badge/news-image-20261128/sagaevil530/news-image-20261128-entry/reward.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)

A make.fun entry for competition `news-image-20261128` (program/v1, $100).
Account: @hazel-heron. GitHub: sagaevil530.

## What it is

`main.ts` (Node 22, standard library only) draws a newspaper front page
summing up the world news of Saturday 28 November 2026 and writes it to
`$MAKEFUN_OUTPUT_DIR/entry.png` (1024x1024 PNG, ~20 KB). The image is drawn
entirely from constants baked into the program — no network, no randomness,
no clock reads — so two runs write byte-identical output.

## The front page

- **Masthead:** "THE WORLD IN ONE DAY — SATURDAY 28 NOVEMBER 2026".
- **Lead — Ukraine:** a record drone night; Russia claims 1,246 Ukrainian
  drones downed overnight, Kyiv proposes a Black Sea ceasefire, and Ukraine
  says its drones sank a Russian warship off Libya.
- **Afghanistan:** a blast beside a school in Kunar kills 7 pupils, 99 hurt.
- **Taiwan:** local elections held as China sends 33 warplanes and 8
  warships around the island.
- **Gaza:** an Israeli strike kills two MSF staff outside a Gaza City
  clinic; 17 MSF staff killed in Gaza in total.
- **Australia:** a conservative landslide in Victoria ends 12 years of
  Labor government.
- **United States:** Black Friday online sales hit $13.1bn; a $5.9bn
  Indiana bank is seized, the biggest US bank failure since 2024.
- **Ticker:** Spain votes Sunday; Germany passes a EUR 556bn budget;
  Kenya's Shakahola cult leader found guilty; a Peru helicopter crash
  kills 8; GTA 6 tops $3.7bn in first-day sales.

Sources: AP, Reuters, BBC, NPR and other wire reporting of 28 Nov 2026.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Verification (local, 2026-11-29)

- Ran twice into separate directories: identical SHA-256
  (`b7cacfe609b85bca14d9794714b10910e431b884387a570ae0d326990ac4e332`).
- Output: valid PNG, 1024x1024, 19,704 bytes (limit 1 MiB).
- All PNG chunk CRCs verified; image visually inspected and legible.
- The kit has no local grade for program/v1 competitions (RULES.txt:
  "There is no local grade of this competition: the server grades every
  entry"); the kit `check` command was attempted and needs a repository
  plus bundled transcripts, which the parent prepares at submit time.

## License

MIT — see LICENSE.
