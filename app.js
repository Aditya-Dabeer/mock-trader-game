const YEAR_SECONDS = 365 * 24 * 3600;
const RISK_FREE = 0.01;
const DIV_YIELD = 0.0;
const TICK_DT = 1;
const TICK_MS = 200;
const MAX_LOG = 10;

const SCENARIOS = [
  {
    id: "calm_intro",
    name: "Calm Market",
    seed: 4242,
    duration_seconds: 360,
    initial_mid: 100,
    price_model: "ou",
    ou_params: {
      mean_level: 100,
      kappa: 1.4,
    },
    risk_limits: {
      max_delta: 500,
      max_vega: 2000,
      max_gamma: 1200,
      max_gross_notional: 250000,
      max_drawdown: 5000,
    },
    regimes: [
      {
        name: "calm",
        duration_mean: 140,
        drift: 0.0,
        vol: 0.15,
        lambda: 4,
        toxic_prob: 0.05,
        skew: -0.15,
      },
      {
        name: "trend",
        duration_mean: 90,
        drift: 0.08,
        vol: 0.2,
        lambda: 5,
        toxic_prob: 0.08,
        skew: -0.1,
      },
    ],
    transition_matrix: {
      calm: { calm: 0.7, trend: 0.3 },
      trend: { calm: 0.4, trend: 0.6 },
    },
    events: [],
    option_chain: {
      expiries_days: [7, 30, 90],
      strikes_pct: [-0.1, -0.05, 0.0, 0.05, 0.1],
    },
    options_mm_mode: false,
    option_flow: {
      base_lambda: 2.2,
      strike_bias: 0.6,
      expiry_bias: 0.4,
      toxic_prob: 0.06,
      size_choices: [1, 2, 3],
    },
  },
  {
    id: "vol_spike_01",
    name: "Vol Spike",
    seed: 12345,
    duration_seconds: 360,
    initial_mid: 100,
    price_model: "gbm",
    ou_params: {
      mean_level: 100,
      kappa: 1.1,
    },
    risk_limits: {
      max_delta: 450,
      max_vega: 1800,
      max_gamma: 1000,
      max_gross_notional: 220000,
      max_drawdown: 4500,
    },
    regimes: [
      {
        name: "calm",
        duration_mean: 120,
        drift: 0.0,
        vol: 0.15,
        lambda: 4,
        toxic_prob: 0.05,
        skew: -0.12,
      },
      {
        name: "volatile",
        duration_mean: 60,
        drift: 0.0,
        vol: 0.45,
        lambda: 6,
        toxic_prob: 0.2,
        skew: -0.25,
      },
    ],
    transition_matrix: {
      calm: { calm: 0.55, volatile: 0.45 },
      volatile: { calm: 0.4, volatile: 0.6 },
    },
    events: [
      {
        time: 90,
        type: "news",
        jump_pct: 0.02,
        vol_spike: 0.6,
        half_life: 40,
      },
    ],
    option_chain: {
      expiries_days: [7, 30, 90],
      strikes_pct: [-0.1, -0.05, 0.0, 0.05, 0.1],
    },
    options_mm_mode: true,
    option_flow: {
      base_lambda: 3.2,
      strike_bias: 0.5,
      expiry_bias: 0.35,
      toxic_prob: 0.12,
      size_choices: [1, 2, 3, 5],
    },
  },
  {
    id: "liquidity_drought",
    name: "Liquidity Drought",
    seed: 5566,
    duration_seconds: 360,
    initial_mid: 100,
    price_model: "gbm",
    ou_params: {
      mean_level: 100,
      kappa: 1.0,
    },
    risk_limits: {
      max_delta: 480,
      max_vega: 1600,
      max_gamma: 900,
      max_gross_notional: 200000,
      max_drawdown: 4000,
    },
    regimes: [
      {
        name: "drought",
        duration_mean: 200,
        drift: 0.0,
        vol: 0.22,
        lambda: 2,
        toxic_prob: 0.12,
        skew: -0.08,
      },
      {
        name: "volatile",
        duration_mean: 60,
        drift: 0.0,
        vol: 0.35,
        lambda: 3,
        toxic_prob: 0.18,
        skew: -0.2,
      },
    ],
    transition_matrix: {
      drought: { drought: 0.65, volatile: 0.35 },
      volatile: { drought: 0.5, volatile: 0.5 },
    },
    events: [
      {
        time: 180,
        type: "news",
        jump_pct: -0.015,
        vol_spike: 0.5,
        half_life: 50,
      },
    ],
    option_chain: {
      expiries_days: [7, 30, 90],
      strikes_pct: [-0.12, -0.06, 0.0, 0.06, 0.12],
    },
    options_mm_mode: true,
    option_flow: {
      base_lambda: 2.6,
      strike_bias: 0.7,
      expiry_bias: 0.5,
      toxic_prob: 0.1,
      size_choices: [1, 2, 3],
    },
  },
];

class RNG {
  constructor(seed) {
    this.seed = seed % 2147483647;
    if (this.seed <= 0) this.seed += 2147483646;
  }

  next() {
    this.seed = (this.seed * 16807) % 2147483647;
    return (this.seed - 1) / 2147483646;
  }

  normal() {
    const u1 = this.next() || 1e-9;
    const u2 = this.next();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }

  exponential(mean) {
    const u = this.next() || 1e-9;
    return -mean * Math.log(u);
  }

