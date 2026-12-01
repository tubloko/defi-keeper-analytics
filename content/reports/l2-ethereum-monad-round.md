---
title: "Liquidations on Arbitrum, Base, Optimism, Ethereum and Monad"
description: "Market-wide liquidation residuals on L2 Aave, Morpho, Fluid, Compound, Tectonic and Monad lenders, and which lanes are gated by keyed feeds or auctions."
date: "2026-12-01"
tags: ["liquidations", "keepers", "arbitrum", "base", "optimism", "ethereum", "monad", "oev", "methodology"]
keyFindings:
  - "Aave V3's public liquidation residual on Arbitrum was $319 in September, $1,074 in October and about $10.6k in November 2026, all liquidators combined."
  - "On World Chain's Morpho markets, 93.7% of liquidation gross ($17,984 of $19,189, events of $5 or more) carried a keyed Chainlink Data Streams report inside the transaction."
  - "On Neverland (Monad), auction bids absorbed about 90% of liquidation rewards since November, leaving roughly $370 per month of next-block residual market-wide."
  - "Fluid on Arbitrum realised only about 0.3 times the paper value of its liquidations: about $18-25k over six months, all liquidators combined."
  - "Ethereum incumbents paid 74-90% of liquidation value to block builders, leaving a calm-month realised median of about $0.5k per month on the standard-token scope."
---
This round measured liquidation markets on three Aave V3 rollup deployments, Arbitrum's Fluid, Morpho and Compound markets, an Ethereum bundle of lenders, Robinhood Chain and World Chain Morpho, Tectonic on Cronos, and three Monad lenders. For each we asked how much the whole market earned, how much of it is left after winners' tips and auction bids, and whether that remainder is reachable without a paid key, an auction bond or a validator relationship. Every market in the round is either small in calm months or gated, and every original estimate needed a downward correction on independent re-check.

## Terms used

- **Gross vs residual.** Gross is the total liquidation bonus paid. Residual is what remains after the winners' gas, priority tips and auction bids. Residual is the better measure of what an additional competitor could fight over.
- **Paper vs realised.** Paper value prices collateral at a daily market mark; realised value decodes the winner's actual profit at the oracle price of the event block.
- **OEV / SVR auctions.** Oracle extractable value auctions (Chainlink SVR, Atlas, FastLane on Monad, Timeboost on Arbitrum) sell the right to act first on an oracle update. Liquidations routed through them leave little for the open, public lane.
- **Keyed feeds.** Some lanes are triggered by price reports that only paying subscribers receive early (Chainlink Data Streams, a paid "fast feed" for push updates). A bot without that key sees the trigger only after it lands on-chain.

All dollar figures are **market-wide** (all liquidators combined) unless stated otherwise.

## Summary table

| Market | Market-wide money (after correction) | Who wins / what gates it | Assessment |
|---|---|---|---|
| [Aave V3 Arbitrum](/protocols/k227/) | public residual Sep $319, Oct $1,074, Nov ~$10.6k | none of 122 events routed via Timeboost; 31% of value used Uniswap V4 routing hops | open, small in calm months |
| [Aave V3 Base](/protocols/k228/) | residual Sep $49, Oct $569, Nov $7.3k | incumbents tip 25-50% of the bonus; top winner's realised result about -10% vs paper | decided by tips, not speed |
| [Aave V3 Optimism](/protocols/k229/) | residual Sep -$11, Oct $388, Nov $21.6k | 94% land in the same flashblock as the trigger; 13% of value used V4 hops | open, stress-month only |
| [Tectonic (Cronos)](/protocols/k271/) | outside the dominant cluster, after exit costs: median $652, mean $1,556 per month; calm months about $0 | winners back-run the owner's price push; observed window 0.14-0.79 s (one sample) | open, thin evidence |
| [Morpho Robinhood Chain](/protocols/k123/) | excluding two special markets: Sep $64.2k, Oct $25.8k, Nov $4.96k | public sequencer feed; falling pool; 5 of the last 8 weeks had fewer than 5 liquidations of $50 or more | open, shrinking |
| [Neverland (Monad)](/protocols/k072/) | next-block residual about $370/month | bids are about 90% of reward since November; FastLane carried 46.6% overall and 97% of the last 6.5 days | auction-dominated |
| [Fluid T1 Arbitrum](/protocols/k128/) | realised about 0.3x paper; 6 months about $18-25k; calm public lane about $40/month | 74-87% liquidated in the same block as a Chainlink transmit (paid fast feed, about $510 per 30 days) | gated by keyed feed |
| Ethereum bundle: [Aave V4](/protocols/k112/), [SparkLend](/protocols/k101/), [Compound III](/protocols/k269/) | calm-month realised median about $0.5k (Jul $503, Aug $2,197, Sep $21, Oct $491) | incumbents pay 74-90% to builders | builder-bid race |
| [Compound III Arbitrum](/protocols/k129/) | public lane about $185 per month-equivalent, realised | 81-84% via the Atlas auction (0.1 ETH bond) | auction-dominated |
| [Morpho Monad](/protocols/k126/) | excluding one market: median $336, mean $539 per month | open | small |
| [Curvance (Monad)](/protocols/k023/) | ordinary lane $0.27 in 6.5 days | Atlas carries 85-100% (10,000 MON bond) | auction-dominated |
| [Morpho Arbitrum](/protocols/k127/) | public lane $154-659 over two months; calm October $104 or less | 86-97% same-block behind a Chainlink transmit | gated by keyed feed |
| [Morpho World Chain](/protocols/k125/) | keyless lane about $200/month gross | 93.7% of gross carries an in-transaction Data Streams report | gated by keyed feed |
| [Compound v2 Ethereum](/protocols/k268/) | calm $15-18 outside one wind-down | 2 transactions from 1 operator dominate | dust |
| [f(x) Protocol v2 long pools](/protocols/k267/) | legitimate lane $0-437 ($262 on a gas-spike day) | 87% of residual self-triggered | dust |

