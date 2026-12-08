# Jigu

**Daily logic puzzles for everyone on Earth.** Eight puzzles in three sizes, 24 a day, the same for every player, with no words to translate. *Jigu* (지구) is Korean for Earth.

**Play it: https://happybluebird.github.io/jigu/** · [print today's puzzles](https://happybluebird.github.io/jigu/print/)

![Jigu home page](docs/screenshot.png)

한국어 안내: [README.ko.md](README.ko.md)

## What you get

- **Eight games**: Sudoku, Stars (star battle), Binary (takuzu), Nonogram, Mines (no-guess minesweeper), Merge (2048 family), Path and Lights.
- **One daily set for the whole planet.** Every puzzle is generated in the browser from the calendar date, so there is no server, no database and nothing to publish each day.
- **Unique, fair puzzles.** Each generator proves its puzzle has exactly one solution, and Sudoku, Binary, Nonogram and Mines are checked against a human-style solver so no guessing is needed.
- **16 languages** as static pages with `hreflang` links, a sitemap and structured data: English, Korean, Japanese, Chinese (Simplified and Traditional), Spanish, Portuguese, French, German, Italian, Russian, Turkish, Arabic, Hindi, Indonesian and Vietnamese.
- **Daily habit loop**: streaks, an archive of earlier days, unlimited practice puzzles, challenge links and a spoiler-free share text.
- **A print page** in every language: today's five pencil puzzles on three sheets with solutions, straight from the browser's print dialog.
- **Revenue modules** you switch on in one file: support links per language, a paid print pack (`scripts/make-pack.mjs` builds the 100-puzzle PDF), a direct sponsor slot, display ads and analytics. See [docs/REVENUE.md](docs/REVENUE.md).
- **Zero dependencies.** Plain HTML, CSS and JavaScript modules. The build script and the tests need only Node 20 or newer.
- **Home-screen app.** Glass interface, an "Add to home screen" button (with the Safari steps on iOS), and an app dock for the eight games when launched from the home screen. Works offline once visited.
- Light and dark themes, keyboard play, right-to-left layout for Arabic.

## Run it locally

```bash
npm run dev      # builds, serves http://localhost:4173 and rebuilds on change
npm test         # engine and translation tests
npm run build    # writes the site to dist/
```

## Put it online with GitHub Pages

1. Create a repository on GitHub and push this folder to the `main` branch.
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Wait for the *Deploy to GitHub Pages* workflow to finish. The site is live at `https://YOUR-NAME.github.io/REPOSITORY/`.

The workflow in `.github/workflows/deploy.yml` runs the tests, builds the site and passes the public address to the build, so canonical links, `hreflang` tags and `sitemap.xml` are correct without any setup. To use your own domain, add it under **Settings → Pages → Custom domain**. The next deploy picks it up.

Any static host works too: run `SITE_URL=https://your.site npm run build` and upload `dist/`.

## Configure

Everything you are likely to change is in [`site.config.mjs`](site.config.mjs).

| Setting | What it does |
| --- | --- |
| `name` | Site name shown in titles, share texts and the footer |
| `epoch` | Date of puzzle #1. Earlier dates show the date instead of a number |
| `repo` | Adds the "Source code" and "Improve this translation" links |
| `contactEmail` | Shown on the sponsor page. This is where offers arrive |
| `locales` | Languages to build. Remove a code to drop a language |
| `monetization` | Ads, sponsor slot and support links. See [docs/REVENUE.md](docs/REVENUE.md) |
| `analytics` | Cloudflare Web Analytics, Plausible, GoatCounter or GA4 |
| `verification` | Google, Bing and Naver search console codes |

The build prints a note for every setting that is still empty.

## How the daily puzzles work

A puzzle is a pure function of a text seed such as `stars|hard|2026-12-01|1`: game, level, local calendar date and a generator version. The seed feeds a small integer-only random number generator, so every browser produces the same puzzle. A new set opens at each player's local midnight, which is why the home page map shows the midnight line moving around the planet.

If you change a generator, bump `GEN` in `src/js/game.js`. Saved progress is keyed by that number, so players never meet a half-solved puzzle that changed underneath them.

## Translations

Each language is one file in `src/locales/`. To add one, copy `en.json`, translate the values, and add the file name to `locales` in `site.config.mjs`. `npm test` checks that no string or placeholder is missing. The translations were written with care but not all were reviewed by native speakers, so corrections are welcome.

## Embed a puzzle

Any puzzle page works inside a frame:

```html
<iframe src="https://your.site/sudoku/?embed=1" width="420" height="640" style="border:0"></iframe>
```

## Project layout

```
site.config.mjs        settings
scripts/build.mjs      static site generator
scripts/dev.mjs        local preview server
src/js/games/          one file per game: generator, solver and interface
src/js/core/           shared pieces: random numbers, grid input, storage, dot-matrix numerals
src/js/game.js         the game page: timer, saving, sharing, daily and practice modes
src/js/home.js         the home page: dot map, countdown, today's progress
src/locales/           one JSON file per language
src/css/app.css        all styles
tests/                 engine and translation tests
```

## Credits and licence

Code: MIT, see [LICENSE](LICENSE). The dot map is derived from Natural Earth land data (public domain) through the `world-atlas` package (ISC). The puzzle types are classics of the logic puzzle tradition, implemented here from scratch.