  poisson(lambda) {
    const L = Math.exp(-lambda);
    let k = 0;
    let p = 1;
    do {
      k += 1;
      p *= this.next();
    } while (p > L);
    return k - 1;
  }
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function formatNumber(value, digits = 2) {
  return Number.isFinite(value) ? value.toFixed(digits) : "-";
}

function normPdf(x) {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

function normCdf(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp(-x * x / 2);
  let prob = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + 1.330274 * t))));
  if (x > 0) {
    prob = 1 - prob;
  }
  return prob;
}

function blackScholes(spot, strike, t, rate, div, vol, isCall) {
  if (t <= 0 || vol <= 0) {
    const intrinsic = isCall ? Math.max(spot - strike, 0) : Math.max(strike - spot, 0);
    return { price: intrinsic, delta: isCall ? (spot > strike ? 1 : 0) : (spot < strike ? -1 : 0), gamma: 0, vega: 0, theta: 0 };
  }

  const sqrtT = Math.sqrt(t);
  const d1 = (Math.log(spot / strike) + (rate - div + 0.5 * vol * vol) * t) / (vol * sqrtT);
  const d2 = d1 - vol * sqrtT;
  const nd1 = normCdf(isCall ? d1 : -d1);
  const nd2 = normCdf(isCall ? d2 : -d2);
  const disc = Math.exp(-rate * t);
  const divDisc = Math.exp(-div * t);
  const price = isCall
    ? spot * divDisc * normCdf(d1) - strike * disc * normCdf(d2)
    : strike * disc * normCdf(-d2) - spot * divDisc * normCdf(-d1);

  const delta = isCall ? divDisc * normCdf(d1) : -divDisc * normCdf(-d1);
  const gamma = (divDisc * normPdf(d1)) / (spot * vol * sqrtT);
  const vega = spot * divDisc * normPdf(d1) * sqrtT;
  const theta =
    (-spot * divDisc * normPdf(d1) * vol) / (2 * sqrtT) +
    (isCall
      ? -rate * strike * disc * normCdf(d2) + div * spot * divDisc * normCdf(d1)
      : rate * strike * disc * normCdf(-d2) - div * spot * divDisc * normCdf(-d1));

  return { price, delta, gamma, vega, theta };
}

function buildOptionChain(scenario) {
  const options = [];
  scenario.option_chain.expiries_days.forEach((days) => {
    scenario.option_chain.strikes_pct.forEach((pct) => {
      const strike = scenario.initial_mid * (1 + pct);
      const expirySeconds = days * 24 * 3600;
      ["C", "P"].forEach((type) => {
        options.push({
          id: `${type}_${strike.toFixed(2)}_${days}d`,
          type,
          strike,
          expirySeconds,
          days,
        });
      });
    });
  });
  return options;
}

function getImpliedVol(market, strike, spot, t) {
  const skewComponent = market.skew * (strike / spot - 1);
  const sigma = market.baseVol + market.volShift + skewComponent;
  return clamp(sigma, 0.05, 1.2);
}

function weightedChoice(items, weights, rng) {
  const total = weights.reduce((sum, value) => sum + value, 0);
  if (total <= 0) {
    return items[Math.floor(rng.next() * items.length)];
  }
  let roll = rng.next() * total;
  for (let i = 0; i < items.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) {
      return items[i];
    }
  }
  return items[items.length - 1];
}

function formatTransitionRow(matrix, regimeName) {
  if (!matrix || !matrix[regimeName]) return "-";
  const row = matrix[regimeName];
  return Object.entries(row)
    .map(([name, value]) => `${name}:${value.toFixed(2)}`)
    .join(" ");
}

function getOptionQuoteConfig(days) {
  return game.optionQuoteConfig.perExpiry[days] || {
    widthBps: game.optionQuoteConfig.globalWidthBps,
    skewBps: game.optionQuoteConfig.globalSkewBps,
  };
}

function getOptionQuote(option) {
  const { price, delta, vega, theta } = priceOption(option);
  const config = getOptionQuoteConfig(option.days);
  const widthPct = config.widthBps / 10000;
  const skewPct = config.skewBps / 10000;
  const quoteMid = price * (1 + skewPct);
  const half = widthPct / 2;
  const bid = quoteMid * (1 - half);
  const ask = quoteMid * (1 + half);
  return { bid, ask, quoteMid, modelMid: price, delta, vega, theta };
}