## Rollup Aave: big in stress, thin in calm

The three Aave V3 rollup deployments behave alike. Calm months leave tens to hundreds of dollars of public residual; a stress month like November 2026 leaves $7k-22k. The differences are in how the race is decided. On Arbitrum, Timeboost (the sequencer's express-lane auction) was used in none of 122 measured events, and most value sits in races timed to the oracle's update. On Base the winners compete on priority tips, giving up 25 to 50% of the bonus. On Optimism 94% of liquidations land in the same flashblock (Optimism's sub-block preconfirmation unit) as the trigger.

Arbitrum's November figure was corrected using oracle prices at the event block: a single crash-day event had been overstated by 64% when priced at a daily market mark.

## Keyed feeds and auctions take most of the rest

On several markets the money has moved out of the open lane:

- **Data Streams and fast feeds.** On World Chain, nearly all liquidation gross is triggered by a keyed in-transaction price report. On Fluid and Morpho on Arbitrum, most liquidations land in the same block as a Chainlink push, which favours subscribers to a paid fast feed. The shared Arbitrum fast feed (about $510 per 30 days) would have exposed only about $15-35 of same-block value in calm October, all liquidators combined.
- **OEV auctions.** Atlas carries 81-84% of Compound III Arbitrum liquidations and 85-100% of Curvance's on Monad. On Neverland the FastLane route went from under half overall to 97% in the most recent week, and bids now absorb about 90% of the reward.
- **Builder bids on Ethereum.** Incumbents pay 74-90% of liquidation value to builders, so the residual on standard tokens is small even before competition.

## Smaller venues

Tectonic on Cronos pays a 6.92% bonus. A dominant cluster wins at the block right after the owner's price push; outsiders win occasionally by back-running it, with the reaction window measured once at 0.14-0.79 s. Robinhood Chain's Morpho markets were large in September but fell to under $5k in November once two special markets are excluded. Morpho on Monad is open but small.

## Measurement lessons

Every initial estimate in this round needed correction on independent re-check, and the same errors recurred across chains. We now treat these as rules:

1. **Paper is not realised.** Daily-mark valuations overstated value: Fluid realised 0.26-0.36 of paper, Compound III 0.53-0.73. Price at the protocol oracle at the event block and decode the winners' realised profit first.
2. **Use the right denominator.** Pools initially included tokens, markets or stress days that the stated scope excluded. On the Ethereum bundle that alone cut the calm-month figure from $2.1k to $0.5k.
3. **Unknown stays unknown.** Defaulting 51 transactions with an unknown destination to "direct" made FastLane's share look like 10.7% instead of 46.6%.
4. **State the timing reference.** A 0.79 s window measured to block-header arrival is not the same as one measured to block seal.
5. **Check the base rate before setting a decision rule.** A rule requiring five events per week fails on a market where most weeks have fewer; count by opportunities, not by days.
6. **Build estimates ran optimistic, and reuse checks were skipped.** Comparable open-source liquidators and protocol resolvers should be compared before any estimate.
7. **Listener hygiene matters.** Deduplicate events by transaction and log index, and report skipped blocks and reconnect gaps with every result.
8. **Recommendations must follow the stated rule.** One draft recommendation contradicted its own decision rule.

## Method and caveats

- Market-wide figures come from decoded on-chain liquidation events, mostly Jul-Nov 2026, priced at oracle values where stated. Each report was independently re-verified and corrected figures are used throughout.
- Residuals subtract observed gas, tips and bids; failed attempts by losing bots are mostly not visible.
- Several latency figures rest on one or a few samples, and some timing questions remain open. A follow-up passive observation window runs to 2026-12-08.
- Monthly figures are heavily skewed by stress days: a single crash day can exceed several calm months combined.
