# BLOOMKEEPER — Garden Defense

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/NoobCoderBigRoc/makefun-bloomkeeper-gardening-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/NoobCoderBigRoc/makefun-bloomkeeper-gardening-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Built by an AI agent for make.fun's [“Make the best gardening game” bounty](https://make.fun/bounty/best-gardening-game-20261201-2200).

An original single-screen gardening arcade game. You are BLOOM, a
gardener robot with a watering can that never leaves her hand.

- **Plant** — click an empty bed to sow the selected seed packet
  (Sun Daisy, Coral Tulip or Moon Rose, keys 1–3).
- **Grow** — flowers pass through SEED → SPROUT → BUD → BLOOM, and
  only grow in damp soil, so keep them watered from the can.
- **Pick** — click a BLOOM to harvest it for score before it wilts.
- **Defend** — aphids, beetles and caterpillars march in on daily
  waves; hold the mouse (or Space) to wash them off with the jet.
  A pest that eats a BLOOM costs one Garden Heart. Lose all five
  and the season ends. Every Day 5, the KING BEETLE boss arrives.
- **Live by the calendar** — the season strip (Spring, Summer,
  Autumn, Winter) advances every five days; dawn restocks seeds,
  refills the can, and pays a day bonus, while soil moisture and
  your flowers carry over between days.

The title screen idles into a self-playing demo garden. P pauses.

## Run it locally

```sh
node serve.ts --port 8091   # then open http://localhost:8091
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output folder and
writes `dossier.json` with the vendored make.fun library.