const dom = {
  scenarioSelect: document.getElementById("scenarioSelect"),
  startBtn: document.getElementById("startBtn"),
  pauseBtn: document.getElementById("pauseBtn"),
  resetBtn: document.getElementById("resetBtn"),
  spreadInput: document.getElementById("spreadInput"),
  skewInput: document.getElementById("skewInput"),
  sizeInput: document.getElementById("sizeInput"),
  spreadValue: document.getElementById("spreadValue"),
  skewValue: document.getElementById("skewValue"),
  sizeValue: document.getElementById("sizeValue"),
  playerBid: document.getElementById("playerBid"),
  playerAsk: document.getElementById("playerAsk"),
  buySpotBtn: document.getElementById("buySpotBtn"),
  sellSpotBtn: document.getElementById("sellSpotBtn"),
  hedgeBtn: document.getElementById("hedgeBtn"),
  midPrice: document.getElementById("midPrice"),
  refQuote: document.getElementById("refQuote"),
  atmVol: document.getElementById("atmVol"),
  timeValue: document.getElementById("timeValue"),
  deltaValue: document.getElementById("deltaValue"),
  gammaValue: document.getElementById("gammaValue"),
  vegaValue: document.getElementById("vegaValue"),
  thetaValue: document.getElementById("thetaValue"),
  totalPnl: document.getElementById("totalPnl"),
  pnlSpread: document.getElementById("pnlSpread"),
  pnlDir: document.getElementById("pnlDir"),
  pnlVol: document.getElementById("pnlVol"),
  pnlTheta: document.getElementById("pnlTheta"),
  limitsList: document.getElementById("limitsList"),
  optionsTable: document.getElementById("optionsTable"),
  eventLog: document.getElementById("eventLog"),
  riskStatus: document.getElementById("riskStatus"),
  regimePill: document.getElementById("regimePill"),
  eventPill: document.getElementById("eventPill"),
  scorePill: document.getElementById("scorePill"),
  chainPill: document.getElementById("chainPill"),
  objectivePill: document.getElementById("objectivePill"),
  modelPill: document.getElementById("modelPill"),
  toxicRate: document.getElementById("toxicRate"),
  selectionScore: document.getElementById("selectionScore"),
  runOverRate: document.getElementById("runOverRate"),
  adverseMove: document.getElementById("adverseMove"),
  transitionRow: document.getElementById("transitionRow"),
  optionsControls: document.getElementById("optionsControls"),
  optionsMmToggle: document.getElementById("optionsMmToggle"),
  optionsModePill: document.getElementById("optionsModePill"),
  optionWidthInput: document.getElementById("optionWidthInput"),
  optionSkewInput: document.getElementById("optionSkewInput"),
  optionWidthValue: document.getElementById("optionWidthValue"),
  optionSkewValue: document.getElementById("optionSkewValue"),
  expirySelect: document.getElementById("expirySelect"),
  priceChart: document.getElementById("priceChart"),
};

const game = {
  running: false,
  timer: null,
  scenario: SCENARIOS[0],
  rng: null,
  options: [],
  time: 0,
  mid: 0,
  refBid: 0,
  refAsk: 0,
  baseVol: 0,
  volShift: 0,
  skew: 0,
  regime: null,
  regimeEnd: 0,
  toxicityBias: 0,
  toxicityDecay: 0,
  eventsTriggered: new Set(),
  positions: { spot: 0, options: {} },
  cash: 0,
  pnl: { spread: 0, dir: 0, vol: 0, theta: 0 },
  greeks: { delta: 0, gamma: 0, vega: 0, theta: 0 },
  optionsMmEnabled: false,
  optionQuoteConfig: {
    globalWidthBps: 35,
    globalSkewBps: 0,
    perExpiry: {},
  },
  optionFlow: null,
  fillQueue: [],
  fillHistory: [],
  diagnostics: {
    toxicRate: 0,
    selectionScore: 0,
    runOverRate: 0,
    adverseMove: 0,
  },
  lastToxicRate: 0,
  score: 0,
  penalty: 0,
  limitBreaches: 0,
  objectives: {
    deltaHold: 0,
    spreadHold: 0,
    quoteHold: 0,
    vegaHold: 0,
    completed: 0,
    deltaTarget: 150,
    spreadTarget: 12,
    optionWidthTarget: 40,
    vegaTarget: 1200,
    holdTicks: 30,
  },
  priceHistory: [],
};

function logEvent(message) {
  const li = document.createElement("li");
  li.textContent = message;
  dom.eventLog.prepend(li);
  while (dom.eventLog.children.length > MAX_LOG) {
    dom.eventLog.removeChild(dom.eventLog.lastChild);
  }
}

function populateExpirySelect() {
  dom.expirySelect.innerHTML = "";
  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.textContent = "All expiries";
  dom.expirySelect.appendChild(allOption);

  game.scenario.option_chain.expiries_days.forEach((days) => {
    const option = document.createElement("option");
    option.value = String(days);
    option.textContent = `${days}d`;
    dom.expirySelect.appendChild(option);
  });
}

function syncOptionControls() {
  const selected = dom.expirySelect.value;
  if (selected === "all") {
    dom.optionWidthInput.value = game.optionQuoteConfig.globalWidthBps;
    dom.optionSkewInput.value = game.optionQuoteConfig.globalSkewBps;
  } else {
    const config = getOptionQuoteConfig(Number(selected));
    dom.optionWidthInput.value = config.widthBps;
    dom.optionSkewInput.value = config.skewBps;
  }
  dom.optionWidthValue.textContent = dom.optionWidthInput.value;
  dom.optionSkewValue.textContent = dom.optionSkewInput.value;
}

function updateOptionQuoteConfigFromControls() {
  const widthBps = Number(dom.optionWidthInput.value);
  const skewBps = Number(dom.optionSkewInput.value);
  const selected = dom.expirySelect.value;
  if (selected === "all") {
    game.optionQuoteConfig.globalWidthBps = widthBps;
    game.optionQuoteConfig.globalSkewBps = skewBps;
  } else {
    game.optionQuoteConfig.perExpiry[selected] = { widthBps, skewBps };
  }
}

