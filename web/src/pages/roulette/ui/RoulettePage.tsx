import { Link } from 'react-router-dom';
import { useRoulette } from '../../../features/play-roulette';
import type { DemoAccount } from '../../../shared/api';
import { Footer } from '../../../widgets/footer';
import { Header } from '../../../widgets/header';
import { RouletteTable } from '../../../widgets/roulette-table';
import './RoulettePage.css';

type RoulettePageProps = {
  account: DemoAccount | null;
  sessionPending: boolean;
  sessionError: string | null;
  onLogin: () => void;
  onLogout: () => void;
  onBalanceChange: (balance: number) => void;
};

export function RoulettePage({
  account,
  sessionPending,
  sessionError,
  onLogin,
  onLogout,
  onBalanceChange,
}: RoulettePageProps) {
  const game = useRoulette(account?.userId ?? null, onBalanceChange);

  return (
    <div className="roulette-page">
      <Header
        playerName={account?.displayName ?? null}
        balance={account?.balance ?? null}
        pending={sessionPending}
        onLogin={onLogin}
        onLogout={onLogout}
      />
      <main className="roulette-page__main">
        <Link className="ui-button ui-button--ghost" to="/">
          В лобби
        </Link>
        {sessionError && (
          <p className="roulette-page__error" role="alert">
            {sessionError}
          </p>
        )}
        <RouletteTable
          loggedIn={account !== null}
          spin={game.spin}
          bet={game.bet}
          placed={game.placed}
          minBet={game.minBet}
          maxBet={game.maxBet}
          pending={game.pending || sessionPending}
          error={game.error}
          onBetChange={game.setBet}
          onKindChange={game.setKind}
          onNumberChange={game.setNumber}
          onSpin={() => {
            void game.play();
          }}
        />
      </main>
      <Footer />
    </div>
  );
}
