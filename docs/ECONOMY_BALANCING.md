# Economy and Balancing

## Scoring
Score = PnL - risk penalties - limit breaches + objective bonuses

## Objective bonuses
- Maintain delta within target range for N ticks
- Keep quote spread within target band
- Finish scenario without hard stop

## Key parameters to tune
- Order flow lambda
- Reference spread baseline
- Toxic flow probability
- Inventory penalty coefficient
- Volatility regime durations
- Transaction costs

## Recommended starting ranges
- lambda: 2 to 10 fills per minute
- reference spread: 1 to 5 bps of mid
- inventory penalty: 0.1 to 1.0 per unit per minute
- transaction cost: 0.5 to 2.0 bps

## Difficulty scaling
- Increase regime volatility and event frequency
- Increase option chain size
- Tighten risk limits

