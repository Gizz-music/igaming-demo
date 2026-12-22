import { useState } from 'react';
import { useDemoSession } from '../../../features/demo-session';
import { Button } from '../../../shared/ui/button';
import { ActivityBoard } from '../../../widgets/activity-board';
import { Footer } from '../../../widgets/footer';
import { Header } from '../../../widgets/header';
import { HealthStatus } from '../../../widgets/health-status';
import { WalletBoard } from '../../../widgets/wallet-board';
import './HomePage.css';

export function HomePage() {
  const [lobbySoon, setLobbySoon] = useState(false);
  const session = useDemoSession();

  return (
    <div className="home">
      <Header
        playerName={session.account?.displayName ?? null}
        balance={session.account?.balance ?? null}
        pending={session.pending}
        onLogin={() => {
          void session.login();
        }}
        onLogout={session.logout}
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

        {session.error && (
          <p className="home-error" role="alert">
            {session.error}
          </p>
        )}

        <HealthStatus />
        <ActivityBoard />
        <WalletBoard
          loggedIn={session.account !== null}
          balance={session.account?.balance ?? null}
          history={session.history}
          pending={session.pending}
          topupAmount={session.topupAmount}
          onTopup={() => {
            void session.topup();
          }}
        />
      </main>
      <Footer />
    </div>
  );
}
