import './Footer.css';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <p className="site-footer__brand">igaming-demo</p>
        <p>
          Учебное демо на play money. Реальных ставок, выплат и платежей нет.
          Доступ только для лиц старше 18 лет.
        </p>
        <p className="site-footer__meta">18+ · play money · без реальных денег</p>
      </div>
    </footer>
  );
}