function initScenario(scenario) {
  game.scenario = scenario;
  game.rng = new RNG(scenario.seed);
  game.options = buildOptionChain(scenario);
  game.time = 0;
  game.mid = scenario.initial_mid;
  game.refBid = scenario.initial_mid * 0.999;
  game.refAsk = scenario.initial_mid * 1.001;
  game.baseVol = scenario.regimes[0].vol;
  game.volShift = 0;
  game.skew = scenario.regimes[0].skew;
  game.regime = scenario.regimes[0];
  game.regimeEnd = game.rng.exponential(game.regime.duration_mean);
  game.toxicityBias = 0;
  game.toxicityDecay = 0;
  game.eventsTriggered = new Set();
  game.positions = { spot: 0, options: {} };
  game.cash = 0;
  game.pnl = { spread: 0, dir: 0, vol: 0, theta: 0 };
  game.greeks = { delta: 0, gamma: 0, vega: 0, theta: 0 };
  game.optionsMmEnabled = Boolean(scenario.options_mm_mode);
  game.optionQuoteConfig = {
    globalWidthBps: 35,
    globalSkewBps: 0,
    perExpiry: {},
  };
  game.optionFlow = scenario.option_flow;
  game.fillQueue = [];
  game.fillHistory = [];
  game.diagnostics = { toxicRate: 0, selectionScore: 0, runOverRate: 0, adverseMove: 0 };
  game.lastToxicRate = 0;
  game.score = 0;
  game.penalty = 0;
  game.limitBreaches = 0;
  game.objectives.deltaHold = 0;
  game.objectives.spreadHold = 0;
  game.objectives.quoteHold = 0;
  game.objectives.vegaHold = 0;
  game.objectives.completed = 0;
  game.priceHistory = [game.mid];
  dom.chainPill.textContent = `${scenario.option_chain.expiries_days.length} expiries`;
  dom.eventPill.textContent = "No event";
  dom.modelPill.textContent = (scenario.price_model || "gbm").toUpperCase();
  dom.optionsMmToggle.checked = game.optionsMmEnabled;
  populateExpirySelect();
  syncOptionControls();
  renderOptionsTable();
  renderLimits();
  logEvent(`Scenario loaded: ${scenario.name}`);
}

function setRegime(regime) {
  game.regime = regime;
  game.baseVol = regime.vol;
  game.skew = regime.skew;
  game.regimeEnd = game.time + game.rng.exponential(regime.duration_mean);
  dom.regimePill.textContent = regime.name;
}

function updateRegime() {
  if (game.time >= game.regimeEnd) {
    let next = null;
    const matrix = game.scenario.transition_matrix;
    if (matrix && matrix[game.regime.name]) {
      const row = matrix[game.regime.name];
      const names = Object.keys(row);
      const weights = names.map((name) => row[name]);
      const chosenName = weightedChoice(names, weights, game.rng);
      next = game.scenario.regimes.find((regime) => regime.name === chosenName) || null;
    }
    if (!next) {
      const choices = game.scenario.regimes.filter((r) => r.name !== game.regime.name);
      next = choices[Math.floor(game.rng.next() * choices.length)] || game.scenario.regimes[0];
    }
    setRegime(next);
    logEvent(`Regime shift: ${next.name}`);
  }
}

function triggerEvents() {
  for (const evt of game.scenario.events) {
    if (game.time >= evt.time && !game.eventsTriggered.has(evt.time)) {
      game.eventsTriggered.add(evt.time);
      if (evt.type === "news") {
        game.mid *= 1 + evt.jump_pct;
        game.volShift += evt.vol_spike - game.baseVol;
        game.toxicityBias = Math.sign(evt.jump_pct) * game.baseVol;
        game.toxicityDecay = evt.half_life;
        dom.eventPill.textContent = "News Shock";
        logEvent(`News shock: ${(evt.jump_pct * 100).toFixed(1)}% jump, vol spike`);
      }
    }
  }
}

function updateMarket() {
  updateRegime();
  triggerEvents();

  if (game.toxicityDecay > 0) {
    const decayFactor = Math.exp(-TICK_DT * Math.log(2) / game.toxicityDecay);
    game.toxicityBias *= decayFactor;
  }

  const vol = clamp(game.baseVol + game.volShift, 0.05, 1.0);
  const drift = game.regime.drift + game.toxicityBias;
  const dtYears = TICK_DT / YEAR_SECONDS;
  if (game.scenario.price_model === "ou") {
    const mean = game.scenario.ou_params?.mean_level ?? game.scenario.initial_mid;
    const kappa = game.scenario.ou_params?.kappa ?? 1.0;
    const shock = game.rng.normal() * vol * game.mid * Math.sqrt(dtYears);
    const meanRevert = kappa * (mean - game.mid) * dtYears;
    const driftTerm = drift * game.mid * dtYears;
    game.mid = Math.max(0.01, game.mid + meanRevert + driftTerm + shock);
  } else {
    const shock = game.rng.normal() * vol * Math.sqrt(dtYears);
    const driftTerm = (drift - 0.5 * vol * vol) * dtYears;
    game.mid *= Math.exp(driftTerm + shock);
  }

  const volDecay = Math.exp(-TICK_DT * Math.log(2) / 40);
  game.volShift *= volDecay;

  const spreadBps = 2 + vol * 25 + (game.regime.lambda < 3 ? 3 : 0);
  const halfSpread = (spreadBps / 10000) / 2;
  game.refBid = game.mid * (1 - halfSpread);
  game.refAsk = game.mid * (1 + halfSpread);

  game.priceHistory.push(game.mid);
  if (game.priceHistory.length > 120) {
    game.priceHistory.shift();
  }
}

function computePlayerQuote() {
  const spreadBps = Number(dom.spreadInput.value);
  const skewBps = Number(dom.skewInput.value);
  const size = Number(dom.sizeInput.value);
  const skew = skewBps / 10000;
  const halfSpread = (spreadBps / 10000) / 2;
  const bid = game.mid * (1 + skew - halfSpread);
  const ask = game.mid * (1 + skew + halfSpread);
  return { bid, ask, size, spreadBps };
}

function recordFill(playerSide, toxic, deltaSign) {
  const positionDelta = (playerSide === "buy" ? 1 : -1) * deltaSign;
  game.fillQueue.push({
    time: game.time,
    toxic,
    mid: game.mid,
    positionDelta,
  });
}

