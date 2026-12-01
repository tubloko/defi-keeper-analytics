---
title: "Keyed vs Keyless Liquidations on Solana Lending Markets"
description: "How much Solana liquidation value on Kamino, marginfi and Save needs a keyed oracle price push, and how much was open to anyone on public prices."
date: "2026-11-30"
tags: ["liquidations", "solana", "oracles", "pyth", "kamino", "marginfi", "save"]
keyFindings:
  - "On Kamino's main market, 61% to 79% of covered market-wide winner net per month (Sep to Nov 2026) needed the winner's own keyed Pyth Lazer price post."
  - "The keyless share of covered Kamino net grew from 10% in September to 31% in October and 39% in November."
  - "Of keyless Kamino value, only $7, $252 and $2,425 (Sep / Oct / Nov, all liquidators combined) was liquidatable for three or more slots before the winner landed."
  - "On marginfi receivership, no event in the 87-event decoded sample required a fresh price push: the pre-push price was never stale."
  - "On Save in November, exact keyed liquidations totalled $1.7k of winner net and exact keyless ones $1.3k, with $11.2k undetermined."
---
A liquidation is only open to "anyone" if the position is already unhealthy on the price that sits on chain. If the winner first had to push a newer price obtained from a key-gated feed, the opportunity was never available to a bot running on free public infrastructure. We classified individual liquidations on three Solana lending markets, September 1 to November 29, 2026, by testing each position's health just before the winner's own price push. All dollar figures are market-wide: winner net summed across all liquidators.

## Keyed vs keyless, defined

- **Keyed (key-gated):** the position was not liquidatable on the price state before the winner's own push. Liquidating it required a fresh signed price from a key-gated feed such as Pyth Lazer (Pyth's low-latency, subscription stream) or a recently fetched Hermes price, plus the infrastructure to post it quickly.
- **Keyless (public):** the position was already liquidatable on the on-chain price before the winner acted. In principle any watcher on public RPC endpoints could have taken it.
- **Undetermined:** the inputs needed for an exact test could not be recovered; the reason is stated.

"Keyless" does not mean "slow". As shown below, much of the keyless value opened only a slot or two before the winner landed.

## Results

| Market | Month | Covered | Keyed: count / net | Keyless: count / net | Undetermined: count / net |
|---|---|---|---|---|---|
| [Kamino Lend (Solana)](/protocols/k055/) main | Sep | 62 of 243 events, 92% of bonus | 42 / $1,253 | 11 / $162 | 9 / $161 |
| Kamino main | Oct | 106 of 404, 93% | 66 / $1,939 | 36 / $897 | 4 / $32 |
| Kamino main | Nov 1 to 28 | 782 of 3,131, 93% | 567 / $7,107 | 213 / $4,571 | 2 / $10 |
| [marginfi receivership](/protocols/k149/) | Sep | 42 decoded events of $5+ (sample) | 0 / $0 | 29 / $545 | 13 / $418 |
| marginfi | Oct | 17 | 0 / $0 | 8 / $478 | 9 / $1,758 |
| marginfi | Nov | 28 | 0 / $0 | 7 / $87 | 21 / $334 |
| [Save](/protocols/k142/) main | Sep | 5 events of $20+ gross (94% of gross) | 0 / $0 | 4 / $254 | 1 / $307 |
| Save main | Oct | 11 (97%) | 0 / $0 | 0 / $0 | 11 / $1,209 |
| Save main | Nov 1 to 27 | 114 (98%) | 6 / $1,738 | 22 / $1,305 | 86 / $11,195 |

On Kamino, November 14 (a market crash) alone accounts for $2,177 keyed and $1,574 keyless.

## Kamino: mostly keyed, keyless share growing

Across 950 detailed Kamino main-market events, 673 were keyed, 260 keyless and 15 undetermined. In keyed events, the winner's own Lazer post moved the relevant price by a median of 3.1 bps against the position, which after the push had a median margin of only 0.4 bps. These are positions sitting right at the threshold, tipped over by a fresh price only the poster had.

