# Options Market Maker Mode (Step 3)

## Goals
- Player quotes option bid/ask instead of trading at reference
- Option order flow hits player quotes
- Options PnL attribution reflects spread, vol, and theta

## Mode switch
Add a scenario or UI toggle:
```json
{
  "options_mm_mode": true,
  "option_flow": {
    "base_lambda": 2.0,
    "strike_bias": 0.6,
    "expiry_bias": 0.4,
    "toxic_prob": 0.08,
    "size_choices": [1, 2, 3]
  }
}
```

## Quoting model
- Base option mid from pricing model
- Player quote defined by width (bps or absolute) + skew
- Support global width/skew and per-expiry adjustments
- Example quote:
  bid = mid - width * mid + skew
  ask = mid + width * mid + skew

## UI changes
- Replace Buy/Sell buttons with "Your Bid/Ask" display
- Add sliders for option width + skew
- Add optional per-expiry presets (dropdown or tab)

## Option order flow
- Sample option orders per tick:
  count ~ Poisson(base_lambda * dt)
- Choose expiry and strike with weighted probabilities
- Buy/sell probability 50/50 with toxicity bias

## Matching
- Fill if player bid/ask is at or inside reference option price
- Apply size constraints
- If toxic, bias future underlying move

## PnL attribution
- Spread capture: (fill price - model mid)
- Vol PnL: vega * dVol
- Theta PnL: theta * dt
- Directional PnL: delta * dS

## Risk limits
- Keep existing limits; add optional per-expiry vega caps

## Objectives
- Quote continuity: min % of ticks with valid quotes
- Vega band: keep vega within target for N ticks

## Implementation checklist
- Add config for options_mm_mode
- Add option quote inputs and rendering
- Implement option order flow + fills
- Update risk metrics and PnL attribution

