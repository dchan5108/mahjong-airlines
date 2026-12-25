import { FALSE_WIN_DEALER_DEFAULT } from '../../config/mahjong/falseWin';
import { t } from '../../content/zh-HK';
import type { GameRules } from '../../domain/mahjong/game';
import { formatMinor, minorToInput } from '../../domain/mahjong/money';
import { twDefaultFalseWinTai } from '../../domain/mahjong/tw';

const g = t.game;

/** 例如「香港·五一·半辣上·全銃·3–10番·HKD」、「台灣·100/20·TWD」。 */
export function rulesSummary(rules: GameRules): string {
  if (rules.variant === 'hk') {
    const h = rules.hk;
    return [
      g.variantShort.hk,
      g.stakes[rules.stake],
      g.scale[h.scale],
      g.pay[h.pay],
      `${h.minFan}–${h.capFan}${g.unit}`,
      rules.currency,
    ].join('·');
  }
  const fmt = (m: number) => minorToInput(m, rules.currency);
  return [
    g.variantShort.tw,
    `${fmt(rules.tw.baseMinor)}/${fmt(rules.tw.perTaiMinor)}`,
    rules.currency,
  ].join('·');
}

/** 全部可改嘅設定（名稱 → 顯示值），用嚟列出改咗乜。 */
function ruleItems(rules: GameRules): [string, string][] {
  const money = (m: number) => formatMinor(m, rules.currency);
  const falseWin: [string, string] = [
    g.falseWin.dealerLabel,
    g.falseWin.dealer[rules.falseWinDealer ?? FALSE_WIN_DEALER_DEFAULT],
  ];
  if (rules.variant === 'tw') {
    const w = rules.tw;
    return [
      [g.twCustomBase, money(w.baseMinor)],
      [g.twCustomPerTai, money(w.perTaiMinor)],
      [g.twCap, w.capTai ? String(w.capTai) : g.twCapNone],
      [g.falseWin.twTai, String(w.falseWinTai ?? twDefaultFalseWinTai(w.capTai))],
      falseWin,
    ];
  }
  const h = rules.hk;
  const stake = g.stakes[rules.stake];
  return [
    [g.stake, rules.stake === 'custom' ? `${stake} ${money(h.unitMinor)}` : stake],
    [g.scale.label, g.scale[h.scale]],
    [g.pay.label, g.pay[h.pay]],
    [g.minFan, String(h.minFan)],
    [g.capFan, String(h.capFan)],
    [g.multiWin.label, h.multiWin ? g.multiWin.multi : g.multiWin.cut],
    [g.drawKeep.label, h.drawKeepsDealer ? g.drawKeep.keep : g.drawKeep.pass],
    [g.dealerBonus.label, h.dealerBonusFan ? g.dealerBonus.on : g.dealerBonus.off],
    falseWin,
  ];
}

/** 例如「起糊 3→1、流局 連莊→過莊」。玩法及貨幣唔可以中途改。 */
export function rulesChanges(prev: GameRules, next: GameRules): string {
  const before = ruleItems(prev);
  return ruleItems(next)
    .flatMap(([label, value], i) => {
      const old = before[i]?.[1];
      return old === value ? [] : [`${label} ${old}→${value}`];
    })
    .join('、');
}

export const windName = (index: number): string => g.winds[index] ?? '';
