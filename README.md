# When the Mountain Calls: The ASCII Roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/dedecuy/makefun-mountain-calls/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/dedecuy/makefun-mountain-calls/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original desktop-browser roguelike drawn entirely in ASCII. One adventurer (`@`)
crosses a seeded mountain pass of **nine connected regions**, one keyboard turn at a
time. Each seed sets one quest — recover the Sun Relic, break the pass curse, or drive
out the Great Beast — and a **true clue** (generated from the real objective, so it
cannot lie) points the way. Finish the quest and you must cross back through a pass
that has changed: avalanche rubble seals the old path, meltwater rises, wolves hunt in
pairs, a storm rolls in. Death ends the run. Original ASCII art, no external assets,
no network requests.

## Run

Open `game/index.html` in a desktop browser (or serve the folder with any static
server). Pick a run with `?seed=N` — the seed is shown on screen and always builds the
same pass, quest and clue. Screenshot scenes: `?shot=encounter|pass|return|end&seed=7`.

## Controls

- Move: arrow keys / WASD / vi-keys (`h j k l`, diagonals `y u b n`). Bumping a foe strikes it.
- `Shift`+move: dash 2 tiles (costs footing). `F` strike, `V` shove, `E` brace, `.` wait.
- `1`–`4`: use the gear in that pack slot. `X`: drop last item. `R`: new seed.

## Design notes

**Real tactical choice.** Foes telegraph: a wolf lunges 2 tiles, a ram charges the whole
line, a wraith gazes down a straight line, a crow dives for your footing. The tiles that
will be hit are marked red and named in the intent panel *before* they land, and when an
intent targets your tile the game lists your actual options with consequences computed
from the live state — strike (kills the wolf, the ram still lands), brace (take less,
keep footing), dash onto ice (dodge both, slide), shove a foe onto a ledge, ring the
iron bell (stuns everything, but it cracks), raise the mirror (reflects the gaze, other
hits land). Terrain is a weapon for both sides: ice slides, scree is loud, ledges drop,
meltwater eats footing.

**Gear shapes decisions.** Your pack holds 4 items; every item either opens a route or
changes a fight. Crampons stop ice slides and open the Ice Stair gate (the long scree
detour is the other answer), rope makes ledges safe and pulls foes off their lines, the
storm lantern dims wraiths, salt routs beasts, the bell stuns but cracks, the mirror
reflects gazes, the ash cloak halves the first hit in each region, pitons brace anywhere.
Gear you need is guaranteed to appear before the danger it answers — but pack space means
you still choose what to leave behind.

**The return journey.** Completing the quest transforms every region (rubble, flood,
paired wolves, storm) while keeping a way through, and the panel names the changes.
Getting home through the changed pass with whatever HP and gear you kept is the second
half of the game.

## Layout

`game/src/` is split by job: `rng.js` (seeded RNG), `world.js` (nine-region pass +
return transformation), `quest.js` (quest + true clue), `gear.js` (pack and items),
`foes.js` (telegraphed intents), `rules.js` (turn resolution and the choice panel),
`render.js` (ASCII map + panels), `input.js` (keyboard), `shots.js` (staged scenes),
`main.js` (boot). `main.ts` copies `game/` and `screenshots/` to the output directory
and writes `dossier.json` with the official make.fun game library in `vendor/`.

MIT licensed. Original work; not a fork or port of any existing roguelike.
