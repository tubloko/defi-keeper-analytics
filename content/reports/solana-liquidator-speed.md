---
title: "Solana Liquidators: Who Wins, How Fast, and How They Send"
description: "Who wins Solana lending liquidations on Kamino, Save, marginfi and Jupiter Lend, how fast they react to price signals, and which send paths they use."
date: "2026-11-30"
tags: ["liquidations", "solana", "competition", "latency", "kamino", "jito", "pyth"]
keyFindings:
  - "On Kamino's main market, 798 of 802 winner-posted Pyth Lazer updates landed in the same slot as the liquidation, usually in the very next transaction."
  - "Across Kamino main, Sep 1 to Nov 29 2026, the top three operators took 38% of all liquidators' combined net (52% of the aggregator-reported bonus)."
  - "On Save, the winner itself pushed the Pyth price used by the liquidation for 91% of market-wide net, with the price at most 1 s old at landing."
  - "On Jupiter Lend, 53% of market-wide liquidation reward was captured in the same block as the Chainlink price transmit that enabled it."
  - "Roughly ten operators take most of the market-wide net across all six Solana lending markets studied."
---
Solana lending liquidations are won by a small, overlapping group of professional searchers. We traced the winning transactions on six Solana lending markets between September 1 and November 29, 2026, to answer three questions: who the winners are, how quickly they act after a price signal, and how they get their transactions into blocks. All dollar amounts below are market-wide: what all liquidators together earned on that market in the period.

## Background: the signals that open a liquidation

A position becomes liquidatable when its collateral value, at the protocol's current oracle price, no longer covers its debt with the required margin. The liquidator repays part of the debt and receives collateral plus a **liquidation bonus** (a discount). Who gets there first depends on which price signal opens the opportunity:

- **Pyth Lazer** is Pyth's low-latency price stream. It requires an access key (a "keyed" feed). Kamino reads Lazer prices through its Scope oracle, and any party holding a signed Lazer payload can post it on-chain.
- **Pyth Core via Hermes** is Pyth's standard pull oracle: a signed price is fetched from the Hermes service and pushed on-chain. Save and marginfi use it.
- **Chainlink OCR2 transmits** are public on-chain price reports. Jupiter Lend reacts to them.

Liquidators send through several paths: **Jito bundles** (an ordered group of transactions sent to Jito block builders with a tip, landing atomically), **Sender** and **Astralane** (commercial low-latency transaction forwarding services), or plain **priority fees** paid per compute unit.

## Summary by market

| Market | Winners: wallets / operators | Top-1 / top-3 share | Signal to landing | Live stream? | Dominant send paths |
|---|---|---|---|---|---|
| [Kamino Lend (Solana)](/protocols/k055/), main | 45 wallets / 39 operators (all events) | 19% / 38% of net; 26% / 52% of aggregator bonus | Own Lazer post in the same slot in 798 of 802 cases | Yes, every key-gated winner | Sender, Jito, heavy priority fees |
| Kamino JLP market | 51 / 48 | 36% / 88% | Own Lazer post in the same block for 48% of sampled bonus | Yes, for that 48% | Sender, Jito, priority |
| Kamino xStocks market | 26 / 23 | 42% / 74% | Own Lazer post in the same block for 27.5% of sampled bonus | Yes, for that 27.5% | Jito, priority, Sender |
| [Save](/protocols/k142/) | 12 / 12 (events of $5+ gross) | 49% / 77% | Winner pushed the price itself for 91% of net | Yes: Hermes price at most 1 s old | Astralane, Jito, Sender |
| [marginfi receivership](/protocols/k149/) | 9 / about 8 (sample) | 52% / 84% | Own push in a separate tx, same slot, for 67% of sampled bonus | Yes | Priority fees only, no tips |
| [Jupiter Lend](/protocols/k053/) | 36 wallets / 37 clusters ($10+ events) | 20% / 58% | Same block as the Chainlink transmit for 53% of reward | Not applicable (public trigger) | Priority fees first, then Jito and Sender |

## Kamino: a race decided inside the slot

On Kamino's main market we decoded the timestamp and channel inside 802 Lazer payloads that winners posted themselves. In 798 of them the post landed in the same slot as the liquidation, and in 662 it sat at the very next transaction index. Within each block, the winner's payload was the freshest Lazer payload present: its lag behind the newest payload in the block was 0 s at the 10th and 50th percentile and 0.25 s at the 90th. Per-operator medians ranged from 0.00 to 0.05 s for the leaders and 0.30 s for the slowest timed operator.

The Lazer channels used were real-time, 50 ms and 200 ms. In other words, every key-gated winner on Kamino holds a live, subscription-based price stream.

