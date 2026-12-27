// Downloads actual load and day-ahead load forecast from Energy-Charts and
// stores one snapshot per country. The API's CORS policy does not allow calls
// from other origins, so the app reads these files instead.
//
// Usage: npm run fetch-data -- [start] [end]   (YYYY-MM-DD, inclusive)
import { mkdir, writeFile } from 'node:fs/promises'

const API = 'https://api.energy-charts.info'
const COUNTRIES = ['it', 'de', 'fr', 'es']
const [start = '2026-11-02', end = '2026-12-20'] = process.argv.slice(2)
const outDir = new URL('../public/data/', import.meta.url)

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function get(path, params) {
  const url = `${API}/${path}?${new URLSearchParams(params)}`
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(url)
    if (res.ok) return res.json()
    if (res.status !== 429 && res.status < 500) throw new Error(`${res.status} ${url}`)
    await sleep(attempt * 5000)
  }
  throw new Error(`Giving up on ${url}`)
}

await mkdir(outDir, { recursive: true })
for (const country of COUNTRIES) {
  const power = await get('public_power', { country, start, end })
  await sleep(1500)
  const forecast = await get('public_power_forecast', {
    country, production_type: 'load', forecast_type: 'day-ahead', start, end,
  })
  await sleep(1500)

  const load = power.production_types.find((p) => p.name === 'Load')?.data
  if (!load) throw new Error(`No load series for ${country}`)
  const forecastAt = new Map(forecast.unix_seconds.map((t, i) => [t, forecast.forecast_values[i]]))

  const snapshot = {
    country, start, end,
    source: 'Energy-Charts (Fraunhofer ISE)',
    fetchedAt: new Date().toISOString(),
    time: power.unix_seconds,
    load,
    forecast: power.unix_seconds.map((t) => forecastAt.get(t) ?? null),
  }
  await writeFile(new URL(`${country}.json`, outDir), JSON.stringify(snapshot))
  console.log(country, load.length, 'points,', load.filter((v) => v == null).length, 'missing load')
}
