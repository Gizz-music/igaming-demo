import {
  MAX_POCKET,
  MIN_POCKET,
  betKindLabel,
  placedBetLabel,
  pocketColorLabel,
  spinResultLabel,
} from '../../../entities/roulette';
import type { RouletteBet, RouletteBetKind, RouletteSpin } from '../../../shared/api';
import { Button } from '../../../shared/ui/button';
import './RouletteTable.css';

const OUTSIDE_KINDS: RouletteBetKind[] = [
  'red',
  'black',
  'even',
  'odd',
  'low',
  'high',
];

const POCKETS = Array.from(
  { length: MAX_POCKET - MIN_POCKET + 1 },
  (_, index) => MIN_POCKET + index,
);

type RouletteTableProps = {
  loggedIn: boolean;
  spin: RouletteSpin | null;
  bet: number;
  placed: RouletteBet;
  minBet: number;
  maxBet: number;
  pending: boolean;
  error: string | null;
  onBetChange: (bet: number) => void;
  onKindChange: (kind: RouletteBetKind) => void;
  onNumberChange: (number: number) => void;
  onSpin: () => void;
};

export function RouletteTable({
  loggedIn,
  spin,
  bet,
  placed,
  minBet,
  maxBet,
  pending,
  error,
  onBetChange,
  onKindChange,
  onNumberChange,
  onSpin,
}: RouletteTableProps) {
  const canSpin = loggedIn && !pending;

  return (
    <section className="roulette-table">
      <div className="roulette-table__head">
        <p className="roulette-table__kicker">play money · европейское колесо</p>
        <h1>Рулетка</h1>
        <p>
          Одна ставка за спин. Число платит 35:1, красное, чёрное, чёт, нечет,
          1–18 и 19–36 платят 1:1. На зеро внешние ставки проигрывают. Ставка от{' '}
          {minBet} до {maxBet} фишек.
        </p>
      </div>

      {!loggedIn && (
        <p className="roulette-table__hint" role="status">
          Чтобы играть, нажмите «Войти» и получите демо-счёт.
        </p>
      )}

      {error && (
        <p className="roulette-table__error" role="alert">
          {error}
        </p>
      )}

      <div className="roulette-wheel" aria-live="polite">
        <p className="roulette-wheel__label">Выпало</p>
        {spin ? (
          <p
            className={`roulette-wheel__pocket roulette-wheel__pocket--${spin.color}`}
          >
            {spin.pocket}
            <span>{pocketColorLabel(spin.color)}</span>
          </p>
        ) : (
          <p className="roulette-wheel__pocket">—</p>
        )}
      </div>

      {spin && (
        <p
          className={
            spin.result === 'lose'
              ? 'roulette-table__result roulette-table__result--lose'
              : 'roulette-table__result'
          }
          role="status"
        >
          {placedBetLabel({ kind: spin.kind, number: spin.number })} ·{' '}
          {spinResultLabel(spin.result)}
          {spin.payout > 0 ? ` · +${spin.payout}` : ''}
        </p>
      )}

      <div className="roulette-bets">
        <p className="roulette-bets__current">
          Текущая ставка: {placedBetLabel(placed)}
        </p>
        <div className="roulette-outside">
          {OUTSIDE_KINDS.map((kind) => (
            <button
              key={kind}
              type="button"
              className={
                placed.kind === kind
                  ? 'roulette-chip roulette-chip--active'
                  : 'roulette-chip'
              }
              disabled={!canSpin}
              onClick={() => onKindChange(kind)}
            >
              {betKindLabel(kind)}
            </button>
          ))}
        </div>
        <div className="roulette-numbers" role="group" aria-label="Числа 0–36">
          {POCKETS.map((pocket) => (
            <button
              key={pocket}
              type="button"
              className={
                placed.kind === 'straight' && placed.number === pocket
                  ? 'roulette-number roulette-number--active'
                  : 'roulette-number'
              }
              disabled={!canSpin}
              onClick={() => onNumberChange(pocket)}
            >
              {pocket}
            </button>
          ))}
        </div>
      </div>

      <div className="roulette-table__controls">
        <label className="roulette-bet">
          Ставка
          <input
            type="number"
            min={minBet}
            max={maxBet}
            step={1}
            value={bet}
            disabled={!canSpin}
            onChange={(event) => onBetChange(Number(event.target.value))}
          />
        </label>
        <Button onClick={onSpin} disabled={!canSpin}>
          {pending ? 'Подождите…' : 'Крутить'}
        </Button>
      </div>
    </section>
  );
}
