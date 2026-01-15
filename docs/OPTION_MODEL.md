# Option Model

## Pricing model
Use Black-Scholes for European options.

Inputs:
- S: spot price
- K: strike
- T: time to expiry in years
- r: risk free rate
- q: dividend yield
- sigma: implied volatility

Definitions:
- d1 = (ln(S/K) + (r - q + 0.5 * sigma^2) * T) / (sigma * sqrt(T))
- d2 = d1 - sigma * sqrt(T)
- N(x): standard normal CDF
- n(x): standard normal PDF

Call price:
- C = S * exp(-q*T) * N(d1) - K * exp(-r*T) * N(d2)

Put price:
- P = K * exp(-r*T) * N(-d2) - S * exp(-q*T) * N(-d1)

## Greeks
Delta:
- Call delta = exp(-q*T) * N(d1)
- Put delta = -exp(-q*T) * N(-d1)

Gamma:
- Gamma = exp(-q*T) * n(d1) / (S * sigma * sqrt(T))

Vega:
- Vega = S * exp(-q*T) * n(d1) * sqrt(T)

Theta (per year):
- Call theta = -S*exp(-q*T)*n(d1)*sigma/(2*sqrt(T))
  - r*K*exp(-r*T)*N(d2) + q*S*exp(-q*T)*N(d1)
- Put theta = -S*exp(-q*T)*n(d1)*sigma/(2*sqrt(T))
  + r*K*exp(-r*T)*N(-d2) - q*S*exp(-q*T)*N(-d1)

## Implied volatility
- Each regime defines a base sigma and skew.
- Surface can be approximated as:
  sigma(K,T) = sigma_atm(T) + skew(T) * (K/S - 1)

## Gameplay simplifications
- Use a small set of expiries (1w, 1m, 3m).
- Precompute N(x) with a fast approximation if needed.
- Cap extreme sigma and T to avoid numerical issues.

