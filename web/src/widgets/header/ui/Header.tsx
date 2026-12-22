import { useState } from 'react';
import { Button } from '../../../shared/ui/button';
import './Header.css';

const navItems = [
  { href: '#lobby', label: 'Лобби' },
  { href: '#games', label: 'Игры' },
  { href: '#wallet', label: 'Кошелёк' },
] as const;

type HeaderProps = {
  playerName: string | null;
  balance: number | null;
  pending: boolean;
  onLogin: () => void;
  onLogout: () => void;
  onHome?: () => void;
};

export function Header({
  playerName,
  balance,
  pending,
  onLogin,
  onLogout,
  onHome,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const loggedIn = playerName !== null;

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <div className="site-header__bar">
          <a
            className="brand"
            href="#lobby"
            onClick={(event) => {
              if (!onHome) {
                return;
              }
              event.preventDefault();
              onHome();
            }}
          >
            <span className="brand__mark" aria-hidden="true" />
            <span className="brand__name">igaming-demo</span>
          </a>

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
              <a
                key={item.href}
                href={item.href}
                onClick={(event) => {
                  setMenuOpen(false);
                  if (!onHome) {
                    return;
                  }
                  event.preventDefault();
                  onHome();
                }}
              >
                {item.label}
              </a>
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
