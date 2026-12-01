---
title: "How We Measure DeFi Liquidation and Keeper Markets"
description: "Our staged method for sizing liquidation and keeper markets: gross payouts, residual after costs, entrant share, stress-day concentration and status labels."
date: "2026-11-24"
tags: ["methodology", "liquidations", "keepers"]
keyFindings:
  - "Market-wide gross payouts, the residual left after incremental costs, and a realistic share for a new entrant are three different numbers, and we never report one as another."
  - "A few volatile days usually carry most of a year's liquidation money, so we report median and calm months alongside the mean and show stress-day concentration explicitly."
  - "An early check of roughly $100 per month equivalent, applied to gross payouts, residual and the accessible pool, is only a kill-switch for tiny markets and never a forecast of anyone's income."
  - "Every status on our board applies to one protocol, one chain and one paid action, never to a whole protocol family or brand."
  - "Simulated and replayed results are labelled as paper results and kept separate from realised, on-chain outcomes."
---

Keeper and liquidation markets are easy to overestimate. Headline numbers such as liquidated collateral or TVL say little about the money reaching executors, and less about what a new participant could earn. This page describes how we screen and measure these markets, what each number on our reports means, and how we assign the statuses shown on the public board.

## The unit of analysis

We study one **protocol + chain + exact paid action** at a time, for example liquidations on a specific lending deployment on a specific chain, or a specific harvest or rebalance call. A protocol brand often runs several mechanisms on several chains, sometimes sharing infrastructure. We do not treat them as one market, and we do not assume that evidence about one deployment carries over to another. A conclusion about one row never transfers to a sibling deployment, a different chain or another action of the same protocol.

## Staged screening

We work through five stages in order. Each stage can end in "continue", "conditional, with a named next check", or a demonstrated reason to stop. A known structural blocker can close a row as soon as it is found.

1. **Is there a paid public action, and who may call it?** We identify the exact contract and function, confirm it was active in the observation window, confirm that an external caller is actually rewarded, and check who is allowed to call it. Unknown access is recorded as unknown, not as rejection.
2. **Does money exist?** We count distinct executed opportunities (deduplicating logs, retries and replaced transactions), report six complete calendar months plus the current month-to-date separately, and measure the size distribution of executor rewards. Missing months are disclosed as gaps, not counted as zeros.
3. **What is left after costs?** We subtract the incremental costs of performing the action from the gross payouts in the same window and scope.
4. **Can an outsider compete?** We look at who wins, how fast, what they pay for inclusion, and whether any private signal or special access is required. We also check whether a new participant could see the triggering signal early enough to act.
5. **Proof.** Only for rows that survive the earlier stages: representative replays of large, ordinary and small historical cases through a concrete execution path, including failures and negative controls, followed by a bounded live test where appropriate.

Cheap questions about access and money come first, so expensive work is spent only where a market plausibly exists.

## Gross, residual and entrant share

We keep three quantities strictly apart:

- **Gross payout pool**: the sum of executor rewards paid to all participants in the exact scope and period. It excludes debt principal, collateral moved, TVL and fees paid to other roles such as strategists or the protocol itself.
- **Residual after incremental costs**: gross minus the costs of doing the work. These include gas, priority tips and builder or auction bids, swap and exit slippage when seized collateral must be sold, and financing costs. We also correct for the gap between **oracle-mark pricing** (what the protocol says the collateral is worth at liquidation) and **exit pricing** (what it actually sells for). Observed incumbent bids are recorded separately from any assumed minimum competitive bid, and unknown or negative cases are retained rather than dropped.
- **Realistic entrant share**: the portion of the residual a new participant could plausibly capture. We do not invent capture probabilities. Instead we state the arithmetic: if the monthly residual is R, a participant's recurring incremental cost is C and a target net result is T, then the required fraction of the pool is (T + C) / R. A high required fraction calls for evidence about competition and available events, not an assumed percentage.

The sum across all participants is never presented as one participant's revenue.

## Paper versus realised

A **paper** result comes from simulation or historical replay: we reconstruct the state at a past block and compute what a given execution path would have returned. A **realised** result is what actually landed on-chain, after inclusion, competition and real prices. Paper results show that a path is mechanically sound. They do not show that a transaction would have been included or would have won. We label the two separately on every report.

## Calm months, mean months and stress days

