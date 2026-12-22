import { useState } from 'react';
import { useDemoSession } from '../features/demo-session';
import { BlackjackPage } from '../pages/blackjack';
import { HomePage } from '../pages/home';
import './styles/global.css';

function openScreen(
  setScreen: (screen: 'home' | 'blackjack') => void,
  screen: 'home' | 'blackjack',
) {
  setScreen(screen);
  window.scrollTo(0, 0);
}

export function App() {
  const [screen, setScreen] = useState<'home' | 'blackjack'>('home');
  const session = useDemoSession();

  if (screen === 'blackjack') {
    return (
      <BlackjackPage
        account={session.account}
        sessionPending={session.pending}
        sessionError={session.error}
        onLogin={() => {
          void session.login();
        }}
        onLogout={session.logout}
        onBalanceChange={session.applyBalance}
        onBack={() => {
          void session.refresh();
          openScreen(setScreen, 'home');
        }}
      />
    );
  }

  return (
    <HomePage
      account={session.account}
      history={session.history}
      pending={session.pending}
      error={session.error}
      topupAmount={session.topupAmount}
      onLogin={() => {
        void session.login();
      }}
      onLogout={session.logout}
      onTopup={() => {
        void session.topup();
      }}
      onOpenBlackjack={() => openScreen(setScreen, 'blackjack')}
    />
  );
}
