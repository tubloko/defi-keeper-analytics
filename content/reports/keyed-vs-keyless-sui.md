---
title: "Keyed vs Keyless Liquidations on Sui: NAVI, Suilend, Scallop"
description: "An exact per-transaction test of how much Sui lending liquidation value needed a keyed Pyth price push versus value open on public on-chain prices."
date: "2026-11-30"
tags: ["liquidations", "sui", "oracles", "pyth", "navi", "suilend", "scallop"]
keyFindings:
  - "From Sep to Nov 2026, keyed liquidations on NAVI, Suilend and Scallop earned all liquidators a median $36.4k per month in realized net, versus a median $5.6k for keyless ones."
  - "Keyless market-wide net was $5.6k in September, $10.5k in October and $4.5k in November, with an upper bound of $15.4k in November once borderline Suilend events are included."
  - "Competitors' keyed price pushes made 342 of 370 timed keyless events liquidatable, worth $18.1k of $18.4k in market-wide net."
  - "About 60% of keyless market-wide net was taken less than one second after the position became liquidatable on public prices."
  - "Keyless liquidations went to 103 distinct winners, with the top three taking 60%."
---
On Sui's lending markets, most liquidation value goes to bots that push their own fresh Pyth price inside the liquidation transaction. We reconstructed each winning position's health at the exact chain state the winner's transaction consumed, for NAVI, Suilend (both markets) and Scallop from August 26 to November 29, 2026. The result is an exact split between value that required a keyed price feed and value that was open on public on-chain prices. All dollars are market-wide realized net across all liquidators.

## Keyed vs keyless, defined

Pyth on Sui is a pull oracle: a signed price update must be pushed on chain before a protocol can use it. Fresh signed updates come from Pyth's Hermes service or Pyth Pro stream, which required an access key in our checks from late August 2026 (sub-second Pyth history returned HTTP 401 without one).

| Lane | Meaning |
|---|---|
| **Keyed** | The position was not liquidatable on the on-chain state just before the winner's push; or no fresh keyless price existed; or the price that tipped it was pushed by the winner itself in an earlier transaction ("self-push"). |
| **Keyless (public)** | Liquidatable on the chain state immediately before the winner's transaction. |
| **Undetermined** | Could not be classified exactly; reason given. |

## Results for the whole stack

| Month (UTC) | Keyed: txs / net | Keyless: txs / net | Undetermined: txs / net | Keyless upper bound |
|---|---|---|---|---|
| Aug 26 to 31 | 29 / $7,237 | 66 / $42 | 3 / $4 | $64 |
| Sep | 190 / $25,841 | 144 / $5,582 | 8 / $93 | $7,872 |
| Oct | 283 / $71,081 | 123 / $10,546 | 26 / $158 | $10,839 |
| Nov 1 to 29 | 969 / $36,360 | 850 / $4,494 | 77 / $1,444 | $15,413 |
| Sep to Nov median / mean per month | $36.4k / $44.4k | $5.6k / $6.9k | | $10.8k / $11.4k |

These totals use calendar months and this report's health-factor reconstruction, so they differ slightly from the September 1 to November 29 split in the [Sui liquidator speed report](/reports/sui-liquidator-speed/).

The upper bound adds Suilend keyed events whose pre-push health factor was within 0.05% above 1, inside the reconstruction's tolerance (41 events / $2,290 in September, 46 / $293 in October, 245 / $10,919 in November). Because the reconstruction omits accrued interest, which biases health upward, these borderline events lean keyless.

Keyed liquidations are 6 to 8 times larger than keyless ones by median month. Both are concentrated on stress days: NAVI on October 8 alone is about $7k of October's keyless value.

## By protocol

| Protocol | Month | Keyed | Keyless | Undetermined |
|---|---|---|---|---|
| [NAVI (Sui)](/protocols/k069/) main | Sep | 27 / $19,941 | 2 / $2,019 | 1 / $92 |
| NAVI main | Oct | 86 / $67,706 | 29 / $9,454 | 3 / $128 |
| NAVI main | Nov 1 to 29 | 348 / $11,088 | 141 / $959 | 6 / $165 |
| [Suilend (Sui)](/protocols/k102/) main | Sep | 155 / $5,673 | 117 / $3,469 | 4 / $0 |
| Suilend main | Oct | 166 / $2,929 | 59 / $890 | 1 / $0 |
| Suilend main | Nov 1 to 29 | 523 / $22,845 | 630 / $2,200 | 1 / $0 |
| Suilend second market | Sep to Nov | 25 / $319 | 3 / $0 | 1 / $1 |
| [Scallop (Sui)](/protocols/k093/) | Sep | 8 / $227 | 25 / $94 | 0 |
| Scallop | Oct | 28 / $421 | 34 / $202 | 0 |
| Scallop | Nov 1 to 29 | 76 / $2,133 | 77 / $1,335 | 0 |

