import { describe, it, expect } from 'vitest';
import { evalExpr } from './eval.js';

describe('evalExpr', () => {
  it('should evaluate simple arithmetic expressions', () => {
    expect(evalExpr('2 + 3', {})).toBe(5);
    expect(evalExpr('10 - 4', {})).toBe(6);
    expect(evalExpr('3 * 4', {})).toBe(12);
    expect(evalExpr('15 / 3', {})).toBe(5);
  });

  it('should evaluate expressions with variables', () => {
    expect(evalExpr('area_m2 * 2', { area_m2: 10 })).toBe(20);
    expect(evalExpr('area_m2 + 5', { area_m2: 15 })).toBe(20);
    expect(evalExpr('area_m2 / 2', { area_m2: 20 })).toBe(10);
  });

  it('should handle complex expressions', () => {
    expect(evalExpr('(area_m2 + 5) * 2', { area_m2: 10 })).toBe(30);
    expect(evalExpr('area_m2 * 1.05', { area_m2: 100 })).toBe(105);
  });

  it('should handle Math.sqrt', () => {
    expect(evalExpr('Math.sqrt(area_m2)', { area_m2: 16 })).toBe(4);
    expect(evalExpr('Math.sqrt(area_m2) * 4', { area_m2: 25 })).toBe(20);
  });

  it('should default unknown variables to 0', () => {
    expect(evalExpr('unknown_var + 5', {})).toBe(5);
    expect(evalExpr('area_m2 + unknown_var', { area_m2: 10 })).toBe(10);
  });

  it('should throw error for unsafe expressions', () => {
    expect(() => evalExpr('process.exit()', {})).toThrow('Unsafe expression');
    expect(() => evalExpr('eval("malicious")', {})).toThrow('Unsafe expression');
  });

  it('should throw error for invalid expressions', () => {
    expect(() => evalExpr('invalid syntax', {})).toThrow('Failed to evaluate expression');
  });
});
