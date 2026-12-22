import {
  formatCard,
  isRedSuit,
  resultLabel,
} from '../../../entities/blackjack';
import type { BlackjackCard, BlackjackRound } from '../../../shared/api';
import { Button } from '../../../shared/ui/button';
import './BlackjackTable.css';

type BlackjackTableProps = {
  loggedIn: boolean;
  round: BlackjackRound | null;
  bet: number;
  minBet: number;
  maxBet: number;
  pending: boolean;
  error: string | null;
  onBetChange: (bet: number) => void;
  onStart: () => void;
  onHit: () => void;
  onStand: () => void;
};

function CardView({ card }: { card: BlackjackCard }) {
  return (
    <span
      className={
        isRedSuit(card.suit) ? 'bj-card bj-card--red' : 'bj-card'
      }
    >
      {formatCard(card)}
    </span>
  );
}

function HiddenCard() {
  return (
    <span className="bj-card bj-card--hidden" aria-label="Скрытая карта дилера">
      ░
    </span>
  );
}

export function BlackjackTable({
  loggedIn,
  round,
  bet,
  minBet,
  maxBet,
  pending,
  error,
  onBetChange,
  onStart,
  onHit,
  onStand,
}: BlackjackTableProps) {
  const playing = round?.status === 'player_turn';
  const canBet = loggedIn && !playing && !pending;

  return (
    <section className="bj-table">
      <div className="bj-table__head">
        <p className="bj-table__kicker">play money · против дилера</p>
        <h1>Блэкджек</h1>
        <p>
          Одна колода, Hit и Stand. Дилер останавливается на 17, включая soft 17.
          Ставка от {minBet} до {maxBet} фишек.
        </p>
      </div>

      {!loggedIn && (
        <p className="bj-table__hint" role="status">
          Чтобы играть, нажмите «Войти» и получите демо-счёт.
        </p>
      )}

      {error && (
        <p className="bj-table__error" role="alert">
          {error}
        </p>
      )}

      <div className="bj-table__felt">
        <div className="bj-hand">
          <div className="bj-hand__meta">
            <h2>Дилер</h2>
            <p>{round ? `Счёт: ${round.dealerScore}` : 'Счёт: —'}</p>
          </div>
          <div className="bj-hand__cards">
            {round?.dealerCards.map((card, index) => (
              <CardView key={`${card.rank}${card.suit}${index}`} card={card} />
            ))}
            {round?.dealerHoleHidden && <HiddenCard />}
            {!round && <p className="bj-hand__empty">Карты появятся после ставки</p>}
          </div>
        </div>

        <div className="bj-hand">
          <div className="bj-hand__meta">
            <h2>Игрок</h2>
            <p>{round ? `Счёт: ${round.playerScore}` : 'Счёт: —'}</p>
          </div>
          <div className="bj-hand__cards">
            {round?.playerCards.map((card, index) => (
              <CardView key={`${card.rank}${card.suit}${index}`} card={card} />
            ))}
            {!round && <p className="bj-hand__empty">Сделайте ставку, чтобы начать раунд</p>}
          </div>
        </div>
      </div>

      {round?.status === 'finished' && round.result && (
        <p className="bj-table__result" role="status">
          {resultLabel(round.result)}
          {round.payout > 0 ? ` · +${round.payout}` : ''}
        </p>
      )}

      <div className="bj-table__controls">
        <label className="bj-bet">
          Ставка
          <input
            type="number"
            min={minBet}
            max={maxBet}
            step={1}
            value={bet}
            disabled={!canBet}
            onChange={(event) => onBetChange(Number(event.target.value))}
          />
        </label>
        <Button onClick={onStart} disabled={!canBet}>
          {pending ? 'Подождите…' : 'Раздать'}
        </Button>
        <Button onClick={onHit} disabled={!playing || pending} variant="ghost">
          Hit
        </Button>
        <Button onClick={onStand} disabled={!playing || pending} variant="ghost">
          Stand
        </Button>
      </div>
    </section>
  );
}