The keyed share of covered winner net was 79% in September, 68% in October and 61% in November; the keyless share rose from 10% to 31% to 39%.

When did keyless events become liquidatable, relative to the winner's landing?

| Onset before the winner | Events | Market-wide net (Sep to Nov) |
|---|---|---|
| Same slot (0 slots) | 90 | $1,134 |
| 1 slot earlier | 84 | $1,609 |
| 2 slots earlier | 9 | $71 |
| 3 or more slots earlier ("standing") | 73 | $2,683 |
| Unresolved | 4 | $132 |

By month, standing value was $7 (Sep), $252 (Oct) and $2,425 (Nov). Most other keyless events were opened by another liquidator's Lazer post that landed zero or one slot before the winner. Kamino's own price crank opened only 15 of them. So the keyless lane on Kamino is mostly a back-run of competitors' keyed price posts, decided within a slot (about 400 ms).

## marginfi: no keyed events found

On marginfi's receivership liquidations we decoded every Pyth price update the winner pushed and found the previous on-chain writer of each price account. The pre-push price was never stale: across 134 pushed feed states the median age was 3 s and the maximum 317 s, while banks allow 70 to 1,200 s. Winners' own pushes moved relevant prices by a median of 0.2 bps (90th percentile 8.5 bps). Result: zero keyed events, 33 keyless (no push, irrelevant push or no-op push), and 42 undetermined because the account balances at that exact slot are not served by any public RPC. In 20 of those undetermined events every relevant pushed price moved less than 1 bp, which leans keyless, but for very large accounts even 1 bp can decide.

## Save: small exact core, large undetermined share

Save winners push Pyth prices mostly inside the liquidation transaction, through only five distinct price accounts. Three are kept fresh by a Pyth sponsor (19 to 27 s old when checked); two are not (8 h and 32 h old), so pushes on them very likely indicate keyed events. An exact test needs both the pre-push price and the obligation's state at the event slot, which was available for only 30 of 130 events.

A second pass on the 44 largest events ($29.6k of $35.7k gross) found 5 exact keyed events (the push moved the price 3 to 58 bps against margins of only 0.05 to 4 bps), 1 keyed event where the prior price was demonstrably stale, 6 keyless and 32 undetermined. For November the exact keyless lower bound is $1.3k of market-wide net, the exact keyed figure $1.7k, and the upper bound on keyless value (keyless plus undetermined) about $12.5k.

## What it means

On Kamino, most liquidation value requires holding a keyed Lazer stream and posting it in the same bundle as the liquidation. The growing keyless share is real but mostly contested at the single-slot level. On marginfi receivership, price freshness is not the barrier: the race is about execution. On Save the answer is still open because historical obligation state is hard to recover from public data.

## Method and caveats

- **Kamino:** the winner's own transaction logs the deposit and borrow values and the unhealthy-borrow threshold right before liquidation. We reversed the effect of the winner's own Lazer posts to get the pre-push value of each leg. Lazer posts in the two slots before the winner were found by intersecting signatures on the Lazer storage and Scope feed accounts. Reserve configurations are today's; multi-deposit thresholds were accepted only if they reproduced the logged value within 0.2%. A Chainlink cross-check on 80 events flipped 0 of 79 classifications. The onset window is 3 slots, so "standing" means 3 or more.
- **Kamino dollars** are realized winner net where available (81% of the dollars), otherwise aggregator bonus times that month's measured net-to-bonus ratio (0.380 / 0.343 / 0.217).
- **marginfi dollars** are program bonus times a size-bucket net ratio, over the decoded sample, not month totals.
- **Save dollars** are winner wallet net per transaction; coverage is events of $20+ gross, and the second pass stopped at the 44 largest events.
- Data sources: Solana RPC (public endpoints plus a standard archive RPC for historical transactions) and a third-party liquidation aggregator (secondary source).
