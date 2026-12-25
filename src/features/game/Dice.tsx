import { useState } from 'react';
import { t } from '../../content/zh-HK';
import { rollDice, seatFromDice } from '../../domain/mahjong/dice';
import type { Seat } from '../../domain/mahjong/types';
import { SheetHead } from './Sheet';
import { useSheet } from './useSheet';

const d = t.game.dice;

/** 骰面點位（3×3 格，0–8）。 */
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const CELLS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

/** 三粒骰＋總數（開局及牌桌共用）。 */
export function DiceFaces({ values }: { values: readonly number[] }) {
  const total = values.reduce((a, b) => a + b, 0);
  // 每次擲骰換 key，令 CSS 翻滾動畫重播（點數相同都會）。
  const [rolled, setRolled] = useState({ values, count: 0 });
  if (rolled.values !== values) setRolled({ values, count: rolled.count + 1 });
  return (
    <div className="dice-result">
      <div
        key={rolled.count}
        className="dice-row"
        role="img"
        aria-label={d.dice(values.join('、'))}
      >
        {values
          // 骰嘅位置固定（第 1、2、3 粒），以位置做 id。
          .map((value, position) => ({ position, value }))
          .map((die) => (
            <span key={die.position} className="die">
              {CELLS.map((cell) => (
                <span key={cell} className={PIPS[die.value]?.includes(cell) ? 'pip on' : 'pip'} />
              ))}
            </span>
          ))}
      </div>
      <strong>{d.total(total)}</strong>
    </div>
  );
}

/** 牌桌擲骰：由莊家數起，顯示開門位置及摸牌步驟；唔改任何狀態、唔儲存。 */
export function DiceSheet({
  dealer,
  variant,
  player,
  onClose,
}: {
  dealer: Seat;
  variant: 'hk' | 'tw';
  /** 座位 → 目前風位及玩家名稱。 */
  player: (seat: Seat) => { wind: string; name: string };
  onClose: () => void;
}) {
  const [values, setValues] = useState(() => rollDice());
  const sheet = useSheet(onClose);
  const total = values.reduce((a, b) => a + b, 0);
  const seat = seatFromDice(total, dealer);
  const { wind, name } = player(seat);
  return (
    <dialog ref={sheet.ref} className="sheet" aria-label={d.roll} onClose={sheet.onClose}>
      <div className="sheet-body dice-sheet">
        <SheetHead title={d.roll} onClose={sheet.close} />
        <DiceFaces values={values} />
        <p className="dice-opens" aria-live="polite">
          <strong>{d.opens(name)}</strong>
          <span className="muted">{d.seat(wind, seat === dealer)}</span>
        </p>
        <div className="card dice-how">
          <strong>{d.howTitle}</strong>
          <ol>
            <li>{d.howBreak(name, total)}</li>
            {d.how[variant].map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
        <button type="button" className="btn primary" onClick={() => setValues(rollDice())}>
          {d.again}
        </button>
      </div>
    </dialog>
  );
}
