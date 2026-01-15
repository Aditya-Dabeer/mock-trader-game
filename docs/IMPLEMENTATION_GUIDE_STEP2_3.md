# Implementation Guide for Steps 2 and 3

## Target files
- app.js (core logic)
- index.html (new panels/controls)
- styles.css (new panel styling)
- docs/MARKET_MODEL_EXPANSION.md
- docs/OPTIONS_MM_MODE.md

## Step 2: Market model expansion

### 1. Config updates
Add optional fields to scenarios:
- price_model
- ou_params
- transition_matrix

### 2. Update market loop
- Add OU computation branch in updateMarket
- Keep GBM as default
- Use transition matrix for regime selection when present

### 3. Add toxicity diagnostics
- Maintain a rolling buffer of last N fills
- Store: time, toxic flag, post-fill adverse move
- Compute 60s window metrics

### 4. UI additions
- Add a diagnostics panel to index.html
- Add fields: toxic fill rate, selection score, run-over rate
- Render in app.js

### 5. Determinism
- Ensure all randomness uses the game RNG
- Avoid Math.random anywhere in logic

## Step 3: Options market maker mode

### 1. Add mode switch
- Add scenario flag options_mm_mode
- When true, options use quoting and order flow

### 2. Quoting controls
- Add option width/skew sliders
- Add per-expiry override in UI

### 3. Option order flow
- Implement sampleOptionOrders() similar to sampleOrderFlow
- Weighted strike/expiry selection

### 4. Matching logic
- Replace button trades with fills when player quote better than reference

### 5. PnL attribution
- Track spread capture for options separately
- Use Greeks to estimate vol/theta PnL

## Deliverables checklist
- New config fields are backward compatible
- Diagnostics panel shows live data
- Options chain displays player bid/ask
- Option fills occur via order flow
- Risk and scoring reflect new PnL attribution