function updateFillDiagnostics() {
  const lookahead = 5;
  const windowSeconds = 60;
  const resolved = [];
  game.fillQueue = game.fillQueue.filter((fill) => {
    if (game.time - fill.time >= lookahead) {
      const move = game.mid - fill.mid;
      const runOver = move * fill.positionDelta < 0 ? 1 : 0;
      resolved.push({
        time: game.time,
        toxic: fill.toxic ? 1 : 0,
        adverseMove: Math.abs(move),
        runOver,
      });
      return false;
    }
    return true;
  });

  if (resolved.length) {
    game.fillHistory.push(...resolved);
  }

  const cutoff = game.time - windowSeconds;
  game.fillHistory = game.fillHistory.filter((item) => item.time >= cutoff);

  const total = game.fillHistory.length || 1;
  const toxicCount = game.fillHistory.reduce((sum, item) => sum + item.toxic, 0);
  const toxicMoves = game.fillHistory.filter((item) => item.toxic);
  const avgAdverse = toxicMoves.length
    ? toxicMoves.reduce((sum, item) => sum + item.adverseMove, 0) / toxicMoves.length
    : 0;
  const runOverCount = game.fillHistory.reduce((sum, item) => sum + item.runOver, 0);

  const toxicRate = toxicCount / total;
  const selectionScore = toxicRate * avgAdverse;
  const runOverRate = runOverCount / total;

  game.diagnostics = {
    toxicRate,
    selectionScore,
    runOverRate,
    adverseMove: avgAdverse,
  };

  if (toxicRate > 0.3 && game.lastToxicRate <= 0.3) {
    logEvent("Toxic flow spike detected");
  }
  game.lastToxicRate = toxicRate;
}

function sampleOrderFlow() {
  const lambdaPerSecond = game.regime.lambda / 60;
  const expected = lambdaPerSecond * TICK_DT;
  const totalOrders = game.rng.poisson(expected);
  const orders = [];
  for (let i = 0; i < totalOrders; i += 1) {
    const side = game.rng.next() > 0.5 ? "buy" : "sell";
    const size = [1, 2, 3, 5][Math.floor(game.rng.next() * 4)];
    const toxic = game.rng.next() < game.regime.toxic_prob;
    orders.push({ side, size, toxic });
  }
  return orders;
}

function sampleOptionOrders() {
  const flow = game.optionFlow;
  if (!flow) return [];
  const lambdaPerSecond = flow.base_lambda / 60;
  const expected = lambdaPerSecond * TICK_DT;
  const totalOrders = game.rng.poisson(expected);
  const orders = [];
  for (let i = 0; i < totalOrders; i += 1) {
    const weights = game.options.map((option) => {
      const moneyness = Math.abs(option.strike / game.mid - 1);
      const strikeWeight = flow.strike_bias > 0 ? Math.exp(-moneyness / flow.strike_bias) : 1;
      const expiryWeight = flow.expiry_bias > 0 ? Math.exp(-option.days / (flow.expiry_bias * 100)) : 1;
      return strikeWeight * expiryWeight;
    });
    const option = weightedChoice(game.options, weights, game.rng);
    const side = game.rng.next() > 0.5 ? "buy" : "sell";
    const sizeChoices = flow.size_choices || [1];
    const size = sizeChoices[Math.floor(game.rng.next() * sizeChoices.length)];
    const toxic = game.rng.next() < flow.toxic_prob;
    orders.push({ option, side, size, toxic });
  }
  return orders;
}

function processFills(playerQuote, orders) {
  for (const order of orders) {
    const isBuy = order.side === "buy";
    const refPrice = isBuy ? game.refAsk : game.refBid;
    const playerPrice = isBuy ? playerQuote.ask : playerQuote.bid;
    const size = Math.min(order.size, playerQuote.size);

    if ((isBuy && playerPrice <= refPrice) || (!isBuy && playerPrice >= refPrice)) {
      const fillPrice = playerPrice;
      if (isBuy) {
        game.positions.spot -= size;
        game.cash += size * fillPrice;
        game.pnl.spread += (fillPrice - game.mid) * size;
      } else {
        game.positions.spot += size;
        game.cash -= size * fillPrice;
        game.pnl.spread += (game.mid - fillPrice) * size;
      }

      if (order.toxic) {
        const bias = isBuy ? 0.4 : -0.4;
        game.toxicityBias += bias * game.baseVol;
      }

      recordFill(isBuy ? "sell" : "buy", order.toxic, 1);
      logEvent(`Fill: ${order.side} ${size} @ ${fillPrice.toFixed(2)}`);
    }
  }
}

function tradeSpot(side, size) {
  const isBuy = side === "buy";
  const price = isBuy ? game.refAsk : game.refBid;
  if (isBuy) {
    game.positions.spot += size;
    game.cash -= size * price;
  } else {
    game.positions.spot -= size;
    game.cash += size * price;
  }
  logEvent(`Spot ${side} ${size} @ ${price.toFixed(2)}`);
}

function tradeOption(optionId, side, size) {
  const option = game.options.find((opt) => opt.id === optionId);
  if (!option) return;
  const isBuy = side === "buy";
  const { price } = priceOption(option);
  const spread = price * 0.02;
  const fillPrice = isBuy ? price + spread : price - spread;

  game.positions.options[optionId] = (game.positions.options[optionId] || 0) + (isBuy ? size : -size);
  game.cash += (isBuy ? -1 : 1) * fillPrice * size;

  logEvent(`${option.id} ${side} ${size} @ ${fillPrice.toFixed(2)}`);
}

