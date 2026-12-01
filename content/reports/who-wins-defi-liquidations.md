---
title: "Who Wins DeFi Liquidations on Solana and Sui?"
description: "Trading firms or liquidation specialists? We sampled the top liquidators on Kamino, marginfi, Jupiter Lend and the Sui lending stack to find out."
date: "2026-12-01"
tags: ["liquidations", "keepers", "solana", "sui", "market-structure", "oracles"]
keyFindings:
  - "On Jupiter Lend about 73% of the $77.8k in liquidation rewards (events of $10 or more, all liquidators combined) went to high-frequency arbitrage firms for which liquidations are roughly 1% of their transactions."
  - "On Kamino's main market the $71.7k market-wide aggregator bonus over 90 days split about 46% to liquidation specialists, 37% to arbitrage firms and 12% to mixed operators."
  - "On marginfi about 94% of the decoded liquidation value went to liquidation specialists, and arbitrage firms took none of it."
  - "Across NAVI, Suilend and Scallop on Sui, about 95% of the $154.4k market-wide net liquidation profit (Sep-Nov 2026) went to six specialist operators."
  - "Arbitrage firms send 14,000 to 223,000 transactions per day, while specialists send 50 to 400, yet a single Kamino specialist takes about 26% of that market."
---
A common assumption about on-chain liquidations is that they are won by large trading firms: shops that already pay for low-latency infrastructure and premium price feeds for their main business, and pick up liquidations as a side line. We tested that assumption against the actual winners on four Solana and Sui lending markets. The answer depends on the protocol: Jupiter Lend fits the trading-firm picture, Kamino is split, and marginfi and the Sui lending stack are dominated by dedicated liquidation specialists.

## Background and terms

A **liquidation** happens when a borrower's collateral falls below the protocol's required ratio. Anyone (or, on some protocols, only approved parties) can repay part of the debt and receive collateral at a discount: the **liquidation bonus**. The bots that do this are called **keepers** or liquidators. Many of them are run by **searchers**, operators who compete for on-chain value of all kinds (arbitrage, liquidations, back-running).

On Solana, fast liquidators often bundle their own fresh price update into the same transaction as the liquidation. One way to do that is **Pyth Lazer**, a low-latency feed whose payloads the liquidator posts itself. Commercial use of such a feed requires a paid license; a commonly cited price for the Pro tier is $2,500 per month, which we did not re-verify for this report. That cost is what makes the question interesting: who can afford it, and does it pay for itself from liquidations alone?

All dollar figures below are **market-wide**: what all winning liquidators together took on each protocol in the study windows.

## The short answer by protocol

| Protocol | Liquidation value measured (all liquidators) | Trading firms | Liquidation specialists | Mixed | Not sampled |
|---|---|---|---|---|---|
| [Kamino Lend (Solana)](/protocols/k055/), main market | $71.7k aggregator bonus, 90 days | ~37% | ~46% | ~12% | ~6% |
| [marginfi (Solana)](/protocols/k149/) | $3.96k, decoded sample of events of $5 or more | 0% | ~94% | - | ~5% |
| [Jupiter Lend (Solana)](/protocols/k053/) | $77.8k reward, events of $10 or more | ~73% | ~11% | - | ~15% |
| Sui stack: [NAVI](/protocols/k069/), [Suilend](/protocols/k102/), [Scallop](/protocols/k093/) | $154.4k net, Sep-Nov 2026 | ~1% | ~95% | ~1% | ~3% |

The Kamino figure is the bonus reported by the aggregator for the whole 90-day window (about $23.9k per month). It is not comparable with the monthly gross on the [Kamino board row](/protocols/k055/), which uses a different basis (median month, valued from on-chain events).

On Sui the specialist share is about 98% on NAVI and about 91% on Suilend.

## How the winners operate

For each top winner we sampled its recent transaction history and classified every sampled transaction by the programs it invoked and its log instruction names (on Sui, by Move calls and emitted events). An operator is labelled a **trading firm** when 60% or more of its sampled transactions are arbitrage, DEX, order-book or perps activity; a **liquidation specialist** when 60% or more are liquidations, liquidation attempts or its own oracle pushes; and **mixed** otherwise.

The two groups look nothing alike:

| Group | Transactions per day | Fee and tip spend | Own oracle pushes | Typical footprint |
|---|---|---|---|---|
| Solana arbitrage firms | 14,000 to 223,000 | up to ~19 SOL/day | none outside liquidation transactions | one wrapper program used for both arbitrage and liquidations; liquidations ~1% of activity |
| Solana liquidation specialists | 50 to 400 | 0.1 to 9 SOL/day | Lazer in 4-19% and Pyth Core in 3-17% of transactions | active on 2 to 4 Solana lenders at once |
| Sui liquidation specialists | 2 per wallet (farms) to ~325 | up to ~140 SUI/day of gas | a Pyth price update in every liquidation; one also uses Pyth Lazer on Sui | NAVI + Suilend (+ Scallop) only |

A few illustrative operators (letter labels are used instead of full addresses):

- **Operator A**, the largest Kamino winner, sends about 315 transactions per day: 79% liquidations or attempts, 14% oracle-only pushes, 3% trading. It liquidates on four lenders (marginfi, Kamino, Jupiter Lend and Save). It took roughly $18.5k of Kamino aggregator bonus over the 90-day window, around 26% of that market.
- **Operator B** fits the trading-firm profile exactly: about 198,000 transactions per day, 99% arbitrage, and 92% of its sampled transactions were failed arbitrage attempts. It still ranks among the top Kamino and Jupiter Lend liquidators.
- The top Jupiter Lend winner runs a shared wrapper program for arbitrage and liquidations, sends about 31,500 transactions per day (96% trading) and spends about 19 SOL per day on fees and tips.
- On Sui, one high-frequency arbitrage wallet group sent roughly 525,000 transactions per day (1,500 in four minutes) of flash arbitrage on DeepBook, Cetus and Bluefin, and earned only about 1% of the lending liquidation pool. One Sui operator could not be classified because its modules are obfuscated and shared between its liquidation and swap transactions.

The Sui specialists also show "treasury" transactions (aggregator swaps and a cross-chain USDC transfer) that look like converting and bridging profit rather than trading.

## Funding and cross-protocol links

Tracing first funding was possible for only 4 of 23 Solana signers; the rest have more than 12,000 signatures and the walk-back did not reach their first transaction. Two Solana specialists were funded from retail exchange hot wallets (MEXC and Gate.io), which is weak evidence against a prime-brokered trading desk behind them. One pair of marginfi-only wallets is linked because one funded the other.

Several outflow addresses are shared by many liquidators. They look like fee or tip service accounts, so we did not treat them as operator links. The Solana and Sui winner sets do not overlap: address formats differ and no shared funder was found.

## Why Jupiter Lend is different

On Jupiter Lend the liquidation trigger is a public Chainlink price transmission on Solana. Every bot sees the same update at the same time, and the race is decided within the same block by raw arbitrage latency, which high-frequency arbitrage firms already have. A private low-latency price feed adds nothing there, which is consistent with arbitrage firms taking about 73% of the rewards.

On Kamino and marginfi the oracle is pull-based: the liquidator brings its own fresh price. Here, specialists that post their own Lazer updates are well represented. A prior study of Kamino found that 64% of its market-wide net liquidation value came from transactions that bundled the liquidator's own Lazer update.

## What this means for the economics of a premium price feed

1. **Both kinds of operator hold the key.** On Kamino, own-Lazer posters include specialists and arbitrage firms. The idea that "only trading firms can afford it" is false on-chain: a specialist with no visible trading carries it from liquidation income across several lenders.
2. **But only the leaders clearly cover it.** Below the top three or four specialists, market-wide liquidation income per operator on Kamino falls below about $1.5k per month, under the cited license price.
3. **Jupiter Lend is not a premium-feed market.** The trigger is public, and the winners compete on arbitrage latency.
4. **Sui is a specialist market.** Winners there use keyed Pyth price updates (and in one case Pyth Lazer on Sui). Three specialists take about 76% of the Sui stack.

## Method and caveats

- **Sampling.** For each top Solana signer we pulled the latest 2,000 signatures and fetched 120 transactions spread evenly across them. On Sui we took up to 500 sent transactions per wallet and classified all of them. Depending on the operator, 2,000 signatures cover anywhere from 0.2 hours to 351 days.
- **Different windows.** Liquidation dollar figures come from earlier Sep-Nov 2026 studies and were not re-derived; the activity samples are recent. An operator could have changed strategy between the two.
- **Classification limits.** A failed transaction that touches a lender program counts as a liquidation attempt, which may include some failed flash-loan arbitrage. Cost estimates are sample mean cost times transactions per day; failed bundles that never landed are invisible.
- **Wallet-level only.** A firm could run trading from other wallets that are not linked on-chain, so "specialist" means specialist at the wallet level.
- **Not measured.** Trading profit was not measured, so we cannot say whether trading earns more than liquidations for the mixed and trading-firm operators. The Lazer channel and pricing tier are not visible on-chain.
