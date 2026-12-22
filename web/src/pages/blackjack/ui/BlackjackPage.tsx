import { Link } from 'react-router-dom';
import { useBlackjack } from '../../../features/play-blackjack';
import type { DemoAccount } from '../../../shared/api';
import { BlackjackTable } from '../../../widgets/blackjack-table';
import { Footer } from '../../../widgets/footer';
import { Header } from '../../../widgets/header';
import './BlackjackPage.css';

type BlackjackPageProps = {
  account: DemoAccount | null;
  sessionPending: boolean;
  sessionError: string | null;
  onLogin: () => void;
  onLogout: () => void;
  onBalanceChange: (balance: number) => void;
};

export function BlackjackPage({
  account,
  sessionPending,
  sessionError,
  onLogin,
  onLogout,
  onBalanceChange,
}: BlackjackPageProps) {
  const game = useBlackjack(account?.userId ?? null, onBalanceChange);

  return (
    <div className="bj-page">
      <Header
        playerName={account?.displayName ?? null}
        balance={account?.balance ?? null}
        pending={sessionPending}
        onLogin={onLogin}
        onLogout={onLogout}
      />
      <main className="bj-page__main">
        <Link className="ui-button ui-button--ghost" to="/">
          В лобби
        </Link>
        {sessionError && (
          <p className="bj-page__error" role="alert">
            {sessionError}
          </p>
        )}
        <BlackjackTable
          loggedIn={account !== null}
          round={game.round}
          bet={game.bet}
          minBet={game.minBet}
          maxBet={game.maxBet}
          pending={game.pending || sessionPending}
          error={game.error}
          onBetChange={game.setBet}
          onStart={() => {
            void game.start();
          }}
          onHit={() => {
            void game.hit();
          }}
          onStand={() => {
            void game.stand();
          }}
          onDouble={() => {
            void game.double();
          }}
          onSplit={() => {
            void game.split();
          }}
        />
      </main>
      <Footer />
    </div>
  );
}
