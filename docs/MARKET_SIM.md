# Market Simulation

## Time model
- Discrete ticks, default 0.1s real time per tick
- Each tick advances the market state and processes fills

## Price process
- Mid price follows regime-based GBM or OU process
- Regime parameters include drift, vol, and mean reversion

## Regime switching
- States: calm, trend, volatile, stressed
- Each state has a duration distribution and transition probabilities

## Order flow
- Buy and sell arrivals follow Poisson with rate lambda
- Order size sampled from a small discrete distribution
- Toxic flow probability is correlated with next price move

## Reference market
- A reference best bid/ask is generated around mid
- Reference spread widens with volatility and liquidity droughts

## Adverse selection
- If player quotes inside reference and toxic flow occurs,
  the next price move is biased against the fill

## News events
- Events trigger a jump in mid and a temporary vol spike
- Vol decays back to regime base with half-life parameter

## Determinism
- All randomness uses a seeded RNG for reproducibility

