import { describe, expect, it } from 'vitest';
import { E12, e12Range, eDown, eUp, si } from '../src/lib/electronics.js';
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
