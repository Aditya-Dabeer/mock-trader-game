# Mock Trading Game Resources

This repo contains the design and technical specs needed to build a simple trading game that teaches market making, options, and the Greeks.

## What this includes
- Game design doc and mechanics
- Market and option simulation specs
- Risk and scoring systems
- Data schemas and API surface
- UI and progression guidance
- Test plan and task backlog

## Doc map
- docs/GAME_DESIGN.md
- docs/MECHANICS.md
- docs/MARKET_SIM.md
- docs/OPTION_MODEL.md
- docs/RISK.md
- docs/PROGRESSION.md
- docs/SCENARIOS.md
- docs/ECONOMY_BALANCING.md
- docs/TECH_SPEC.md
- docs/DATA_SCHEMA.md
- docs/API_SPEC.md
- docs/UX_UI.md
- docs/TEST_PLAN.md
- docs/TASKS.md
- docs/MARKET_MODEL_EXPANSION.md
- docs/OPTIONS_MM_MODE.md
- docs/IMPLEMENTATION_GUIDE_STEP2_3.md

## Assumptions
- Single player, time accelerated market
- Educational focus over realism
- Deterministic sim by default (seeded RNG)

## Suggested implementation approach
1. Build the sim core and pricing engine.
2. Add a minimal UI that displays quotes, inventory, Greeks, and PnL.
3. Layer in scenarios, scoring, and progression.

## Run locally
- Open `index.html` directly, or run `python -m http.server` from this folder and visit `http://localhost:8000`.
