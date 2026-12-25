import { describe, expect, it } from 'vitest';
import { HK_DEFAULTS } from '../../config/mahjong/hk';
import type { GameRules } from '../../domain/mahjong/game';
import { DEFAULT_DRAFT, setCapFan } from './rulesDraft';
import { rulesChanges } from './summary';

const hk: GameRules = {
  variant: 'hk',
  currency: 'HKD',
  stake: 'custom',
  hk: { ...HK_DEFAULTS, unitMinor: 400 },
};

describe('rulesChanges', () => {
  it('lists only what changed, including settings the summary leaves out', () => {
    const next: GameRules = { ...hk, hk: { ...hk.hk, unitMinor: 800, drawKeepsDealer: false } };
    const text = rulesChanges(hk, next);
    expect(text).toContain('HK$4');
    expect(text).toContain('HK$8');
    expect(text).toContain('流局 連莊→過莊');
    expect(text).not.toContain('爆棚');
  });
});

describe('setCapFan', () => {
  it('keeps the custom stake fan within the cap', () => {
    const draft = { ...DEFAULT_DRAFT, minFan: 1, customFan: 3 };
    expect(setCapFan(draft, 2)).toMatchObject({ capFan: 2, customFan: 2 });
  });
});
