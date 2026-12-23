# Steady Week Equities — strategy for predicted-stocks-week-01

## The race in one paragraph

This entry races a fresh predicted.gg paper agent, **Steady Week
Equities**, through one week of live US equities: the five regular
NYSE sessions of Wednesday 23, Thursday 24, Monday 28, Tuesday 29 and
Wednesday 30 December 2026 (25 December is the Christmas holiday, and
the 26–27th are the weekend). The agent starts with $100,000 of paper
cash, may only trade stocks and equity ETFs, and is scored on the
window's return under MPPM with gamma = 10. The whole strategy follows
from that scoring rule: with a variance penalty that heavy and only
five sessions to earn in, the winning posture is not maximum exposure
but *measured* exposure — roughly half the account deployed in a
diversified basket of low-volatility equity ETFs, the rest in cash,
entered once with tagged orders and then left alone.

## Why MPPM gamma = 10 changes everything

MPPM (Manipulation-Proof Performance Measure) scores a return stream
approximately as

```
score ≈ mean return − (gamma / 2) × variance of returns
```

with returns measured over the scoring window. At gamma = 10 the
penalty coefficient is 5, which is severe. Put concrete numbers on a
five-session week. Suppose the deployed book has a daily volatility of
0.8% (a calm, diversified ETF basket) and we deploy a fraction `w` of
the account. The account-level daily volatility is `0.8% × w`, so the
five-day variance is roughly `5 × (0.008w)²`, and the penalty term is
`5 × 5 × (0.008w)² = 0.0016 w²`, i.e. about 0.16% at full deployment
(w = 1) and only 0.04% at w = 0.5. Meanwhile the expected gain scales
linearly in w: if equities drift up a typical 0.1% per session, five
sessions earn about 0.5% × w — 0.5% at full deployment, 0.25% at
half. So going from half to full deployment buys roughly +0.25% of
expected return but pays +0.12% of extra variance penalty, and that is
in the *calm* case. In a stressed week — say 2% daily volatility on
the basket, entirely plausible around year-end positioning — the
penalty at w = 1 becomes `25 × (0.02)² = 1.0%`, swamping any plausible
five-day drift, while at w = 0.5 it is 0.25%. The asymmetry is the
point: expected return is linear in exposure, the penalty is
quadratic, so the optimal exposure under gamma = 10 sits well below
100%, and the cost of over-deploying in a bad week is much larger than
the cost of under-deploying in a good one.

There is a second, quieter reason to hold cash. MPPM is computed on
the account's return series, and cash is a zero-variance asset that
dilutes every down day exactly as much as every up day. With five
observations, a single −2% session on a fully deployed book does more
damage to the score than two +1% sessions repair, because the penalty
sees the squared deviation. Halving exposure halves that single-day
shock to −1% at account level and quarters its variance contribution.
Over a window this short, avoiding one bad squared term matters more
than harvesting drift.

## Deployment target: about 45–50%

Balancing those terms, this entry targets **about 47.5% deployed**
($47,500 of $100,000 at target notionals, realised slightly lower
after rounding down to whole shares) and about 52.5% cash. That level
keeps the expected five-day drift meaningful — if the basket rises 1%
over the week, the account gains about 0.47% — while keeping the
variance penalty in the few-basis-points range in calm conditions and
survivable in stressed ones. Deploying materially less (say 20%)
would make the score mostly a rounding error and lose to any entrant
who simply held a sensible basket; deploying materially more (80%+)
bets the score on the week being calm, which gamma = 10 explicitly
punishes. The 45–50% band is where the linear reward and the
quadratic penalty cross for plausible year-end volatility.

## The twelve legs

The book is twelve fills — comfortably above the ten-fill minimum,
with two spare legs if one order fails to fill — all long, all equity
ETFs, no options, no crypto, no leverage, no shorting. Every order is
tagged `mf1.<commit8>.<n>` (the first eight characters of the entered
commit, then the leg number) so each fill is attributable to this
entry in the venue's signed receipts.

