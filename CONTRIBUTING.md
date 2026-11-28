# Contributing

Thanks for helping. Jigu has no dependencies, so `git clone` and Node 20 or newer are all you need.

```bash
npm run dev   # preview at http://localhost:4173
npm test      # must pass before a pull request
```

## Fix or add a translation

Each language is one file in `src/locales/`. Keep the keys, translate the values, and leave placeholders such as `{n}` or `{name}` as they are. For a new language, copy `en.json`, name it after the language code, and add the code to `locales` in `site.config.mjs`. `npm test` reports missing strings.

Write the way people speak. Short, plain sentences beat literal translations.

## Report a puzzle problem

Open an issue with the game, the level and the date (or the practice link). Puzzles are generated from that seed, so the exact board can be reproduced.

## Add or change a game

A game is one module in `src/js/games/` that exports:

- `levels` and `emoji`
- `generate(rand, level)`: returns a plain JSON puzzle. Use only the `rand` you are given, so the same seed always gives the same puzzle. Prove that the solution is unique.
- `mount(ctx)`: draws the board into `ctx.el`, reports progress with `ctx.move()`, `ctx.save(state)` and `ctx.win()`, and returns `{ undo, hint, restart, destroy }` (each optional except `restart`).

Add engine tests in `tests/engines.test.mjs`. If you change an existing generator, bump `GEN` in `src/js/game.js` so saved progress never meets a different puzzle.
