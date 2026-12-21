import { useState } from 'react';
import { Button } from '../../../shared/ui/button';
import './Header.css';

const navItems = [
  { href: '#lobby', label: 'Лобби' },
  { href: '#games', label: 'Игры' },
  { href: '#wallet', label: 'Кошелёк' },
] as const;

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [loginSoon, setLoginSoon] = useState(false);

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <div className="site-header__bar">
          <a className="brand" href="#lobby">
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
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="site-header__actions">
            <Button
              variant="ghost"
              onClick={() => setLoginSoon(true)}
              aria-describedby={loginSoon ? 'login-soon' : undefined}
            >
              {loginSoon ? 'Скоро' : 'Войти'}
            </Button>
            {loginSoon && (
              <p id="login-soon" className="site-header__hint" role="status">
                Вход появится позже
              </p>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