Liquidation income is highly concentrated in time. A handful of sharp market moves can produce most of a year's payouts, while ordinary weeks pay little. A mean month therefore overstates what a typical month looks like. For each market we report:

- per-month event counts, active days and longest quiet gaps;
- the median (calm) month next to the mean month;
- the share of the period's payouts that fell on the top few stress days.

A single burst on one volatile day is not recurring work. Where possible we also measure the current stock of at-risk positions and how far prices would need to move to create new opportunities, because a one-off backlog behaves differently from steadily replenished risky borrowing.

## The early threshold check

As soon as reward and basic cost data are available, we apply three quick checks against an explicit bar of roughly **$100 per month equivalent** in the same scope and period (about $300 for a full quarter, $600 for a half-year):

1. Is the gross payout pool across all executors at least at this level?
2. Is the residual after accounted costs still at this level?
3. Is the part of that residual reachable through mechanisms an outside participant can legitimately use still at this level?

Failing any of the three is a reason to stop researching that row. Passing all three only means further research is justified. The bar is a kill-switch for markets too small to matter, not a promise of income: the accessible pool belongs to every eligible participant, and any one participant's share is a separate question. We do not apply any larger universal pool cutoff.

## Who wins

For each market we identify the addresses that executed the paid actions, how many distinct winners there were, and how concentrated the payouts are among them. A market where one or two operators take nearly everything signals specialised infrastructure, private order flow or exclusive arrangements. We report this concentration without assuming that professional competition alone makes entry impossible.

## Keyed versus keyless infrastructure

We note whether participating requires **keyed** infrastructure (paid data feeds, private relays, authenticated APIs, registration or bonded roles) or can be done with **keyless** public access (public mempool or chain state plus a standard transaction). Keyed requirements are not disqualifying, but they add recurring cost and dependencies, and they often explain winner concentration.

## Closed doors

Some markets look active but are not open to outside executors. Common cases:

- **Allow-listed or permissioned liquidators**: only approved addresses may call the function.
- **Protocol-run liquidations**: the protocol or its appointed operator performs liquidations itself.
- **OEV and SVR auctions**: the value from oracle updates is auctioned to searchers, often through a specific auction venue, so the open race for liquidations largely disappears.

We exclude evidenced inaccessible regimes from the accessible pool, but only for the exact mechanism where the restriction is shown. We do not write off an entire protocol or all same-block execution routes by assumption.

## Statuses on the public board

Each row on the board carries exactly one status, scoped to one protocol + chain + action:

- **Monitored**: measured in depth; market-wide activity is tracked on an ongoing basis. Only market-wide gross figures are shown for these rows.
- **Under review**: active research is in progress at one of the stages above.
- **Watch list**: no active work; we periodically check whether conditions change.
- **On hold**: research stopped on current evidence, with a stated condition that would justify reopening it.
- **Not pursued**: screened and judged not worth further work, for a demonstrated reason.
- **Inactive**: the mechanism is deprecated, paused or shows no recent activity.
- **Closed to outside liquidators**: access is restricted by allow-lists, protocol-run execution or auctions.

A status never applies to a whole family. A row on hold on one chain says nothing about the same protocol's other deployments, which carry their own evidence and status.

## Evidence standards

Every number is tied to its source, scope and window, and marked as confirmed, conditional on a model, or unknown. "Could not verify" is a valid result.

## Glossary

- **Keeper**: an external caller paid to perform a maintenance action such as a liquidation, harvest or rebalance.
- **Executor**: the address or system that submits the paid transaction.
- **Gross payout pool**: total executor rewards across all participants in one scope and period.
- **Residual**: gross payouts minus incremental execution costs.
- **Incremental cost**: a cost incurred because of the action, such as gas, tips, bids, slippage or financing.
- **Oracle-mark price**: the collateral value the protocol uses at liquidation time.
- **Exit price**: the price actually achieved when seized collateral is sold.
- **Paper result**: an outcome computed by simulation or historical replay.
- **Realised result**: an outcome that actually settled on-chain.
- **Stress day**: a day of sharp market moves that produces an outsized share of liquidations.
- **Winner concentration**: how much of the payout pool goes to the top few executors.
- **OEV**: oracle extractable value, the value created by oracle price updates.
- **SVR**: an auction design that captures oracle-update value for the protocol instead of open liquidators.
- **Keyless access**: participation using only public chain data and standard transactions.
