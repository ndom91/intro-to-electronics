import { describe, expect, it } from 'vitest';
import { E12, e12Range, eDown, eUp, si } from '../src/lib/electronics.js';
import { calcBudget, calcDivider, calcLedCircuit, calcRegulators } from '../src/lib/models.js';
import { makeMap, pathFrom, ticks, zig, zigH } from '../src/lib/svg.js';
import { QUIZZES } from '../src/data/quizzes.js';

describe('SI formatting', () => {
  it('formats common electronics ranges cleanly', () => {
    expect(si(0, 'A')).toBe('0 A');
    expect(si(0.00033, 'A')).toBe('330 µA');
    expect(si(0.005, 'A')).toBe('5 mA');
    expect(si(4700, 'Ω')).toBe('4.7 kΩ');
    expect(si(1e-7, 'F')).toBe('100 nF');
    expect(si(Infinity, 'Ω')).toBe('∞ Ω');
  });
});

describe('E12 resistor series', () => {
  it('contains 12 values per decade', () => {
    expect(E12).toHaveLength(12);
    expect(e12Range(10, 82)).toHaveLength(12);
  });

  it('rounds up and down safely', () => {
    expect(eUp(300)).toBe(330);
    expect(eUp(600)).toBe(680);
    expect(eUp(470)).toBe(470);
    expect(eDown(650)).toBe(560);
    expect(eDown(433)).toBe(390);
  });
});

describe('Circuit physics models', () => {
  it('solves LED operating points and demonstrates low-headroom sensitivity', () => {
    const red5v = calcLedCircuit(5, 2.0, 0.01, -0.15, false);
    const white3v3 = calcLedCircuit(3.3, 3.1, 0.01, -0.15, false);
    const redDeltaPct = Math.abs(red5v.op.i - red5v.opNom.i) / red5v.opNom.i;
    const whiteDeltaPct = Math.abs(white3v3.op.i - white3v3.opNom.i) / white3v3.opNom.i;
    expect(red5v.Rstd).toBe(330);
    expect(redDeltaPct).toBeLessThan(0.08);
    expect(whiteDeltaPct).toBeGreaterThan(0.35);
  });

  it('computes unloaded and loaded voltage dividers accurately', () => {
    const battery = calcDivider(14.4, 100000, 18000, 0);
    expect(battery.vu).toBeCloseTo(2.197, 2);

    const loaded = calcDivider(12, 47000, 10000, 1000);
    expect(loaded.vu).toBeCloseTo(2.105, 2);
    expect(loaded.vl).toBeCloseTo(0.228, 2);
  });

  it('computes LDO heat vs buck input current accurately', () => {
    const ldo = calcRegulators(12, 3.3, 0.3, 1.2);
    expect(ldo.ldoOk).toBe(true);
    expect(ldo.ldoHeat).toBeCloseTo(2.61, 2);

    const buck = calcRegulators(12, 5, 2, 1.2, 0.9);
    expect(buck.buckOk).toBe(true);
    expect(buck.buckCurrent).toBeCloseTo(0.926, 2);
  });

  it('sizes WLED power budgets, injection points, and WS2815 typical draw correctly', () => {
    const shortStrip = calcBudget('ws2812', 10, 1, false, false);
    expect(shortStrip.points).toBe(1);

    const full300 = calcBudget('ws2812', 300, 1, false, false);
    expect(full300.Iled).toBeCloseTo(18, 2);
    expect(full300.points).toBe(3);

    const ws2815Typ = calcBudget('ws2815', 300, 1, true, false);
    expect(ws2815Typ.Iled).toBeCloseTo(3.825, 2);
    expect(ws2815Typ.points).toBe(1);
  });
});

describe('SVG helpers', () => {
  it('maps data coordinates to SVG coordinates', () => {
    const m = makeMap({ x: 50, y: 10, w: 200, h: 100 }, [0, 10], [0, 5]);
    expect(m.x(0)).toBe(50);
    expect(m.x(10)).toBe(250);
    expect(m.y(0)).toBe(110);
    expect(m.y(5)).toBe(10);
    expect(pathFrom(m, [[0, 0], [10, 5]])).toBe('M50.0,110.0L250.0,10.0');
  });

  it('generates clean ticks and resistor paths', () => {
    expect(ticks(0, 10, 2.5)).toEqual([0, 2.5, 5, 7.5, 10]);
    expect(zig(100, 30, 115)).toMatch(/^M100,30 /);
    expect(zigH(50, 20, 100)).toMatch(/^M20,50 /);
  });
});

describe('Quiz bank integrity', () => {
  it('has valid answer indices, explanations, and hints across all 5 chapters', () => {
    expect(Object.keys(QUIZZES)).toEqual(['basics', 'resistors', 'power', 'transistors', 'perfboard']);
    for (const [chapter, questions] of Object.entries(QUIZZES)) {
      expect(questions.length, chapter).toBeGreaterThanOrEqual(5);
      for (const q of questions) {
        expect(q.o.length).toBeGreaterThanOrEqual(3);
        expect(q.a).toBeGreaterThanOrEqual(0);
        expect(q.a).toBeLessThan(q.o.length);
        expect(q.e.length).toBeGreaterThan(10);
        expect(q.h.length).toBeGreaterThan(5);
      }
    }
  });
});