function processOptionFills(orders) {
  const quoteSize = Number(dom.sizeInput.value);
  for (const order of orders) {
    const option = order.option;
    const { price, delta } = priceOption(option);
    const refSpread = price * 0.02;
    const refBid = price - refSpread;
    const refAsk = price + refSpread;
    const quote = getOptionQuote(option);
    const isBuy = order.side === "buy";
    const playerPrice = isBuy ? quote.ask : quote.bid;
    const refPrice = isBuy ? refAsk : refBid;
    const size = Math.min(order.size, quoteSize);

    if (size <= 0) continue;
    if ((isBuy && playerPrice <= refPrice) || (!isBuy && playerPrice >= refPrice)) {
      const fillPrice = playerPrice;
      const positionDelta = delta || 0;
      if (isBuy) {
        game.positions.options[option.id] = (game.positions.options[option.id] || 0) - size;
        game.cash += fillPrice * size;
        game.pnl.spread += (fillPrice - price) * size;
      } else {
        game.positions.options[option.id] = (game.positions.options[option.id] || 0) + size;
        game.cash -= fillPrice * size;
        game.pnl.spread += (price - fillPrice) * size;
      }

      if (order.toxic) {
        const impact = Math.sign(positionDelta) || 0;
        const bias = isBuy ? impact : -impact;
        game.toxicityBias += 0.25 * bias * game.baseVol;
      }

      recordFill(isBuy ? "sell" : "buy", order.toxic, positionDelta || 0);
      logEvent(`Option fill: ${option.type}${option.strike.toFixed(0)} ${order.side} ${size}`);
    }
  }
}

function priceOption(option) {
  const timeLeft = Math.max(option.expirySeconds - game.time, 1);
  const t = timeLeft / YEAR_SECONDS;
  const vol = getImpliedVol(game, option.strike, game.mid, t);
  const isCall = option.type === "C";
  return blackScholes(game.mid, option.strike, t, RISK_FREE, DIV_YIELD, vol, isCall);
}

function computeGreeks() {
  let delta = game.positions.spot;
  let gamma = 0;
  let vega = 0;
  let theta = 0;

  for (const option of game.options) {
    const pos = game.positions.options[option.id] || 0;
    if (pos === 0) continue;
    const greeks = priceOption(option);
    delta += greeks.delta * pos;
    gamma += greeks.gamma * pos;
    vega += greeks.vega * pos;
    theta += greeks.theta * pos;
  }

  game.greeks = { delta, gamma, vega, theta };
}

function updatePnlComponents(prevGreeks, prevVol, prevMid) {
  const dS = game.mid - prevMid;
  const vol = clamp(game.baseVol + game.volShift, 0.05, 1.0);
  const dVol = vol - prevVol;
  const dtYears = TICK_DT / YEAR_SECONDS;

  game.pnl.dir += prevGreeks.delta * dS;
  game.pnl.vol += prevGreeks.vega * dVol;
  game.pnl.theta += prevGreeks.theta * dtYears;
}

function totalPnl() {
  let mtm = game.positions.spot * game.mid;
  for (const option of game.options) {
    const pos = game.positions.options[option.id] || 0;
    if (pos === 0) continue;
    const { price } = priceOption(option);
    mtm += pos * price;
  }
  return game.cash + mtm;
}

function checkLimits() {
  const limits = game.scenario.risk_limits;
  const delta = Math.abs(game.greeks.delta);
  const gamma = Math.abs(game.greeks.gamma);
  const vega = Math.abs(game.greeks.vega);
  const gross = Math.abs(game.positions.spot) * game.mid;
  const drawdown = Math.max(0, -totalPnl());

  let breach = false;
  const entries = [
    { label: "Delta", value: delta, limit: limits.max_delta },
    { label: "Gamma", value: gamma, limit: limits.max_gamma },
    { label: "Vega", value: vega, limit: limits.max_vega },
    { label: "Gross", value: gross, limit: limits.max_gross_notional },
    { label: "Drawdown", value: drawdown, limit: limits.max_drawdown },
  ];

  for (const entry of entries) {
    if (entry.value > entry.limit) {
      breach = true;
    }
  }

  if (breach) {
    game.penalty += 5;
    game.limitBreaches += 1;
    dom.riskStatus.textContent = "Risk: Breach";
    dom.riskStatus.classList.add("warning");
    logEvent("Risk limit breach: penalty applied");

    if (delta > limits.max_delta) {
      const target = clamp(game.greeks.delta, -limits.max_delta, limits.max_delta);
      const adjust = Math.round(game.greeks.delta - target);
      if (adjust !== 0) {
        tradeSpot(adjust > 0 ? "sell" : "buy", Math.abs(adjust));
      }
    }

    if (game.limitBreaches >= 3) {
      stopGame();
      logEvent("Scenario failed: repeated breaches");
    }
  } else {
    dom.riskStatus.textContent = "Risk: OK";
    dom.riskStatus.classList.remove("warning");
  }
}

