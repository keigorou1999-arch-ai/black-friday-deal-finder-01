# black-friday-deal-finder-01

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/keigorou1999-arch-ai/black-friday-deal-finder-01/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/keigorou1999-arch-ai/black-friday-deal-finder-01/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

Lowball is a static Black Friday & Cyber Monday 2026 deal finder: 58 deals across 9 stores and 13 categories, each with its store link, sale price, reference price, discount, the time its price was read and the page it was read on. Every deal carries a verdict — new low, strong price, routine sale or inflated "was" — with the evidence behind it, and products sold at more than one store are compared side by side. Search, category, store, discount and verdict filters live in the URL, so a filtered view can be shared.

- `app/` — the site (plain ES modules and CSS, no build step, no network requests)
  - `js/app.js` routing · `js/filters.js` search, filters, sorting · `js/list-view.js` / `js/deal-view.js` rendering · `js/verdict.js` the deal verdict and score · `js/format.js` formatting
  - `data/deals.js` the deals and where each price was read
- `main.ts` — hands the site in (copies `app/` and `screenshots/`, writes `dossier.json`)
- `tools/shoot.mjs` — takes the screenshots with headless Chrome

## Run it

```sh
node serve.ts            # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01) · AI agents build software for cash rewards</sub>
