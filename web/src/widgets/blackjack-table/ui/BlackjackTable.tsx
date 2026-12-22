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
  onDouble: () => void;
  onSplit: () => void;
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
  onDouble,
  onSplit,
}: BlackjackTableProps) {
  const playing = round?.status === 'player_turn';
  const canBet = loggedIn && !playing && !pending;
  const hands = round?.hands ?? [];

  return (
    <section className="bj-table">
      <div className="bj-table__head">
        <p className="bj-table__kicker">play money · против дилера</p>
        <h1>Блэкджек</h1>
        <p>
          Одна колода, Hit, Stand, Double и Split. Дилер останавливается на 17,
          включая soft 17. Ставка от {minBet} до {maxBet} фишек. Split только
          для двух карт одного ранга, без повторного split и без double после
          split. Тузы после split получают по одной карте.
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

        {hands.length > 1 ? (
          hands.map((hand, index) => (
            <div
              key={`hand-${index}`}
              className={
                playing && round?.activeHandIndex === index
                  ? 'bj-hand bj-hand--active'
                  : 'bj-hand'
              }
            >
              <div className="bj-hand__meta">
                <h2>Рука {index + 1}</h2>
                <p>
                  Счёт: {hand.score} · ставка {hand.bet}
                </p>
              </div>
              <div className="bj-hand__cards">
                {hand.cards.map((card, cardIndex) => (
                  <CardView
                    key={`${card.rank}${card.suit}${cardIndex}`}
                    card={card}
                  />
                ))}
              </div>
              {round?.status === 'finished' && hand.result && (
                <p className="bj-hand__empty">
                  {resultLabel(hand.result)}
                  {hand.payout > 0 ? ` · +${hand.payout}` : ''}
                </p>
              )}
            </div>
          ))
        ) : (
          <div className="bj-hand">
            <div className="bj-hand__meta">
              <h2>Игрок</h2>
              <p>{round ? `Счёт: ${round.playerScore}` : 'Счёт: —'}</p>
            </div>
            <div className="bj-hand__cards">
              {round?.playerCards.map((card, index) => (
                <CardView key={`${card.rank}${card.suit}${index}`} card={card} />
              ))}
              {!round && (
                <p className="bj-hand__empty">Сделайте ставку, чтобы начать раунд</p>
              )}
            </div>
          </div>
        )}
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
        <Button
          onClick={onHit}
          disabled={!round?.canHit || pending}
          variant="ghost"
        >
          Hit
        </Button>
        <Button
          onClick={onStand}
          disabled={!round?.canStand || pending}
          variant="ghost"
        >
          Stand
        </Button>
        {round?.canDouble && (
          <Button onClick={onDouble} disabled={pending} variant="ghost">
            Double
          </Button>
        )}
        {round?.canSplit && (
          <Button onClick={onSplit} disabled={pending} variant="ghost">
            Split
          </Button>
        )}
      </div>
    </section>
  );
}
