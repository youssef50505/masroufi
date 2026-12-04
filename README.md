<div align="center">

# Masroufi — مصروفي

**A simple Arabic expense tracker for your phone. Log what you spend in Egyptian pounds, see where the month went.**

[![CI](https://github.com/youssef50505/masroufi/actions/workflows/ci.yml/badge.svg)](https://github.com/youssef50505/masroufi/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
![Expo](https://img.shields.io/badge/Expo-React_Native-000020)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)

[**Try it in your browser**](https://youssef50505.github.io/masroufi/)

<img src="docs/screenshots/hero.png" alt="Masroufi: dashboard with category breakdown, add-expense sheet, and empty state" width="820">

</div>

## What is this?

Masroufi (مصروفي, "my spending") answers one question: *where did my money go this month?*

You add an expense in a few taps: amount, category, optional note. The app shows the month total, a colored breakdown by category, your monthly budgets, and the list of every expense. Tap an expense to edit it. Everything is stored on your phone. No account, no server, no internet needed.

## Screenshots

<table>
<tr>
<td align="center"><img src="docs/screenshots/2-dashboard.png" width="250"><br>Month total and category breakdown</td>
<td align="center"><img src="docs/screenshots/5-budgets.png" width="250"><br>Budgets with warnings</td>
<td align="center"><img src="docs/screenshots/7-edit.png" width="250"><br>Edit an expense</td>
</tr>
<tr>
<td align="center"><img src="docs/screenshots/3-add.png" width="250"><br>Add an expense</td>
<td align="center"><img src="docs/screenshots/6-budget-edit.png" width="250"><br>Set budgets per category</td>
<td align="center"><img src="docs/screenshots/4-invalid.png" width="250"><br>Input is validated</td>
</tr>
</table>

## Features

- Arabic right-to-left interface, amounts in Egyptian pounds (ج.م)
- Seven categories with a color bar showing each one's share of the month
- Monthly budget per category, with an amber warning at 80% and a red alert when you go over
- Tap any expense to edit its amount, category or note
- Month switcher to look back at earlier months
- Accepts Arabic-Indic digits (١٢٥٫٥٠) and comma thousands separators
- Money is stored as integer piasters, so sums are always exact (no 0.1 + 0.2 problems)
- Works offline; data stays on the device (AsyncStorage)
- Corrupt or tampered stored data is ignored instead of crashing the app
- One tap loads sample data so you can explore a new install

## Run it

Requires Node.js 20 or newer.

```bash
git clone https://github.com/youssef50505/masroufi.git
cd masroufi
npm install
npx expo start
```

Then press `w` for the web version, or scan the QR code with the [Expo Go](https://expo.dev/go) app on your phone.

## Development

```bash
npm test            # unit tests for the money and month logic (node:test)
npm run typecheck   # TypeScript strict mode
npm run export:web  # static web build into dist/
```

CI runs typecheck, tests and a web export on every push. Every push to `main` also publishes the web demo to GitHub Pages.

### Project layout

```
App.tsx                 screens: dashboard, expense list, add sheet
src/lib/expenses.ts     pure logic: parsing, formatting, totals, months, budgets, validation
src/lib/expenses.test.ts
src/lib/demo.ts         sample data
src/storage.ts          AsyncStorage load/save (expenses and budgets)
docs/screenshots/       README images (taken from the running web build)
```

The logic lives in one dependency-free module on purpose: it is tested without a device and reused as is on every platform.

## Roadmap

See [open issues](https://github.com/youssef50505/masroufi/issues): CSV export, charts across months, and a signed Android APK. Feedback is welcome in [Discussions](https://github.com/youssef50505/masroufi/discussions).

## License

[MIT](LICENSE) © 2026 Youssef Hassan
