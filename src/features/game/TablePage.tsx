import { useRef, useState } from 'react';
import {
  DiceIcon,
  LogIcon,
  MoreIcon,
  PlusIcon,
  SettleIcon,
  SwapIcon,
  UndoIcon,
} from '../../components/icons';
import { SEAT_ANIMALS } from '../../config/mahjong/seats';
import { t } from '../../content/zh-HK';
import { repo } from '../../data/repo';
import {
  activeRules,
  circleWind,
  type Game,
  type GameState,
  isPlayedRound,
  replay,
  replaySteps,
  seatOf,
  seatWind,
  tableLayout,
} from '../../domain/mahjong/game';
import { formatMinor } from '../../domain/mahjong/money';
import type { Seat } from '../../domain/mahjong/types';
import { href } from '../../route';
import { DiceSheet } from './Dice';
import { FalseWinSheet } from './FalseWinSheet';
import { ToolButton, useGameTools } from './GameTools';
import { LogSheet } from './LogSheet';
import { type KeepChoice, NewGameSheet } from './NewGameSheet';
import { RulesSheet } from './RulesSheet';
import { draftFromRules } from './rulesDraft';
import { SwapSheet } from './SwapSheet';
import { rulesSummary, windName } from './summary';
import { WinSheet } from './WinSheet';

const g = t.game;
const tb = g.board;

function SeatCard({
  seat,
  game,
  state,
  delta,
  onPick,
}: {
  seat: Seat;
  game: Game;
  state: GameState;
  /** 上一局（食糊／流局）此玩家的收付。 */
  delta: number;
  onPick: (seat: Seat) => void;
}) {
  const player = state.playerAt[seat];
  const score = state.scores[player];
  const isDealer = state.dealer.dealer === seat;
  const wind = windName(seatWind(seat, state.dealer.dealer));
  const fmt = (minor: number) =>
    formatMinor(minor, game.rules.currency, { signed: true, symbol: false });
  return (
    <button
      type="button"
      className="seat"
      data-dealer={isDealer || undefined}
      aria-label={`${wind} ${game.players[player]}${isDealer ? ` ${tb.dealerTag}` : ''} ${fmt(score)}`}
      onClick={() => onPick(seat)}
    >
      <span className="seat-wind">{wind}</span>
      {isDealer && <span className="seat-dealer">{tb.dealerTag}</span>}
      <span className="seat-name">
        <span className="seat-animal">{SEAT_ANIMALS[seat]}</span>
        {game.players[player]}
        {game.me === player && <span className="seat-me">{g.setup.me}</span>}
      </span>
      <strong className={score > 0 ? 'win' : score < 0 ? 'loss' : undefined}>{fmt(score)}</strong>
      {/* 冇輸贏就留空位，避免牌卡跳動 */}
      <span className="seat-delta">{delta !== 0 && tb.lastDelta(fmt(delta))}</span>
      <span className="seat-action">{tb.winAction[game.rules.variant]}</span>
    </button>
  );
}

