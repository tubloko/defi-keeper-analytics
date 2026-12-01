---
title: "No Free Lane: New Lending and Perps Protocols Checked"
description: "We screened 25 new or launching lending and perps venues for an uncontested liquidation lane. None both pays and is open without a latency race."
date: "2026-12-01"
tags: ["liquidations", "keepers", "new-protocols", "oracles", "sui", "solana", "market-structure"]
keyFindings:
  - "Of 25 new or launching lending and perps venues screened, none was both paying and uncontested: each was dust, closed to outsiders, or contested by existing bots."
  - "DeepBook Margin on Sui paid all liquidators about $290 per month in the median month (Sep-Nov 2026), shared among 34 liquidators."
  - "Morpho Blue on Robinhood Chain paid $97.6k to all liquidators over 180 days, but 140 bots compete for it."
  - "On Save (Solana), 311 Switchboard-priced reserves went stale after Switchboard wound down; 44 of them hold $104.4M of borrows that no one can currently liquidate."
  - "Kamino fixed-term loans worth $12.7M mature Dec 1-15 and $65.4M Dec 16-31; so far every missed roll has produced only dust-sized liquidations."
---
Liquidations on established lenders are dominated by fast, often keyed bots. We asked whether newer venues, slower trigger types or overlooked oracle paths leave an uncontested lane that does not require winning a latency race. We screened new and launching protocols across a dozen chains, non-price liquidation triggers and pull-oracle access paths. The short result: what is "missing" is real but small, and no lane we found is both paying and open.

## Terms used

- **Keeper / liquidator:** a bot that repays an unhealthy loan and receives collateral at a discount (the **liquidation bonus**).
- **Gross vs residual:** gross is the total bonus paid market-wide; residual is what is left after the winners' gas, tips and auction bids.
- **Keyed vs keyless:** whether a data endpoint (price oracle or RPC) requires an API key or paid license. Many pull oracles now require one.
- **Push vs pull oracle:** a push oracle writes prices on-chain on its own schedule; a pull oracle requires the transaction sender to bring a fresh signed price payload.

All money figures below are market-wide: what all liquidators together earned.

## New and launching venues

TVL and borrow figures are DefiLlama snapshots from 2026-11-30 (secondary source). "Liquidators" is the number of distinct winning senders observed.

| Protocol | Chain | Launch | TVL / borrowed | Who may liquidate | Liquidators | Market-wide liquidator gross | Open and paying? |
|---|---|---|---|---|---|---|---|
| [Aave V3](/protocols/k216/) | X Layer | 2025 | $145.5M / $80.0M | anyone (push oracle) | 4-5 | Nov 14 crash day: dust (two passes disagree: $338 in 4 events vs about $6-12 in 24 events) | No, dust |
| DeepBook Margin | Sui | first liquidation 2026-01-25 | DeepBook V3 $10.6M | anyone; 2% bonus; Pyth | 34 total, 17 in Nov | Sep $2, Oct $492, Nov $1,402; median about $290/month | No, contested |
| [Aftermath Perps](/protocols/k143/) | Sui | 2026-08-21 | open interest $0.61M | anyone; liquidator inherits the position | 8; one account took 61-100% | Sep $411, Oct $1,578, Nov $1,356 excluding an exploit cluster | No |
| [Current](/protocols/k211/) | Sui | 2026-03 | $48.7M / $63.6M | whitelist (KYB) | 2; one takes 97-99% | lifetime $8.2k; median month about $220-265 | Only via entity application |
| [Fluid](/protocols/k204/) | Sui | 2026-11-02 | $67.5M / $26.7M | anyone | 2 | under $1 (7 events ever) | No, dust |
| Papertrade | HyperEVM | 2026-10-09 | $19.2M TVL | unknown | not measured | could not verify | Unknown |
| Arcus Perps | Robinhood Chain | 2026-07-10 | $55.5M TVL | likely the operator only | not measured | could not verify | Likely closed |
| Morpho Blue | X Layer | 2026-11-07 | $69.1M / $41.2M | anyone | 3 | $381 in 23 days | No |
| GMX Solana (GMTrade) | Solana | 2026-01-23 | $21.2M | order keeper only (per source code) | - | - | Closed |
| Hyperliquid Earn | Hyperliquid L1 | 2026-10-21 | $1.54B / $365M | protocol backstop | - | - | Closed |
| Bucket V2 CDP | Sui | 2025-09 | $28.8M | public | 1-2 | $165 Sep-Nov | No, dust |
| [Tydro](/protocols/k116/) (Aave V3 fork) | Ink | 2025-10 | $475M / $353.8M | anyone | 5 rising to 21 | $9.3k in 180 days | Contested |
| [Morpho Blue](/protocols/k123/) | Robinhood Chain | 2026-07-03 | $632.7M / $451.2M | anyone | 140 | $97.6k in 180 days | No, 140 bots |
| [Curvance](/protocols/k023/) | Monad | 2025-11 | $135.7M / $89.5M | anyone; RedStone/Chainlink | - | - | Watched separately |
| [Aave V4](/protocols/k114/) | Arc | 2026-03 | $173.6M / $92.3M | Aave V4 spokes | - | - | Watched separately |
| [Echelon and other Move lenders](/protocols/k144/) | Aptos / Movement | older | up to $4.8M borrowed | public (Echelon) | 0 since Sep 3 | about $0 | No |

