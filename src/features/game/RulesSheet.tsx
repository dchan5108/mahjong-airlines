import { useState } from 'react';
import { t } from '../../content/zh-HK';
import { repo } from '../../data/repo';
import type { Game, GameRules } from '../../domain/mahjong/game';
import { RulesForm } from './RulesForm';
import { draftFromRules, draftToRules } from './rulesDraft';
import { SheetHead } from './Sheet';
import { useSheet } from './useSheet';

const rc = t.game.rulesChange;

/** 牌局中途改規則：下一局起生效；玩法及貨幣鎖定。 */
export function RulesSheet({
  game,
  rules,
  onClose,
}: {
  game: Game;
  /** 目前生效的規則。 */
  rules: GameRules;
  onClose: () => void;
}) {
  const [initial] = useState(() => draftFromRules(rules));
  const [draft, setDraft] = useState(initial);
  const [saving, setSaving] = useState(false);
  const sheet = useSheet(onClose);
  const next = draftToRules(draft);
  // 冇改動就唔記錄。
  const changed = JSON.stringify(next) !== JSON.stringify(draftToRules(initial));

  const apply = async () => {
    if (!next || saving) return;
    setSaving(true);
    const saved = await repo.addRound(game.id, { kind: 'rules', rules: next });
    if (saved.ok) sheet.close();
    else setSaving(false);
  };

  return (
    <dialog ref={sheet.ref} className="sheet" aria-label={rc.title} onClose={sheet.onClose}>
      <div className="sheet-body game-ui">
        <SheetHead title={rc.title} onClose={sheet.close} />
        <p className="muted game-detail">{rc.note}</p>
        <RulesForm
          draft={draft}
          onChange={setDraft}
          gameOptions
          showVariant={false}
          showCurrency={false}
        />
        {!next && <p className="error">{t.game.rulesInvalid}</p>}
        <button
          type="button"
          className="btn primary"
          disabled={!next || !changed || saving}
          onClick={apply}
        >
          {rc.apply}
        </button>
      </div>
    </dialog>
  );
}
