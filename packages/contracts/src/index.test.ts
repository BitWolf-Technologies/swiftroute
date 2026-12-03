import { describe, it, expect } from 'vitest';
import { deliverySchema, quoteFee, transitions } from './index.js';
describe('delivery contracts', () => {
  it('keeps quotes in integer minor currency units', () => {
    for (const size of ['small', 'medium', 'large'])
      for (const priority of ['standard', 'express'])
        expect(Number.isInteger(quoteFee(size, priority))).toBe(true);
    expect(quoteFee('large', 'express')).toBe(1700);
  });
  it('rejects oversized packages and incomplete addresses', () => {
    expect(
      deliverySchema.safeParse({
        pickup: {},
        destination: {},
        package: { weightKg: 31 },
        priority: 'standard',
      }).success,
    ).toBe(false);
  });
  it('makes delivered and cancelled states terminal', () => {
    expect(transitions.delivered).toEqual([]);
    expect(transitions.cancelled).toEqual([]);
    expect(transitions.requested).not.toContain('delivered');
  });
});