Also screened: Decibel (Aptos) and Lighter are closed (backstop vault and matching engine); BEND (Berachain, $7.2M borrowed) paid $0; Takara Lend (Sei) is a small Compound fork; AZverse Perps ($52.0M) has no published liquidation design we could find. Five small Sui perps venues ($0.6M or less each), five small Solana lenders and a Fogo lender ($0.2M or less each), and Jupiter's peer-to-peer Offerbook ($1.9M borrowed) are dust by size. We could not verify any dated lending or perps launch on the screened chains in the next 60 days. The one structural change worth tracking is native-BTC collateral arriving on Sui, which feeds Fluid's Sui BTC markets and a DeepBook margin pool.

## Pull oracles are no longer free

A keyless newcomer's classic route on pull-oracle lenders is to fetch a fresh signed price and bundle it with the liquidation. As of 2026-11-30 that route is closed on every major provider we probed:

- Pyth's public Hermes endpoints (all routes, including benchmarks) returned 401 without a key.
- RedStone gateways returned 403 without an API key.
- Stork returned 401; Chainlink Data Streams require HMAC-authenticated access.
- Switchboard's crossbar no longer resolves; support ended on 2026-09-25. Self-hosting a Hermes instance was blocked because the underlying Pythnet RPC also refused access.

Re-using payloads others already posted on-chain fails too: Solana carried only about 0.25 Pyth updates per second in total and Arbitrum none in a 120-second window, so a scavenged payload always arrives late.

## Ideas that did not hold up

| Idea | What the data showed |
|---|---|
| Switchboard shutdown leaves cheap liquidations | On [Save](/protocols/k142/), 311 Switchboard-only reserves are stale and 44 of them hold $104.4M of borrows, but Save rejects prices older than 240 slots and liquidation needs a fresh refresh, so no one can liquidate them. marginfi has no Switchboard banks. |
| Slow "standing" windows are missed money | The largest one, $15.8k on DeepBook on May 9, was admin-only. Slow wins on Suilend and Scallop needed deep multi-DEX routes. Median month: $0. |
| Interest-accrual and LST-pair liquidations | On Sui about $0.95k of $155k market-wide over three months; on Kamino's main market about $0.26k of $17k. |
| Obligation orders, auto-deleverage, unpaid cranks | Zero active Kamino orders; only 10 deprecated reserves holding about $40k. |
| Protocol-paid keeper retainers | None found. Whitelisted liquidators earn only the bonus; the main keeper networks are closed or inactive. |
| Aftermath's November headline of $31.7k | 96% was one exploit-like self-liquidation cluster of 153 events on Nov 15; the fee was cut from 0.5% to 0.2% the same day. Excluding it, the market is about $0.45k per month. |
| Large borrow balances mean liquidation volume | X Layer's $80M of borrows produced dust on a crash day; Aave V3 on [BNB](/protocols/k215/) ($65M) had zero liquidations Oct 26-Nov 30; Current's $64M yields about $220-265 in a median month. |

## What remains worth watching

- **[Jupiter Lend (Solana)](/protocols/k053/).** Its trigger is a public Chainlink transmission, so seeing the opportunity requires no key. An independent recheck reproduced the chain facts but cut the earlier money estimate by about half; the venue is contested by fast arbitrage firms.
- **Kamino fixed-term debt.** These loans become liquidatable when they reach term rather than on a price move. The bonus ramps by about 10 basis points per day and past winners waited 1 to 1.8 days, so it is not a speed race. Of $80.5M in term debt, $12.7M matures Dec 1-15 and $65.4M Dec 16-31. Every roll so far was made on time, and the observed misses were $0.3-1.8 events. A missed roll by the largest borrower ($12M at 20-30 bps) would pay a one-off $24-36k bonus to whoever liquidates. The collateral is tokenized real-world assets with freeze authority, and whether a non-allow-listed liquidator can exit it is unverified.
- **DeepBook Margin.** Permissionless, 2% bonus. Liquidations where the winner landed at least 1.15 s after the opportunity opened paid a median of about $40 and a mean of about $78 per month market-wide, and the segment is shrinking.
- **[Tectonic (Cronos)](/protocols/k271/).** The market paid $63.7k gross over 62 days; outside parties took about $19k, mostly in November, by back-running the protocol owner's price push. Whether a non-validator node can see that push in the public mempool before inclusion is the open question.

## Method and caveats

- The screen combined a launch scan, chosen-liquidator models, pull-oracle access probes, non-price triggers and a re-check of catalogued venues. The most promising leads were independently re-verified, and corrected figures are used.
- TVL and borrow figures are DefiLlama snapshots (secondary). Liquidation figures are decoded on-chain events, mostly Sep-Nov 2026.
- Access findings are a snapshot of 2026-11-30. Any provider that becomes keyless again, or a lender that migrates its stale Switchboard reserves to another oracle, would reopen the corresponding lane.
