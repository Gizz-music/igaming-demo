import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../shared/ui/button';
import './Header.css';

const navItems = [
  { to: '/', label: 'Лобби' },
  { to: '/#games', label: 'Игры' },
  { to: '/#wallet', label: 'Кошелёк' },
] as const;

type HeaderProps = {
  playerName: string | null;
  balance: number | null;
  pending: boolean;
  onLogin: () => void;
  onLogout: () => void;
};

export function Header({
  playerName,
  balance,
  pending,
  onLogin,
  onLogout,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const loggedIn = playerName !== null;

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <div className="site-header__bar">
          <Link className="brand" to="/">
            <span className="brand__mark" aria-hidden="true" />
            <span className="brand__name">igaming-demo</span>
          </Link>

          <p className="site-header__badge">18+ · play money</p>

          <button
            type="button"
            className="site-header__menu"
            aria-expanded={menuOpen}
            aria-controls="site-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? 'Закрыть' : 'Меню'}
          </button>
        </div>

        <div
          id="site-nav"
          className={
            menuOpen ? 'site-header__panel site-header__panel--open' : 'site-header__panel'
          }
        >
          <nav className="site-nav" aria-label="Разделы демо">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="site-header__actions">
            {loggedIn && (
              <p className="site-header__session">
                {playerName}
                {balance !== null ? ` · ${balance}` : ''}
              </p>
            )}
            <Button
              variant="ghost"
              onClick={loggedIn ? onLogout : onLogin}
              disabled={pending}
            >
              {pending ? 'Подождите…' : loggedIn ? 'Выйти' : 'Войти'}
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
