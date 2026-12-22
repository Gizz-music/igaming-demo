import { Button } from '../../../shared/ui/button';
import type { WalletHistoryItem } from '../../../shared/api';
import './WalletBoard.css';

const entryLabels: Record<WalletHistoryItem['entryType'], string> = {
  demo_grant: 'Стартовые фишки',
  demo_topup: 'Учебное пополнение',
  bet: 'Ставка',
  payout: 'Выплата',
};

type WalletBoardProps = {
  loggedIn: boolean;
  balance: number | null;
  history: WalletHistoryItem[];
  pending: boolean;
  topupAmount: number;
  onTopup: () => void;
};

function formatChips(amount: number) {
  return `${amount} фишек`;
}

function formatTime(value: string) {
  return new Date(value).toLocaleString('ru-RU');
}

export function WalletBoard({
  loggedIn,
  balance,
  history,
  pending,
  topupAmount,
  onTopup,
}: WalletBoardProps) {
  return (
    <section id="wallet" className="wallet-board">
      <div className="wallet-board__head">
        <h2>Кошелёк</h2>
        <p>Демо-счёт play money. Без реальных платежей.</p>
      </div>

      {!loggedIn && (
        <p className="wallet-board__hint" role="status">
          Нажмите «Войти», чтобы получить демо-счёт и стартовые фишки.
        </p>
      )}

      <div className="wallet-board__grid">
        <article className="wallet-card">
          <p className="wallet-card__tag">баланс</p>
          <h3>Баланс</h3>
          <p className="wallet-card__value">
            {loggedIn && balance !== null ? formatChips(balance) : '—'}
          </p>
        </article>

        <article className="wallet-card">
          <p className="wallet-card__tag">пополнение</p>
          <h3>Пополнение</h3>
          <p>Учебное зачисление {topupAmount} фишек без реальных платежей.</p>
          <Button onClick={onTopup} disabled={!loggedIn || pending}>
            {pending ? 'Подождите…' : 'Пополнить'}
          </Button>
        </article>

        <article className="wallet-card wallet-card--history">
          <p className="wallet-card__tag">история</p>
          <h3>История</h3>
          {loggedIn && history.length === 0 && (
            <p>Операций пока нет.</p>
          )}
          {loggedIn && history.length > 0 && (
            <ul className="wallet-history">
              {history.map((entry) => (
                <li key={entry.id}>
                  <span>{entryLabels[entry.entryType]}</span>
                  <strong>
                    {entry.amount > 0 ? '+' : ''}
                    {entry.amount}
                  </strong>
                  <time dateTime={entry.createdAt}>{formatTime(entry.createdAt)}</time>
                </li>
              ))}
            </ul>
          )}
          {!loggedIn && <p>Лента появится после демо-входа.</p>}
        </article>
      </div>
    </section>
  );
}