export function Table({ game, onNewGame }: { game: Game; onNewGame: (keep: KeepChoice) => void }) {
  const [winner, setWinner] = useState<Seat | null>(null);
  const [swapping, setSwapping] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [newGame, setNewGame] = useState(false);
  const [falseWin, setFalseWin] = useState(false);
  const [dice, setDice] = useState(false);
  const [editRules, setEditRules] = useState(false);
  const state = replay(game);
  const rules = activeRules(game.rules, state);
  const tools = useGameTools(draftFromRules(rules));
  /** 頂列「⋯」選單（popover，撳外面自動收埋）。 */
  const menuRef = useRef<HTMLDivElement>(null);
  const fromMenu = (action: () => void) => () => {
    menuRef.current?.hidePopover?.();
    action();
  };
  const steps = replaySteps(game);
  const layout = tableLayout(game.me === undefined ? undefined : seatOf(state, game.me));
  // 上一局收付 = 目前累計 − 該局之前累計（之後的換位不影響分數）。
  const lastIndex = game.rounds.findLastIndex(isPlayedRound);
  const beforeLast = steps[lastIndex]?.scores ?? state.scores;
  // 撤銷嘅係最後一項紀錄（可能唔係一局），字眼要講清楚。
  const lastKind = game.rounds.at(-1)?.kind;
  const [undoLabel, undoConfirm] =
    lastKind === 'rules'
      ? [tb.undoRules, tb.undoRulesConfirm]
      : lastKind === 'swap'
        ? [tb.undoSwap, tb.undoSwapConfirm]
        : [tb.undo, tb.undoConfirm];
  const card = (seat: Seat) => {
    const player = state.playerAt[seat];
    return (
      <SeatCard
        seat={seat}
        game={game}
        state={state}
        delta={state.scores[player] - beforeLast[player]}
        onPick={setWinner}
      />
    );
  };

  return (
    <main className="page game-ui game-table-page">
      <header className="table-bar">
        <div className="table-heading">
          <h1 className="table-title">{g.title}</h1>
          <button
            type="button"
            className="table-rules"
            title={g.rulesChange.title}
            onClick={() => setEditRules(true)}
          >
            <span className="table-pill">{rulesSummary(rules)}</span>
            <span className="table-rules-edit">{g.rulesChange.edit}</span>
          </button>
        </div>
        <button
          type="button"
          className="table-chip"
          aria-label={tb.more}
          popoverTarget="table-menu"
        >
          <MoreIcon />
        </button>
        <div id="table-menu" ref={menuRef} popover="auto" className="table-menu">
          <button
            type="button"
            disabled={!game.rounds.length}
            onClick={fromMenu(() => {
              if (confirm(undoConfirm)) void repo.undoLastRound(game.id);
            })}
          >
            <UndoIcon />
            {undoLabel}
          </button>
          <button type="button" onClick={fromMenu(() => setSwapping(true))}>
            <SwapIcon />
            {tb.swap}
          </button>
          <button type="button" onClick={fromMenu(() => setNewGame(true))}>
            <PlusIcon />
            {g.newGame.confirm}
          </button>
        </div>
      </header>

      <div className="felt-grid">
        <div className="felt-top">{card(layout.top)}</div>
        <div className="felt-left">{card(layout.left)}</div>
        <div className="felt-center">
          <strong>
            {g.circle(windName(circleWind(state)))}{' '}
            <span className="felt-round">{tb.round(state.roundNo)}</span>
            {state.dealer.streak > 0 && (
              <span className="felt-streak"> · {tb.streak(state.dealer.streak)}</span>
            )}
          </strong>
          <div className="felt-actions">
            <button
              type="button"
              className="table-chip felt-action"
              onClick={() => repo.addRound(game.id, { kind: 'draw' })}
            >
              {tb.draw}
            </button>
            <button
              type="button"
              className="table-chip felt-action"
              onClick={() => setFalseWin(true)}
            >
              {g.falseWin.name[game.rules.variant]}
            </button>
          </div>
          <button type="button" className="table-chip" onClick={() => setDice(true)}>
            <DiceIcon />
            {g.dice.roll}
          </button>
        </div>
        <div className="felt-right">{card(layout.right)}</div>
        <div className="felt-bottom">{card(layout.bottom)}</div>
      </div>

      <nav className="tool-row" aria-label={g.tools}>
        <ToolButton icon={<LogIcon />} label={tb.log} onClick={() => setShowLog(true)} />
        {tools.buttons.quick}
        {tools.buttons.reference}
        <ToolButton icon={<SettleIcon />} label={tb.settle} href={href('game/settle')} />
      </nav>

      {showLog && <LogSheet game={game} state={state} onClose={() => setShowLog(false)} />}
      {newGame && <NewGameSheet onConfirm={onNewGame} onClose={() => setNewGame(false)} />}
      {tools.sheet}
      {editRules && <RulesSheet game={game} rules={rules} onClose={() => setEditRules(false)} />}
      {falseWin && <FalseWinSheet game={game} state={state} onClose={() => setFalseWin(false)} />}
      {dice && (
        <DiceSheet
          dealer={state.dealer.dealer}
          playerName={(seat) => game.players[state.playerAt[seat]]}
          onClose={() => setDice(false)}
        />
      )}
      {swapping && <SwapSheet game={game} state={state} onClose={() => setSwapping(false)} />}
      {winner !== null && (
        <WinSheet game={game} state={state} winner={winner} onClose={() => setWinner(null)} />
      )}
    </main>
  );
}
