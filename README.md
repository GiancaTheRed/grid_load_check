# Grid Load Check

An interactive dashboard that checks the quality of electricity load data for Italy, Germany, France and Spain, and compares it with the day-ahead forecast.

**[Open the live demo](https://giancathered.github.io/grid_load_check/)**

![Grid Load Check showing Italy: summary figures, load against forecast, a day by hour map of forecast misses and the issue list](docs/screenshot.png)

> **This code is part of a challenge**: build an app with [Claude Code](https://claude.com/claude-code) in about half an hour. It was written in a pair-programming session with Claude.

## What it does

- **Load and forecast**: a D3 chart at 15-minute resolution. Choose a period by dragging, and read values with the pointer or the arrow keys.
- **Day by hour map**: shows when the load moves away from the forecast. Click a day to open it.
- **Issue list**: click an issue to see it in the chart, mark it as confirmed or as a false alarm, and export the list to CSV.
- **Error simulation**: adds 5 known errors to the data and reports how many the checks find. It is off by default, and a notice is shown while it is on.

Charts and figures animate between countries and periods, unless the system asks for reduced motion.

## Checks

| Check | When it triggers |
|---|---|
| Missing data | The reading is absent |
| Isolated spike | The value is more than 15% away from the median of its neighbours |
| Stuck value | The same value repeats for at least 4 readings (1 hour) |
| Off forecast | The difference stays above the chosen tolerance for at least 1 hour |

The first three point to a possible measurement error, so those readings are left out of the energy, peak and forecast error figures. The fourth can be real but unexpected consumption, so it stays in.

## Getting started

Requires Node 20, 22 or 24.

```bash
npm install
npm run dev
```

Other commands: `npm test`, `npm run build`, `npm run fetch-data -- 2026-11-02 2026-12-20`.

## Project structure

| Folder | Contents |
|---|---|
| `src/components` | One React component per part of the page |
| `src/hooks` | Data loading, animation and element width |
| `src/lib` | Checks, statistics, simulation and formatting, with no React code |
| `scripts` | The script that downloads the data |

## Data

The data comes from the [Energy-Charts](https://www.energy-charts.info) API (Fraunhofer ISE), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Only the grid load and its day-ahead forecast are kept. The API does not accept browser calls from other sites, so `scripts/fetch-data.mjs` saves a copy in `public/data`. The included copy covers 2 November to 20 December 2026.

## Limitations

- The data is a saved copy, not a live feed.
- Reviews are kept in memory and are lost when the page is reloaded.
- The thresholds are sensible choices for a demo, not calibrated on real faults.

## Built with

React, TypeScript, D3, Vite and Vitest. The typeface is [Archivo](https://github.com/Omnibus-Type/Archivo) (SIL Open Font License).