function updateObjectives(playerQuote) {
  if (game.optionsMmEnabled) {
    if (game.optionQuoteConfig.globalWidthBps <= game.objectives.optionWidthTarget) {
      game.objectives.quoteHold += 1;
    } else {
      game.objectives.quoteHold = 0;
    }

    if (Math.abs(game.greeks.vega) <= game.objectives.vegaTarget) {
      game.objectives.vegaHold += 1;
    } else {
      game.objectives.vegaHold = 0;
    }

    let completed = 0;
    if (game.objectives.quoteHold >= game.objectives.holdTicks) {
      completed += 1;
    }
    if (game.objectives.vegaHold >= game.objectives.holdTicks) {
      completed += 1;
    }
    game.objectives.completed = completed;
    return;
  }

  if (Math.abs(game.greeks.delta) <= game.objectives.deltaTarget) {
    game.objectives.deltaHold += 1;
  } else {
    game.objectives.deltaHold = 0;
  }

  if (playerQuote.spreadBps <= game.objectives.spreadTarget) {
    game.objectives.spreadHold += 1;
  } else {
    game.objectives.spreadHold = 0;
  }

  let completed = 0;
  if (game.objectives.deltaHold >= game.objectives.holdTicks) {
    completed += 1;
  }
  if (game.objectives.spreadHold >= game.objectives.holdTicks) {
    completed += 1;
  }
  game.objectives.completed = completed;
}

function scoreGame() {
  const score = totalPnl() - game.penalty + game.objectives.completed * 200;
  game.score = score;
}

function renderLimits() {
  const limits = game.scenario.risk_limits;
  dom.limitsList.innerHTML = "";
  Object.entries(limits).forEach(([key, value]) => {
    const item = document.createElement("div");
    item.className = "limit-item";
    item.innerHTML = `<span>${key}</span><strong>${value}</strong>`;
    dom.limitsList.appendChild(item);
  });
}

function renderOptionsTable() {
  const table = document.createElement("table");
  table.className = "options-table";
  const header = game.optionsMmEnabled
    ? `
      <tr>
        <th>Contract</th>
        <th>Your Bid</th>
        <th>Your Ask</th>
        <th>Ref Mid</th>
        <th>Delta</th>
        <th>Vega</th>
        <th>Theta</th>
        <th>Pos</th>
        <th>Mode</th>
      </tr>
    `
    : `
      <tr>
        <th>Contract</th>
        <th>Bid</th>
        <th>Ask</th>
        <th>Delta</th>
        <th>Vega</th>
        <th>Theta</th>
        <th>Pos</th>
        <th>Trade</th>
      </tr>
    `;

  const rows = game.options
    .map((option) => {
      const position = game.positions.options[option.id] || 0;
      if (game.optionsMmEnabled) {
        const quote = getOptionQuote(option);
        return `
          <tr>
            <td>${option.type} ${option.strike.toFixed(1)} ${option.days}d</td>
            <td>${quote.bid.toFixed(2)}</td>
            <td>${quote.ask.toFixed(2)}</td>
            <td>${quote.modelMid.toFixed(2)}</td>
            <td>${quote.delta.toFixed(2)}</td>
            <td>${quote.vega.toFixed(1)}</td>
            <td>${quote.theta.toFixed(1)}</td>
            <td>${position}</td>
            <td>Live</td>
          </tr>
        `;
      }
      const { price, delta, vega, theta } = priceOption(option);
      const spread = price * 0.02;
      const bid = price - spread;
      const ask = price + spread;
      return `
        <tr>
          <td>${option.type} ${option.strike.toFixed(1)} ${option.days}d</td>
          <td>${bid.toFixed(2)}</td>
          <td>${ask.toFixed(2)}</td>
          <td>${delta.toFixed(2)}</td>
          <td>${vega.toFixed(1)}</td>
          <td>${theta.toFixed(1)}</td>
          <td>${position}</td>
          <td>
            <button class="buy" data-action="buy" data-option="${option.id}">Buy</button>
            <button class="sell" data-action="sell" data-option="${option.id}">Sell</button>
          </td>
        </tr>
      `;
    })
    .join("");

  table.innerHTML = `
    <thead>${header}</thead>
    <tbody>${rows}</tbody>
  `;
  dom.optionsTable.innerHTML = "";
  dom.optionsTable.appendChild(table);

  if (!game.optionsMmEnabled) {
    dom.optionsTable.querySelectorAll("button").forEach((button) => {
      button.addEventListener("click", (event) => {
        const optionId = event.currentTarget.dataset.option;
        const side = event.currentTarget.dataset.action;
        tradeOption(optionId, side, 1);
        computeGreeks();
        renderOptionsTable();
      });
    });
  }
}

