import { describe, expect, it } from 'vitest';
import { PLAN_FEATURES } from './planFeatures';

describe('PLAN_FEATURES', () => {
  it('gates offline mode to gold and above', () => {
    expect(PLAN_FEATURES.silver.offlineMode).toBe(false);
    expect(PLAN_FEATURES.gold.offlineMode).toBe(true);
    expect(PLAN_FEATURES.platinum.offlineMode).toBe(true);
  });

  it('limits api access to platinum', () => {
    expect(PLAN_FEATURES.silver.apiAccess).toBe(false);
    expect(PLAN_FEATURES.gold.apiAccess).toBe(false);
    expect(PLAN_FEATURES.platinum.apiAccess).toBe(true);
  });

  it('escalates branch limits by tier', () => {
    expect(PLAN_FEATURES.silver.branches).toBe(1);
    expect(PLAN_FEATURES.gold.branches).toBe(5);
    expect(PLAN_FEATURES.platinum.branches).toBe(Infinity);
  });
});