NAVI isolated markets (95 transactions, $1.3k) were not reconstructed. Dust liquidations under $1 gross are excluded. The table already moves 101 self-push events ($1,528) from keyless to keyed. An earlier, proxy-based estimate of the keyed pool was confirmed within about 5%.

## How quickly keyless opportunities were taken

For 550 keyless events with at least $1 net, we walked back through the Pyth price object history of every leg of the position. We found the write after which the position stayed liquidatable, then the first moment all legs had a price fresh enough for a keyless refresh (60 s; 30 s on Scallop). The delay is the winner's checkpoint time minus that moment. A **checkpoint** is Sui's unit of finalized transactions, with timestamps at roughly 0.25 s resolution here.

| | n | p10 | p50 | p90 | max |
|---|---|---|---|---|---|
| All | 370 | 0.0 s | 1.83 s | 8.5 s | 1,341 s |
| NAVI | 89 | 0.0 s | 1.89 s | 8.1 s | 1,341 s |
| Suilend | 221 | 0.0 s | 1.60 s | 8.1 s | 110 s |
| Scallop | 60 | 0.0 s | 2.0 s | 11.8 s | 32 s |

| Reaction window | Market-wide net | Share |
|---|---|---|
| Under 1 s | $11.2k | 60% |
| 1 to 3 s | $1.1k | |
| 3 to 10 s | $2.2k | |
| 10 to 60 s | $3.9k | mostly one $2.8k Suilend event on Sep 25 (18 s) |
| Over 1 minute | $27 | |

Keyless value with at least 3 seconds of window was about $3.3k in September, $1.5k in October and $1.3k in November.

## Who makes keyless events liquidatable

Other liquidators' keyed pushes made 342 of the 370 timed keyless events liquidatable, worth $18.1k of $18.4k. Usually that push was part of a competitor's own liquidation, or an attempt on a different position. Neutral pushers (not liquidators) account for only 28 events and $241. In practice, a keyless liquidator does not wait for a neutral oracle update. It rides prices that keyed competitors post, typically one to two seconds before those competitors land themselves. Keyless value went to 103 distinct winners, top three taking 60%: largely the same bots that dominate the keyed lane.

## What it means

The key-gated lane is where Sui lending liquidation value sits, at roughly 85 to 90% of the total. The public lane exists, about $5.6k per median month for all liquidators combined, but it is opened mostly by competitors' own price pushes and is mostly taken within a second. The slower remainder is small and dominated by a few stress-day outliers.

Separately, at least one third-party service exposes public Pyth payloads without a Pyth key; whether its terms permit liquidation use is a separate question we did not resolve.

## Method and caveats

- **Exact pre-state:** every shared object and dynamic field was read at the version just before the winning transaction, which is exactly the state that transaction consumed. Pyth price objects were read before and after.
- **Rules** came from the public protocol sources: NAVI health-factor logic with 15 s price freshness and a 60 s Pyth age limit; Suilend's weighted-borrow versus unhealthy-borrow rule with same-second refresh; Scallop's liquidation evaluator with a 30 s Pyth rule.
- **Self-checks:** reconstructed in-transaction health was below 1 for 655 of 655 NAVI transactions and all 255 Scallop transactions; on Suilend 1,137 of 1,160 push transactions, with the remainder treated as undetermined or covered by the upper bound.
- **Gaps:** Suilend borrow interest since the last reserve update is not accrued; NAVI borrow weights assumed default and its Supra secondary feed freshness not read (11 undetermined events, $386); Scallop's secondary-rule agreement not checked. Timing holds balances fixed and ignores stored-but-fresh protocol prices (15 events, $1.36k).
- **Sample:** three months dominated by stress days. Data from the free public Sui GraphQL endpoint and public protocol source code.
