# Krok Labs — DeFi liquidation analytics

Static website with public analytics on DeFi liquidation and keeper markets:

- **Live liquidations** (`/live/`): completed liquidations collected hourly from public chains — Aave V3 on Ethereum, Arbitrum,
  Base, Optimism and Polygon; Kamino Lend, marginfi and Jupiter Lend on Solana. Per-source and per-chain pages with recent
  liquidations, daily/weekly/monthly totals and top-liquidator shares. Sui (NAVI, Suilend), Morpho and Dolomite are planned.
- **Protocol board** (`/board/`): a filterable, sortable table of protocol × chain × action rows with market-wide money per
  month and a public status, plus one page per row (`/protocols/<id>/`).
- **Reports** (`/reports/`): research articles and the methodology.

All money figures are **market-wide** (all liquidators/keepers combined) and estimated. Nothing on the site is anyone's income
or financial advice. Only completed liquidations are published — never positions that are close to liquidation.

## Stack

Next.js (App Router, `output: 'export'`), TypeScript, Tailwind CSS. No backend, no secrets in the client, no analytics trackers.
The site builds from committed files only.

## Data

| Path | What | Produced by |
| --- | --- | --- |
| `data/board.json` | Sanitized protocol board | `scripts/build-data.mjs` from a private research folder (not in this repo) |
| `content/reports/*.md` | Articles (front matter + Markdown) | Written by hand from private research notes |
| `data/live/*.json` | Live liquidation aggregates | `scripts/collect-live.mjs`, run hourly by GitHub Actions |

`scripts/build-data.mjs` reads one Markdown file per protocol row from a private research folder
(`KEEPER_RESEARCH_DIR=/path node scripts/build-data.mjs`) and keeps only factual fields (name, chain, scope, market-wide money,
a short evidence summary, a public status). Internal notes, decisions and operational details are dropped; addresses are
shortened. You do not need the research folder to build the site.

`scripts/check-sanitized.mjs` fails the build if forbidden patterns appear in committed data/content (`npm run check`) or in the
built site (`out/`, run automatically after `npm run build`): non-English script, internal host names/paths, IPs, API-key markers,
RPC endpoints, full wallet addresses (EVM 40-hex, Sui 64-hex, Stellar, base58) except a small allowlist of public program ids.
Transaction hashes are allowed only as `tx` fields and explorer `/tx/` links. Deployment-specific patterns are not kept in
the repo: put them in a git-ignored `scripts/forbidden.local.json` (a JSON array of regex strings) or in the
`SANITIZE_EXTRA_RE` environment variable (one regex per line, e.g. a CI secret).

## Live collector

`node scripts/collect-live.mjs` — no dependencies, Node 20+. It reads Aave V3 `LiquidationCall` logs in small block ranges and
Solana program transactions, prices tokens with the keyless DefiLlama coins API, shortens liquidator addresses for display (0x + 6 hex on EVM, 6 characters on Solana; counts use a 12-character prefix),
and writes aggregates to `data/live/`. Each source fails soft: on error it keeps its last good data and shows a status.

On Solana, busy programs are sampled (newest `SOLANA_MAX_TX` transactions per program per run), so Solana counts are a lower bound.
Without `SOLANA_RPC_URL` the collector uses keyless public endpoints (`https://solana-rpc.publicnode.com`, falling back to
`https://api.mainnet-beta.solana.com`), paced to at most 3 requests per second with exponential backoff on 429/5xx and an overall
per-run cap (`SOLANA_MAX_CALLS`, default 900). Each source records `coverageFrom`, and the site labels 7/30-day windows as
"since <date>" until they are fully covered.

### GitHub Actions

`.github/workflows/collect.yml` runs hourly, commits `data/live/` only when it changed, and the push triggers a Vercel deploy.

Repository secrets (Settings → Secrets and variables → Actions):

| Secret | Required | Purpose |
| --- | --- | --- |
| `SOLANA_RPC_URL` | no | Optional Solana JSON-RPC override (e.g. keyed). Use a key dedicated to this collector so it cannot exhaust a quota shared with other software. Never committed or printed; errors are scrubbed. |
| `RPC_ETHEREUM`, `RPC_ARBITRUM`, `RPC_BASE`, `RPC_OPTIMISM`, `RPC_POLYGON` | no | Override the keyless public EVM endpoints |

Optional tuning env: `LIVE_BACKFILL_HOURS` (first-run lookback, default 24), `LIVE_MAX_CHUNKS`, `SOLANA_MAX_SIGS`,
`SOLANA_MAX_TX` (default 150 keyless / 400 keyed per program per run), `SOLANA_MAX_CALLS`, `SOLANA_PACE_MS`, `LIVE_ONLY`
(comma-separated source ids).

## Local development

```bash
npm ci
npm run dev                 # http://localhost:3000
npm run build               # static export to out/ (+ sanitizer checks)
npm run preview             # serve out/ locally
LIVE_BACKFILL_HOURS=6 node scripts/collect-live.mjs   # refresh live data (keyless by default)
```

## Configuration

- Base URL (canonical, sitemap, Open Graph, JSON-LD): `SITE_URL` env at build time, default
  `https://defi-keeper-analytics.vercel.app`. Set `SITE_URL=https://kroklabs.com` in Vercel when the custom domain is live.
- Contact form: plain HTML POST to Formspree (`lib/site.ts`, `formspree`). Formspree's reCAPTCHA and domain restriction are on,
  so submissions from localhost or preview deployments are rejected — that is expected. After a successful submit Formspree shows
  its own confirmation page.

## License

MIT — see [LICENSE](LICENSE).