Send paths differ by operator. The top operator sent 98% of its winning transactions through Sender. Another split 68% Sender and 32% Jito. One relied on very heavy priority fees (median about 159k micro-lamports per compute unit) plus Jito for 27%. In a sample of 42 price-post plus liquidation pairs, 20 were inside a single Jito bundle.

How the market-wide net on Kamino main (about $16.2k for the covered detail events, Sep to Nov) splits by the type of race:

| Race type | Share of market-wide net |
|---|---|
| Winner posted its own Lazer price in the same bundle or slot | 63.9% |
| Back-run of another operator's public post, 0 slots later | 7.0% |
| Back-run, 1 slot later | 10.0% |
| Back-run, 2 slots later | 0.4% |
| Position already liquidatable before the window ("standing") | 5.1% clean, plus 11.4% from truncated lookups (mostly really 1-slot) |
| Undetermined | 1.2% |

The own-post share fell over the period: 80% in September, 68% in October, 61% in November. The rest is the "keyless" part, where the opportunity opened on a price already published on-chain. Even there, most of it was taken within one slot of another operator's post.

## Save and marginfi: winners keep prices fresh themselves

On Save, the winner itself pushed the Pyth Core price in 91% of market-wide net: 33% inside the liquidation transaction and 58% in its own earlier transaction in the same slot. The in-transaction price age at landing was 0 s at the median and 1 s at the 90th percentile (n = 132, whole-second resolution). Tips were substantial: per-operator medians ranged from about 0.06 to 0.34 SOL per winning transaction. Only about 3% of Save net followed a price written by someone else with a gap of one to two slots.

marginfi's receivership liquidations look different. Winners paid no tips at all, only plain priority fees (median 10k micro-lamports per compute unit). In 67% of the sampled bonus the winner pushed its own Pyth Core price in a separate transaction in the same slot, and all 52 such pushes had a zero-slot gap. Several winners also push prices between liquidations to keep feeds fresh.

## Jupiter Lend: same-block reaction to a public signal

Jupiter Lend liquidations follow a public Chainlink OCR2 transmit. 53% of market-wide reward was taken in the same block as the transmit, a median of 70 transactions (12.7% of the block) after it. A further 28% landed in the next slot and 12% two or more slots later; 6.5% could not be matched. The fastest operators took 62 to 93% of their wins in the same block; slower ones mostly in the next slot. Priority fees alone dominate here.

## One operator set wins everywhere

Clustering wallets by fee payer and shared wrapper programs shows the same operators at the top of every market:

| Operator | Kamino main | JLP / xStocks | Save | marginfi | Jupiter Lend |
|---|---|---|---|---|---|
| Searcher A | #1 | #1 JLP, #3 xStocks | #5 | November leader | active |
| Searcher B | #2 in November | #4 xStocks | #2 | none | #2 (about $15.4k) |
| Searcher E | top 7 | #3 JLP, #2 xStocks | #1 (about $8.2k) | #2 | active |
| Searcher J | active | #1 xStocks | none | none | #1 (about $15.9k) |
| Searcher I | active | #2 JLP | none | none | #3 (about $13.5k) |

Dollar figures are each operator's market-wide net on that market, Sep to Nov. Sampling each top payer's last 1,000 transactions shows two profiles: multi-strategy searchers (mostly arbitrage, with liquidations as one strategy) that send 1,000 transactions in hours, and dedicated liquidators that post Lazer or Pyth Core prices with no liquidation attached to keep feeds fresh.

## What it means

Most Solana lending liquidation value goes to operators who hold keyed price streams and land the price update and the liquidation together in one bundle or slot. Without such a stream, the remaining value is mostly a same-slot or next-slot back-run of a competitor's public price post, where sub-second reaction and competitive tips decide the outcome. Only a small part of market-wide net (about 3% on Save, about 6% on Kamino main and about 12% on Jupiter Lend, by our slot-based estimate) was won two or more slots after a public signal.

## Method and caveats

- Window: September 1 to November 29, 2026. Kamino covers detail events (bonus of $10 or more plus a random $1 to $10 sample, 92 to 93% of bonus). Save covers events of $5+ gross, marginfi an 87-event decoded sample, Jupiter Lend events of $10+ (94% of value). JLP and xStocks rows use aggregator data (secondary source) plus the top 30 events per market.
- Measured: payload timestamps and channels, slot gaps, transaction indices, bundle membership, tips and price ages. Estimated: anything in milliseconds within a slot.
- Absolute payload-to-landing time in milliseconds could not be measured: Solana block times have whole-second resolution. Only the relative measure (versus the freshest payload in the same block) is exact.
- Operator clustering is heuristic (payer, wrapper program); funding-source clustering was not run. Bundle checks used six samples per operator.
- For JLP and xStocks, whether no-own-post wins followed another payer's update, and by how many slots, was not measured.