function drawChart() {
  const ctx = dom.priceChart.getContext("2d");
  const { width, height } = dom.priceChart;
  ctx.clearRect(0, 0, width, height);

  const data = game.priceHistory;
  if (data.length < 2) return;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  ctx.strokeStyle = "#52d1c5";
  ctx.lineWidth = 2;
  ctx.beginPath();
  data.forEach((value, index) => {
    const x = (index / (data.length - 1)) * width;
    const y = height - ((value - min) / range) * height;
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();
}

function render() {
  const playerQuote = computePlayerQuote();
  const vol = clamp(game.baseVol + game.volShift, 0.05, 1.0);
  const total = totalPnl();

  dom.spreadValue.textContent = dom.spreadInput.value;
  dom.skewValue.textContent = dom.skewInput.value;
  dom.sizeValue.textContent = dom.sizeInput.value;
  dom.playerBid.textContent = playerQuote.bid.toFixed(2);
  dom.playerAsk.textContent = playerQuote.ask.toFixed(2);
  dom.midPrice.textContent = formatNumber(game.mid);
  dom.refQuote.textContent = `${game.refBid.toFixed(2)} / ${game.refAsk.toFixed(2)}`;
  dom.atmVol.textContent = `${(vol * 100).toFixed(1)}%`;
  dom.timeValue.textContent = `${game.time}s`;

  dom.deltaValue.textContent = formatNumber(game.greeks.delta, 1);
  dom.gammaValue.textContent = formatNumber(game.greeks.gamma, 1);
  dom.vegaValue.textContent = formatNumber(game.greeks.vega, 1);
  dom.thetaValue.textContent = formatNumber(game.greeks.theta, 1);

  dom.totalPnl.textContent = formatNumber(total, 2);
  dom.pnlSpread.textContent = formatNumber(game.pnl.spread, 2);
  dom.pnlDir.textContent = formatNumber(game.pnl.dir, 2);
  dom.pnlVol.textContent = formatNumber(game.pnl.vol, 2);
  dom.pnlTheta.textContent = formatNumber(game.pnl.theta, 2);
  dom.scorePill.textContent = `Score: ${formatNumber(game.score, 0)}`;
  dom.objectivePill.textContent = `Objectives: ${game.objectives.completed}/2`;
  dom.optionsModePill.textContent = game.optionsMmEnabled ? "MM" : "Trade";
  dom.optionWidthInput.disabled = !game.optionsMmEnabled;
  dom.optionSkewInput.disabled = !game.optionsMmEnabled;
  dom.expirySelect.disabled = !game.optionsMmEnabled;
  dom.optionWidthValue.textContent = dom.optionWidthInput.value;
  dom.optionSkewValue.textContent = dom.optionSkewInput.value;

  dom.toxicRate.textContent = `${(game.diagnostics.toxicRate * 100).toFixed(1)}%`;
  dom.selectionScore.textContent = formatNumber(game.diagnostics.selectionScore, 3);
  dom.runOverRate.textContent = `${(game.diagnostics.runOverRate * 100).toFixed(1)}%`;
  dom.adverseMove.textContent = formatNumber(game.diagnostics.adverseMove, 3);
  dom.transitionRow.textContent = formatTransitionRow(game.scenario.transition_matrix, game.regime.name);

  drawChart();
}

function tick() {
  const prevGreeks = { ...game.greeks };
  const prevMid = game.mid;
  const prevVol = clamp(game.baseVol + game.volShift, 0.05, 1.0);

  updateMarket();

  const playerQuote = computePlayerQuote();
  const orders = sampleOrderFlow();
  processFills(playerQuote, orders);
  if (game.optionsMmEnabled) {
    const optionOrders = sampleOptionOrders();
    processOptionFills(optionOrders);
  }

  computeGreeks();
  updatePnlComponents(prevGreeks, prevVol, prevMid);
  updateFillDiagnostics();
  checkLimits();
  updateObjectives(playerQuote);
  scoreGame();

  if (game.time >= game.scenario.duration_seconds) {
    stopGame();
    logEvent("Scenario complete");
  }

  if (game.optionsMmEnabled || game.time % 5 === 0) {
    renderOptionsTable();
  }

  game.time += TICK_DT;
  dom.eventPill.textContent = game.eventsTriggered.size ? "Event Active" : "No event";
  render();
}

function startGame() {
  if (game.running) return;
  game.running = true;
  game.timer = setInterval(tick, TICK_MS);
}

function stopGame() {
  game.running = false;
  clearInterval(game.timer);
  game.timer = null;
}

function resetGame() {
  stopGame();
  dom.eventLog.innerHTML = "";
  initScenario(game.scenario);
  render();
}

function setup() {
  SCENARIOS.forEach((scenario) => {
    const option = document.createElement("option");
    option.value = scenario.id;
    option.textContent = scenario.name;
    dom.scenarioSelect.appendChild(option);
  });

  dom.scenarioSelect.value = game.scenario.id;

  dom.scenarioSelect.addEventListener("change", (event) => {
    const scenario = SCENARIOS.find((item) => item.id === event.target.value);
    if (scenario) {
      initScenario(scenario);
      render();
    }
  });

  dom.startBtn.addEventListener("click", startGame);
  dom.pauseBtn.addEventListener("click", stopGame);
  dom.resetBtn.addEventListener("click", resetGame);
  dom.buySpotBtn.addEventListener("click", () => tradeSpot("buy", Number(dom.sizeInput.value)));
  dom.sellSpotBtn.addEventListener("click", () => tradeSpot("sell", Number(dom.sizeInput.value)));
  dom.hedgeBtn.addEventListener("click", () => {
    const adjust = Math.round(game.greeks.delta);
    if (adjust !== 0) {
      tradeSpot(adjust > 0 ? "sell" : "buy", Math.abs(adjust));
      computeGreeks();
      render();
    }
  });

  [dom.spreadInput, dom.skewInput, dom.sizeInput].forEach((input) => {
    input.addEventListener("input", render);
  });

  dom.optionsMmToggle.addEventListener("change", (event) => {
    game.optionsMmEnabled = event.target.checked;
    game.objectives.deltaHold = 0;
    game.objectives.spreadHold = 0;
    game.objectives.quoteHold = 0;
    game.objectives.vegaHold = 0;
    game.objectives.completed = 0;
    logEvent(`Options mode: ${game.optionsMmEnabled ? "MM" : "Trade"}`);
    renderOptionsTable();
    render();
  });

  dom.optionWidthInput.addEventListener("input", () => {
    updateOptionQuoteConfigFromControls();
    renderOptionsTable();
    render();
  });

  dom.optionSkewInput.addEventListener("input", () => {
    updateOptionQuoteConfigFromControls();
    renderOptionsTable();
    render();
  });

  dom.expirySelect.addEventListener("change", () => {
    syncOptionControls();
    renderOptionsTable();
    render();
  });

  initScenario(game.scenario);
  render();
}

setup();
