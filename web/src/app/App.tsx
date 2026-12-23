import { useEffect, useRef } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { useDemoSession } from '../features/demo-session';
import { BlackjackPage } from '../pages/blackjack';
import { HomePage } from '../pages/home';
import { RoulettePage } from '../pages/roulette';
import { SlotsPage } from '../pages/slots';
import './styles/global.css';

function AppRoutes() {
  const session = useDemoSession();
  const location = useLocation();
  const refreshSession = useRef(session.refresh);

  useEffect(() => {
    refreshSession.current = session.refresh;
  }, [session.refresh]);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (location.pathname === '/') {
      void refreshSession.current();
    }
  }, [location.pathname]);

  const pageProps = {
    account: session.account,
    sessionPending: session.pending,
    sessionError: session.error,
    onLogin: () => {
      void session.login();
    },
    onLogout: session.logout,
    onBalanceChange: session.applyBalance,
  };

  return (
    <Routes>
      <Route
        path="/"
        element={
          <HomePage
            account={session.account}
            history={session.history}
            pending={session.pending}
            error={session.error}
            topupAmount={session.topupAmount}
            onLogin={pageProps.onLogin}
            onLogout={session.logout}
            onTopup={() => {
              void session.topup();
            }}
          />
        }
      />
      <Route path="/blackjack" element={<BlackjackPage {...pageProps} />} />
      <Route path="/slots" element={<SlotsPage {...pageProps} />} />
      <Route path="/roulette" element={<RoulettePage {...pageProps} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
