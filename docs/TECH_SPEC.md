# Technical Spec

## Architecture
- Simulation core (deterministic)
- Pricing engine (Black-Scholes)
- Market microstructure model
- Game state manager
- UI layer

## Main loop
1. Advance market state
2. Update reference prices
3. Process player quotes and fill logic
4. Update positions, Greeks, and PnL
5. Apply risk penalties and objectives
6. Render UI and log events

## Determinism
- Single seeded RNG instance
- Recordable event log for replay

## Data flow
Config -> Scenario -> MarketModel -> Matching -> State -> UI

## Persistence
- Save scenario progress and high scores
- Store seeds for replay

## Performance
- Target 60 FPS render, 10 to 30 sim ticks per second

