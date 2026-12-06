import { eUp } from './electronics.js';

export const LED_SLOPE = 0.08;
export const LED_REF_I = 0.02;

export function ledCurrent(v, vf) {
  return LED_REF_I * Math.exp((v - vf) / LED_SLOPE);
}

export function solveLed(vs, vf, R) {
  let lo = 0;
  let hi = vs;
  for (let k = 0; k < 80; k++) {
    const mid = (lo + hi) / 2;
    if (ledCurrent(mid, vf) > (vs - mid) / R) hi = mid;
    else lo = mid;
  }
  const v = (lo + hi) / 2;
  return { v, i: (vs - v) / R };
}

export function calcLedCircuit(vs, vfNom, targetA, dvf = 0, noResistor = false) {
  const targetVf = vfNom + LED_SLOPE * Math.log(targetA / LED_REF_I);
  const headroom = vs - targetVf;
  const R = noResistor ? 0.5 : headroom / targetA;
  const Rstd = noResistor ? 0.5 : eUp(R);
  const opNom = solveLed(vs, vfNom, Rstd);
  const op = solveLed(vs, vfNom + dvf, Rstd);
  return { headroom, R, Rstd, opNom, op, Pr: op.i * op.i * Rstd };
}

export function calcDivider(vin, r1, r2, rl = 0) {
  const r2e = rl ? (r2 * rl) / (r2 + rl) : r2;
  const vu = (vin * r2) / (r1 + r2);
  const vl = (vin * r2e) / (r1 + r2e);
  const current = vin / (r1 + r2e);
  const drop = vu > 0 ? (vu - vl) / vu : 0;
  return { r2e, vu, vl, current, drop };
}

export function calcRegulators(vin, vout, currentA, dropout, buckEff = 0.88) {
  const pout = vout * currentA;
  const ldoOk = vin >= vout + dropout;
  const ldoVout = ldoOk ? vout : Math.max(0, vin - dropout);
  const ldoHeat = Math.max(0, (vin - ldoVout) * currentA);
  const ldoUseful = ldoVout * currentA;
  const ldoTj = 25 + ldoHeat * 90;
  const buckOk = vin >= vout + 1;
  const buckIn = pout / buckEff;
  const buckHeat = buckIn - pout;
  const buckCurrent = buckIn / vin;
  return { pout, ldoOk, ldoVout, ldoHeat, ldoUseful, ldoTj, buckOk, buckIn, buckHeat, buckCurrent };
}

export const LED_TYPES = {
  ws2812: { v: 5, mA: 60, typ: 0.35, name: 'WS2812B' },
  sk6812: { v: 5, mA: 80, typ: 0.35, name: 'SK6812 RGBW' },
  ws2815: { v: 12, mA: 15, typ: 0.85, name: 'WS2815' },
};

const PSU_SIZES = {
  5: [2, 3, 4, 6, 8, 10, 12, 20, 30, 40, 60, 70],
  12: [1, 2, 3, 5, 8, 10, 12.5, 16.5, 20, 29, 33],
};

const WIRE_GAUGES = [
  [3, '20 AWG · 0.5 mm²'],
  [5, '18 AWG · 0.75 mm²'],
  [8, '16 AWG · 1.5 mm²'],
  [13, '14 AWG · 2.5 mm²'],
  [20, '12 AWG · 4 mm²'],
  [Infinity, 'split into several feeds'],
];

export function calcBudget(typeKey, count, brightnessFrac, isTypical, singleFeed = false) {
  const T = LED_TYPES[typeKey];
  const modeFactor = isTypical ? T.typ : 1;
  const Iled = ((count * T.mA) / 1000) * brightnessFrac * modeFactor;
  const Iesp = 1 / T.v;
  const I = Iled + Iesp;
  const P = I * T.v;
  const need = I * 1.2;
  const psu = PSU_SIZES[T.v].find(a => a >= need) ?? null;
  const wire = WIRE_GAUGES.find(w => I <= w[0])[1];
  const FEED_A = 4.5;
  const recPoints = Iled <= FEED_A ? 1 : Math.ceil(Iled / (2 * FEED_A)) + 1;
  const points = singleFeed ? 1 : recPoints;
  const halfSegs = points === 1 ? 1 : 2 * (points - 1);
  const perEnd = Iled / halfSegs;
  const every = points === 1 ? count : Math.ceil(count / (points - 1));
  const rPerLed = 0.0022;
  const segLeds = count / halfSegs;
  const maxDrop = 0.5 * perEnd * (segLeds * rPerLed);
  const vMin = Math.max(T.v * 0.45, T.v - maxDrop);
  return { T, Iled, Iesp, I, P, need, psu, wire, recPoints, points, halfSegs, perEnd, every, maxDrop, vMin };
}
