# Data Schema

## Scenario config (JSON)
```json
{
  "id": "vol_spike_01",
  "seed": 12345,
  "duration_seconds": 360,
  "initial_mid": 100.0,
  "risk_limits": {
    "max_delta": 500,
    "max_vega": 2000,
    "max_gamma": 1000,
    "max_gross_notional": 200000,
    "max_drawdown": 5000
  },
  "regimes": [
    {
      "name": "calm",
      "duration_mean": 120,
      "drift": 0.0,
      "vol": 0.15,
      "lambda": 4,
      "toxic_prob": 0.05
    },
    {
      "name": "volatile",
      "duration_mean": 60,
      "drift": 0.0,
      "vol": 0.45,
      "lambda": 6,
      "toxic_prob": 0.2
    }
  ],
  "events": [
    {
      "time": 90,
      "type": "news",
      "jump_pct": 0.02,
      "vol_spike": 0.6,
      "half_life": 40
    }
  ],
  "option_chain": {
    "expiries_days": [7, 30, 90],
    "strikes_pct": [-0.1, -0.05, 0.0, 0.05, 0.1]
  }
}
```

## Game state (JSON)
```json
{
  "time": 12.3,
  "mid": 101.2,
  "regime": "calm",
  "positions": {
    "spot": 50,
    "options": {
      "C_100_30d": -10,
      "P_95_7d": 5
    }
  },
  "greeks": {
    "delta": 40.2,
    "gamma": 120.5,
    "vega": 980.1,
    "theta": -12.4
  },
  "pnl": {
    "realized": 120.0,
    "unrealized": -35.0,
    "total": 85.0
  }
}
```

## Quote format (JSON)
```json
{
  "instrument": "SPOT",
  "bid": 100.9,
  "ask": 101.1,
  "size": 10
}
```

