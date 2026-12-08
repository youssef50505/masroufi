# مصروفي (Masroufi)

[![CI](https://github.com/youssef50505/masroufi/actions/workflows/ci.yml/badge.svg)](https://github.com/youssef50505/masroufi/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A small expense tracker for the Egyptian pound: log what you spend, see the month by category,
and set a monthly budget per category. Built with Expo and React Native, so the same code runs
on Android, iOS and the web.

**Web demo:** https://youssef50505.github.io/masroufi/

## Screenshots

Empty state, ready for a first expense:

![The empty state](docs/screenshots/1-empty.png)

A month of spending, with per-category budgets:

![The dashboard with categories and budgets](docs/screenshots/2-dashboard.png)

Adding an expense:

![The new-expense sheet](docs/screenshots/3-add.png)

Editing the monthly budgets:

![The budget sheet](docs/screenshots/5-budgets.png)

## Features

- Amounts are stored in piasters (integers), so totals never drift the way floating point does.
- Arabic input: `١٢٥٫٥`, `125.5`, `1,250` and `1,250.75` all parse to the right amount.
- Monthly budget per category with three states: ok, close to the limit (80%) and over.
- Month by month navigation, category shares, and a delete/edit flow for every expense.
- Everything is saved on the device with AsyncStorage; corrupt data is dropped on read instead of crashing.
- Sample data button so a new user can see the app working in one tap.
- Right-to-left Arabic layout, and every control has a screen-reader label and is keyboard focusable on the web.

## Run locally

```bash
git clone https://github.com/youssef50505/masroufi.git
cd masroufi
npm ci
npm run web          # http://localhost:8081
npm test             # 23 unit tests (Node 22+)
npm run typecheck    # tsc --noEmit
```

## Production

The web build is a static bundle produced by Expo. `EXPO_BASE_URL` sets the path it is served
from: `/masroufi` for GitHub Pages (the default) or `/` for a domain root or a container.

```bash
EXPO_BASE_URL=/ npx expo export --platform web --output-dir dist
python3 -m http.server 8000 --directory dist    # http://localhost:8000
```

Container (build stage runs the export, nginx serves it, health check included):

```bash
docker build -t masroufi .
docker run --rm -p 8080:8080 masroufi
curl -fsS http://127.0.0.1:8080/healthz          # ok
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/   # 200
```

The Android and iOS builds use the usual Expo commands (`npx expo run:android`,
`npx expo run:ios`, or EAS Build). No secrets are needed: there is no server and no API key,
and `.env.example` lists the only variable, `EXPO_BASE_URL`.

## Project layout

| Path | Purpose |
| --- | --- |
| `App.tsx` | Screens, sheets and styles. |
| `src/lib/expenses.ts` | Money parsing, totals, budgets and sanitising. Pure functions. |
| `src/lib/demo.ts` | Sample data for the empty state. |
| `src/storage.ts` | AsyncStorage read/write with corruption handling. |
| `src/lib/expenses.test.ts` | Unit tests with `node:test`. |
| `app.config.js` | Makes the web base path configurable. |
| `Dockerfile`, `nginx.conf` | Production image for the web build. |

## License

MIT, see [LICENSE](LICENSE).
