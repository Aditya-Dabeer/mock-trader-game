# Market Model Expansion Spec (Step 2)

## Goals
- Add OU process option alongside GBM
- Add regime transition matrix
- Add toxicity diagnostics and UI surfacing
- Preserve deterministic simulation with seeded RNG

## Scenario config additions
```json
{
  "price_model": "gbm" | "ou",
  "ou_params": {
    "mean_level": 100.0,
    "kappa": 1.2
  },
  "transition_matrix": {
    "calm": {"calm": 0.7, "trend": 0.2, "volatile": 0.1},
    "trend": {"calm": 0.2, "trend": 0.6, "volatile": 0.2},
    "volatile": {"calm": 0.3, "trend": 0.2, "volatile": 0.5}
  }
}
```

## OU process dynamics
- Discrete-time OU for mid price
- Equation: dS = kappa * (mean - S) * dt + sigma * sqrt(dt) * Z
- Use per-regime sigma and per-scenario mean/kappa
- Clamp S to > 0 with minimum epsilon

## Regime switching
- Use a transition matrix when time >= regimeEnd
- Sample next regime with RNG and normalized row probabilities
- If matrix is missing, fallback to existing random switch logic

## Toxicity diagnostics
Track per-interval stats:
- toxic_fill_rate = toxic_fills / total_fills
- adverse_move = avg(|price_{t+N} - price_t|) after toxic fills
- run_over = fills that are followed by move against position
- selection_score = (toxic_fill_rate * adverse_move)

## UI additions
- Add a small diagnostics panel showing:
  - Toxic fill rate (% over last 60s)
  - Selection score
  - Regime transition probabilities (current row)
- Add log events for regime switch and toxicity spikes

## Implementation checklist
- Add config fields to scenarios
- Implement OU in updateMarket
- Add transition matrix logic
- Add rolling window stats (ring buffer)
- Render diagnostics panel