| # | Symbol | Target | Why it is in the book |
|---|--------|-------:|-----------------------|
| 1 | SPY | $7,000 | The broad-market core. If the week has a direction, SPY is the cleanest way to own it, and it is the most liquid instrument on the board, so fills are reliable. Largest single leg, still only 7% of the account. |
| 2 | QQQ | $4,500 | Large-cap growth tilt. QQQ carries the week's upside convexity if risk appetite shows up, but its volatility is the highest in the book, so it is kept deliberately smaller than SPY. |
| 3 | DIA | $4,000 | Blue-chip value ballast. Thirty mature industrials and financials that tend to wobble less than the growth complex; a stabiliser, not a return engine. |
| 4 | IWM | $2,500 | Small-cap breadth. Adds exposure the large-cap legs miss and diversifies the factor mix, but small caps gap hardest in thin holiday liquidity, so this is the smallest index slice. |
| 5 | XLV | $4,000 | Health-care defensives. Demand for medicine does not care about the calendar; historically one of the lowest-beta sectors, ideal variance ballast. |
| 6 | XLP | $4,000 | Consumer-staples defensives. Food, soap and toothpaste: the classic low-volatility sector, held for its dampening effect on the basket's daily swings. |
| 7 | XLU | $3,500 | Utilities. Bond-proxy defensives with regulated earnings; they soften equity drawdowns, though they can drift with rates, hence a mid-size leg. |
| 8 | SCHD | $5,000 | Dividend quality. Screens for cash-flow strength and dividend history, which selects for profitable, lower-volatility companies. Second-largest leg because quality is exactly what gamma = 10 rewards. |
| 9 | VIG | $4,000 | Dividend growers. A different dividend screen (growth streaks rather than yield), so it complements SCHD instead of duplicating it. |
| 10 | QUAL | $3,500 | Quality factor. High return-on-equity, low leverage, stable earnings — the factor with the best historical drawdown behaviour per unit of return. |
| 11 | USMV | $3,000 | Minimum-volatility factor. Explicitly optimised for the lowest-variance portfolio; the purest expression of this strategy's thesis in a single ticker. |
| 12 | SPLV | $2,500 | Low-volatility S&P 500 slice. The 100 least-volatile large caps, equal-weighted; overlaps USMV's intent with a different construction, adding robustness rather than concentration. |

Total target: **$47,500 deployed, $52,500 cash.** No single name
exceeds 7% of the account, the three defensive sectors plus the
dividend/quality/low-vol factor legs make up the majority of the
deployed capital, and the higher-beta legs (QQQ, IWM) together are
only $7,000 — enough to participate, not enough to dominate the
variance.

## Execution plan

1. **Bind first, in session.** Orders are placed only during regular
   NYSE hours (09:30–16:00 ET). The first tagged fills produce the
   signed receipts from which PREDICTED.json is built; that file is
   committed beside `main.ts`, and the program copies it verbatim to
   `/output/PREDICTED.json` when run.
2. **Whole shares, rounded down.** Each leg's share count is
   `floor(target / live quote)`, so realised notionals sit slightly
   below target and the deployed fraction never creeps above plan.
3. **Limit discipline.** Orders use limits near the prevailing quote
   rather than blind market orders in thin holiday books; a leg that
   does not fill is re-quoted once, then left — twelve legs mean the
   ten-fill requirement survives two failures.
4. **Then do nothing.** No rebalancing, no stop-losses, no
   take-profits, no averaging down. Every extra trade adds variance
   and operational risk without adding expected return over five
   sessions; the position is set once and held to the window's end.
5. **Stock-only purity.** Every fill is a listed equity ETF. No
   options, crypto, forex, prediction contracts, margin, or shorts
   ever touch the account, so the window metrics describe exactly one
   thing: a diversified equity basket at half deployment.

## Risk guards

- **Exposure cap:** deployed capital stays in the 45–50% band; if a
  fill lands larger than target (it should not, given round-down
  sizing), no further legs are added until the total is back in band.
- **No leverage, ever:** buying power beyond cash is never used; the
  account cannot be margin-called and cannot lose more than the
  deployed fraction of a market fall.
- **Session guard:** no orders outside regular hours, so no fill is
  ever priced off a stale or closed book.
- **Tag guard:** every order carries the `mf1.<commit8>.<n>` tag; an
  untagged fill would not count toward the entry, so tagging is
  checked on the receipt before the next leg is sent.
- **Secret hygiene:** the agent's API key lives outside this
  repository and is never committed, printed, or embedded in any
  file here. This repo contains only the program, this strategy, and
  (once bound) the public signed receipt.

## What would change my mind

If the first session showed realised basket volatility far above the
calm assumption — say the deployed book moving more than 1.5% in a
day — the correct response under gamma = 10 would still be to hold,
not to trade: selling into the move realises the squared loss the
penalty already counts, and re-entering adds a second variance term.
The strategy's edge is decided at sizing time, before the first fill,
which is why the sizing math above, not any in-week discretion, is
the entry.
