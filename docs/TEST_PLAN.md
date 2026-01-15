# Test Plan

## Unit tests
- Option pricing matches known values
- Greek signs and magnitude sanity checks
- Inventory penalty calculation
- Risk limit triggers

## Simulation tests
- Deterministic replay with fixed seed
- Regime transitions follow expected probabilities
- Order flow rate close to lambda

## Integration tests
- End-to-end scenario run produces stable score range
- Hedging reduces delta exposure
- Vol spike increases option prices

## Performance
- 10k ticks under 1s in headless mode

