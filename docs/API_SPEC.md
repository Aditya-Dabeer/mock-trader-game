# API Spec (Pseudo)

## Core types
- InstrumentId: string
- Quote: { instrument, bid, ask, size }
- Fill: { instrument, side, price, size, time }

## Interfaces

### SimulationEngine
- init(config)
- step(dt) -> MarketState
- applyPlayerQuotes(quotes[])
- getState() -> GameState

### MarketModel
- update(dt)
- getMid() -> number
- getReferenceBidAsk() -> { bid, ask }
- sampleOrderFlow() -> OrderEvent[]

### OptionModel
- price(option, market) -> number
- greeks(option, market) -> Greeks

### MatchingEngine
- match(playerQuotes, orderEvents, reference) -> Fill[]

### RiskManager
- computeGreeks(positions, market) -> Greeks
- checkLimits(greeks, pnl) -> LimitResult

### Scoring
- update(gameState, fills, penalties) -> Score

### Scenario
- load(id)
- reset(seed)

