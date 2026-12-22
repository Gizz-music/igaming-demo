import { useState } from 'react';
import type { DemoAccount, WalletHistoryItem } from '../../../shared/api';
import { Button } from '../../../shared/ui/button';
import { ActivityBoard } from '../../../widgets/activity-board';
import { Footer } from '../../../widgets/footer';
import { Header } from '../../../widgets/header';
import { HealthStatus } from '../../../widgets/health-status';
import { WalletBoard } from '../../../widgets/wallet-board';
import './HomePage.css';

type HomePageProps = {
  account: DemoAccount | null;
  history: WalletHistoryItem[];
  pending: boolean;
  error: string | null;
  topupAmount: number;
  onLogin: () => void;
  onLogout: () => void;
  onTopup: () => void;
  onOpenBlackjack: () => void;
};

export function HomePage({
  account,
  history,
  pending,
  error,
  topupAmount,
  onLogin,
  onLogout,
  onTopup,
  onOpenBlackjack,
}: HomePageProps) {
  const [lobbySoon, setLobbySoon] = useState(false);

  return (
    <div className="home">
      <Header
        playerName={account?.displayName ?? null}
        balance={account?.balance ?? null}
        pending={pending}
        onLogin={onLogin}
        onLogout={onLogout}
      />
      <main className="home-main">
        <section id="lobby" className="hero">
          <p className="hero__kicker">HI-TECH demo floor</p>
          <h1>Лобби play money</h1>
          <p className="hero__lead">
            Портфолио-интерфейс iGaming: тёмная сцена, неоновые панели и
            учебные активности без реальных ставок.
          </p>
          <div className="hero__actions">
            <Button
              onClick={() => setLobbySoon(true)}
              aria-describedby={lobbySoon ? 'lobby-soon' : undefined}
            >
              {lobbySoon ? 'Скоро' : 'Открыть лобби'}
            </Button>
            <a className="hero__link" href="#games">
              Смотреть игры
            </a>
          </div>
          {lobbySoon && (
            <p id="lobby-soon" className="hero__hint" role="status">
              Игровое лобби появится в следующих версиях демо.
            </p>
          )}
        </section>

        {error && (
          <p className="home-error" role="alert">
            {error}
          </p>
        )}

        <HealthStatus />
        <ActivityBoard onPlayBlackjack={onOpenBlackjack} />
        <WalletBoard
          loggedIn={account !== null}
          balance={account?.balance ?? null}
          history={history}
          pending={pending}
          topupAmount={topupAmount}
          onTopup={onTopup}
        />
      </main>
      <Footer />
    </div>
  );
}
