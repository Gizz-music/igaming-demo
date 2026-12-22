import { spinResultLabel, symbolLabel } from '../../../entities/slots';
import type { SlotsSpin } from '../../../shared/api';
import { Button } from '../../../shared/ui/button';
import './SlotsMachine.css';

type SlotsMachineProps = {
  loggedIn: boolean;
  spin: SlotsSpin | null;
  bet: number;
  minBet: number;
  maxBet: number;
  pending: boolean;
  error: string | null;
  onBetChange: (bet: number) => void;
  onSpin: () => void;
};

export function SlotsMachine({
  loggedIn,
  spin,
  bet,
  minBet,
  maxBet,
  pending,
  error,
  onBetChange,
  onSpin,
}: SlotsMachineProps) {
  const canSpin = loggedIn && !pending;

  return (
    <section className="slots-machine">
      <div className="slots-machine__head">
        <p className="slots-machine__kicker">play money · 3 барабана</p>
        <h1>Слоты</h1>
        <p>
          Сервер крутит барабаны и считает выплату. Три одинаковых платят по
          таблице, два одинаковых возвращают ставку. Ставка от {minBet} до{' '}
          {maxBet} фишек.
        </p>
      </div>

      {!loggedIn && (
        <p className="slots-machine__hint" role="status">
          Чтобы играть, нажмите «Войти» и получите демо-счёт.
        </p>
      )}

      {error && (
        <p className="slots-machine__error" role="alert">
          {error}
        </p>
      )}

      <div className="slots-machine__reels" aria-live="polite">
        {(spin?.reels ?? [null, null, null]).map((symbol, index) => (
          <div key={`reel-${index}`} className="slots-reel">
            {symbol ? symbolLabel(symbol) : '—'}
          </div>
        ))}
      </div>

      {spin && (
        <p className="slots-machine__result" role="status">
          {spinResultLabel(spin.result)}
          {spin.payout > 0 ? ` · +${spin.payout}` : ''}
        </p>
      )}

      <div className="slots-machine__controls">
        <label className="slots-bet">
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
