import { Link } from 'react-router-dom';
import { useSlots } from '../../../features/play-slots';
import type { DemoAccount } from '../../../shared/api';
import { Footer } from '../../../widgets/footer';
import { Header } from '../../../widgets/header';
import { SlotsMachine } from '../../../widgets/slots-machine';
import './SlotsPage.css';

type SlotsPageProps = {
  account: DemoAccount | null;
  sessionPending: boolean;
  sessionError: string | null;
  onLogin: () => void;
  onLogout: () => void;
  onBalanceChange: (balance: number) => void;
};

export function SlotsPage({
  account,
  sessionPending,
  sessionError,
  onLogin,
  onLogout,
  onBalanceChange,
}: SlotsPageProps) {
  const game = useSlots(account?.userId ?? null, onBalanceChange);

  return (
    <div className="slots-page">
      <Header
        playerName={account?.displayName ?? null}
        balance={account?.balance ?? null}
        pending={sessionPending}
        onLogin={onLogin}
        onLogout={onLogout}
      />
      <main className="slots-page__main">
        <Link className="ui-button ui-button--ghost" to="/">
          В лобби
        </Link>
        {sessionError && (
          <p className="slots-page__error" role="alert">
            {sessionError}
          </p>
        )}
        <SlotsMachine
          loggedIn={account !== null}
          spin={game.spin}
          bet={game.bet}
          minBet={game.minBet}
          maxBet={game.maxBet}
          pending={game.pending || sessionPending}
          error={game.error}
          onBetChange={game.setBet}
          onSpin={() => {
            void game.play();
          }}
        />
      </main>
      <Footer />
    </div>
  );
}
