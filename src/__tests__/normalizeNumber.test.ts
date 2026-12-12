import { BigNumber } from 'bignumber.js';
import normalizeNumber from '../utils/normalizeNumber.js';

describe('normalizeNumber', () => {
  test.each([
    ['1000', 1000000000000000000000n],
    ['1000000', 1000000000000000000000000n],
    ['1e3', 1000000000000000000000n],
    ['0', 0n],
    ['1.5', 1500000000000000000n],
  ] as const)('normalizes %s with 18 decimals', (input, expected) => {
    expect(normalizeNumber(input, 18, BigNumber.ROUND_DOWN)).toBe(expected);
  });

  test('preserves rounding modes', () => {
    expect(normalizeNumber('1.239', 2, BigNumber.ROUND_DOWN)).toBe(123n);
    expect(normalizeNumber('1.239', 2, BigNumber.ROUND_UP)).toBe(124n);
    expect(normalizeNumber('-1.239', 2, BigNumber.ROUND_FLOOR)).toBe(-124n);
  });

  test('rejects invalid amounts and noninteger precision', () => {
    expect(() => normalizeNumber('NaN', 18, BigNumber.ROUND_DOWN)).toThrow();
    expect(() => normalizeNumber('Infinity', 18, BigNumber.ROUND_DOWN)).toThrow();
    expect(() => normalizeNumber('1', 1.5, BigNumber.ROUND_DOWN)).toThrow();
  });
});
