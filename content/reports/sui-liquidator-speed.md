---
title: "Sui Liquidators: Operators, Reaction Speed and Send Paths"
description: "Who wins liquidations on NAVI, Suilend and Scallop, how fast they land after a Pyth price, and why gas bidding and in-transaction price pushes decide the race."
date: "2026-11-30"
tags: ["liquidations", "sui", "competition", "latency", "navi", "suilend", "scallop", "pyth"]
keyFindings:
  - "All liquidators combined realized about $154.4k net on NAVI, Suilend and Scallop from Sep 1 to Nov 29 2026, 86% of it ($132.7k) in liquidations that needed a freshly pushed keyed Pyth price."
  - "148 winning wallets cluster into about 39 operators, and the top three operators took 76% of market-wide net."
  - "The top three operators land a median 0.52 to 0.61 s after the Pyth publish second of the price they push."
  - "Winning gas bids ran at a median 650x to 27,700x the reference gas price by operator, and up to 345,000x at the 90th percentile."
  - "Only about 5.3% of market-wide net ($8.2k over three months) was won by a liquidator that landed more than about a second after the keyless signal."
---
Liquidations on Sui's main lending markets are dominated by three operators who run their own Pyth price feeds and land within roughly half a second of a new price. We clustered the winning wallets on NAVI, Suilend and Scallop between September 1 and November 29, 2026, measured their reaction times, and examined how they pay for inclusion. All dollar figures are market-wide realized net: what all liquidators together kept after repaying debt.

## Background: two kinds of liquidation on Sui

All three protocols price collateral with Pyth. Pyth on Sui is a pull oracle: anyone can submit a signed price update to an on-chain PriceInfoObject, but fresh signed updates come from Pyth's Hermes service or Pyth Pro stream, which (in our checks) require an access key. That splits liquidations into two lanes:

- **Keyed lane:** the position was not liquidatable on the price already on chain. The winner fetched a newer signed price, pushed it, and liquidated, all inside one programmable transaction block (PTB, Sui's atomic multi-call transaction).
- **Public lane (keyless):** the position was already liquidatable on the on-chain price. Anyone watching the chain could act.

Sui finalizes transactions in **checkpoints** (roughly every quarter second in this data). There is no private order flow on Sui in 2026: the Shio auction shut down in May 2026, so ordering is by gas price.

## Summary by protocol

| Protocol | Market-wide net, Sep to Nov (keyed / public) | Wallets to operators | Top-1 / top-3 operator share | Top operators: keyed-lane landing after Pyth publish second, median |
|---|---|---|---|---|
| [NAVI (Sui)](/protocols/k069/) main | $112.5k ($98.9k / $13.3k) | 78 to 25 | 29% / 73% | 0.51 to 0.55 s |
| [Suilend (Sui)](/protocols/k102/) | $37.5k ($31.1k / $6.4k) | 80 to 32 | 40% / 89% | 0.48 to 0.62 s |
| [Scallop (Sui)](/protocols/k093/) | $4.4k ($2.7k / $1.7k) | 23 to 16 | 32% / 74% | 0.59 s (top operator) |
| All three | $154.4k ($132.7k / $21.4k) | 148 to 39 | 29% / 76% | 0.52 to 0.61 s |

Keyed plus public can be slightly below the total (for example $132.7k + $21.4k = $154.1k of $154.4k): the remainder is events whose lane could not be determined. The [keyed vs keyless report](/reports/keyed-vs-keyless-sui/) uses calendar months and a different lane reconstruction, so its Sep to Nov split differs slightly.

Top-3 concentration rose through the period: 78% in September, 79% in October, 81% in November by month.

## Who the operators are

We linked wallets by four kinds of evidence: calls into the same private (non-protocol) Move package, a common funding wallet (excluding exchange-like funders), profit swept to the same collector address inside winning transactions, and, for a looser grouping, a shared obfuscated code family. No winning transaction was gas-sponsored, so sponsorship gave no links.

| Operator | Wallets | Market-wide net, Sep to Nov | Share | Notes |
|---|---|---|---|---|
| Operator 1 | 1 | $44.3k | 28.7% | NAVI, Suilend, Scallop; own package with a conditional Pyth update |
| Operator 2 | 3 | $38.2k | 24.7% | NAVI, Suilend; common funder and profit collector |
| Operator 3 | 6 | $34.8k | 22.6% | NAVI, Suilend; common funder |
| Operator 4 | 26 | $17.2k | 11.1% | NAVI; wallet farm |
| Operator 5 | 62 | $8.2k | 5.3% | NAVI, Suilend; wallet farm, same code family as Operator 4 |
| Operators 6 to 8 | 8 | $7.2k | 4.7% | Includes two general arbitrage bots |
| Rest | 42 wallets, 31 operators | $4.4k | 2.9% | |

Operators 4 and 5 share a code family; combined they run 88 wallets and took 16.4%. This looks like one wallet-farm design rather than more independent competitors. Clustering raises measured concentration: NAVI's top three go from 69% by wallet to 73% by operator, Suilend's from 74% to 89%.

## How fast they are

For keyed-lane wins, we compared the Pyth `publish_time` of the price the winner pushed with the checkpoint timestamp of the winning transaction. Pyth publish time is rounded down to the second, so the true signal-to-landing time is at most the measured value.

| Operator | Keyed lane: landing after publish second, p10 / p50 / p90 (n) | Public lane: landing after the tipping price write, p10 / p50 / p90 (n) |
|---|---|---|
| Operator 1 | 0.15 / 0.52 / 1.06 s (195) | 0.0 / 0.28 / 2.40 s (22) |
| Operator 2 | 0.27 / 0.61 / 1.09 s (328) | 0.0 / 0.23 / 1.10 s (29) |
| Operator 3 | 0.17 / 0.54 / 1.11 s (412) | 0.0 / 1.45 / 6.11 s (97) |
| Operator 4 | 0.23 / 0.92 / 1.29 s (29) | 0.67 / 2.91 / 6.62 s (14) |
| Operator 5 | 0.27 / 0.73 / 1.48 s (178) | 0.0 / 1.41 / 5.88 s (24) |

On Suilend, where exact millisecond crossing times are available, the top three landed a median 0.26 to 0.38 s after the position crossed into liquidatable territory. Public-lane delays are bimodal: either the same or next checkpoint (0 to 0.3 s), or a slow tail of several seconds during stress follow-ups.

## Live streams and behavior under stress

We pulled every transaction sent by the top ten operators' main wallets in three one-hour windows: the largest stress hour (October 8, about $35k of liquidations), a busy hour on November 21 (489 events) and a calm hour on November 25.

- **The liquidation specialists sent zero transactions in the calm hour.** They push Pyth prices only inside their own liquidation attempts, never continuously. Their price stream is therefore off-chain (keyed Hermes or Pyth Pro), and nothing on chain reveals it in advance.
- **Under stress they spray attempts:** 430 to 860 attempts per hour per wallet with success rates of 2 to 16%. Failed attempts are cheap thanks to Sui's cap on aborted-transaction gas.
- Two general arbitrage bots send 1,000 to 1,500+ transactions per hour even in calm periods, at low gas multiples (1x to 44x reference gas price), and pick up liquidations opportunistically.

## Send path: gas bidding and atomic bundles

Because ordering is by gas price, winning bids are steep: median 650x to 27,700x the reference gas price (RGP) by operator, and up to 345,000x RGP at the 90th percentile. The highest bidder ran at a median of 13,100x RGP across all its wins. Scallop wins were the cheapest (median 8x to 1,500x RGP).

In 93 to 100% of top-operator net, the Pyth price push is inside the same PTB as the liquidation, together with the oracle update and a flash loan (Cetus `flash_swap`, NAVI or DeepBook flash loans, Scallop flash loans) to fund the repayment. Price update and liquidation are atomic, so no outside party can act between them.

## What is left for a public-lane liquidator

Who wrote the price that made public-lane positions liquidatable (366 timed events):

| Tipping price pushed by | Events | Market-wide net |
|---|---|---|
| Another winning operator | 318 | $15.7k |
| A non-liquidator | 30 | $0.3k |
| The winner's own operator, via a sibling wallet | 18 | $2.4k |

So even the public lane mostly rides prices that keyed competitors just pushed. Only 38.5% of timed public-lane dollars were won by a liquidator that landed more than about a second after the tipping write. That is about $8.2k over three months, or 5.3% of all market-wide net (September $3.4k, October $1.9k, November $2.6k), and roughly half of it comes from two slow outlier events. By protocol: NAVI 2.3%, Suilend 10.6% (2.6% without a single 18-second event on September 25), Scallop 35% (11% without one 13.8-second event). Competing for the rest requires sub-second reaction, and most of the market requires a keyed price stream.

## Method and caveats

- Window: September 1 to November 29, 2026; NAVI isolated markets, dust transactions and Suilend's second market undetermined events are excluded. Public-lane timing covers 86% of public-lane dollars.
- Keyed-lane timing has 1-second resolution: sub-second Pyth history is not available without a key, so true reaction times are only bounded.
- The 5.3% figure is an upper bound, not a forecast: slow wins may be slow because the event was hard (odd legs, thin liquidity), and the slow-win threshold (about one second) includes an assumed, unmeasured transaction inclusion time; the share moved by less than one percentage point across a range of inclusion assumptions.
- Operator clustering is evidence-based but not proof. Exchange-funded wallets stay separate, so 39 operators is an upper bound.
- Activity windows are a sample (three hours, 20 wallets, capped at 1,500 transactions per wallet); the calm-hour result rests on one hour.
