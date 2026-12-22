import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../shared/ui/button';
import './ActivityBoard.css';

export function ActivityBoard() {
  const [rouletteSoon, setRouletteSoon] = useState(false);

  return (
    <div className="activity-board">
      <section id="games" className="activity-section">
        <div className="activity-section__head">
          <h2>Игры</h2>
          <p>Блэкджек и слоты доступны на play money. Рулетка пока заглушка.</p>
        </div>
        <div className="activity-grid">
          <article className="activity-card">
            <p className="activity-card__tag activity-card__tag--live">play money</p>
            <h3>Слоты</h3>
            <p>Неоновые барабаны и линии на play money.</p>
            <Link className="ui-button ui-button--primary" to="/slots">
              Играть
            </Link>
          </article>
          <article className="activity-card">
            <p className="activity-card__tag">заглушка</p>
            <h3>Рулетка</h3>
            <p>Европейское колесо в демо-режиме.</p>
            {rouletteSoon && (
              <p id="roulette-soon" className="activity-card__hint" role="status">
                Раздел появится в следующих версиях демо.
              </p>
            )}
            <Button
              onClick={() => setRouletteSoon(true)}
              aria-describedby={rouletteSoon ? 'roulette-soon' : undefined}
            >
              {rouletteSoon ? 'Скоро' : 'Играть'}
            </Button>
          </article>
          <article className="activity-card">
            <p className="activity-card__tag activity-card__tag--live">play money</p>
            <h3>Блэкджек</h3>
            <p>Классическая партия против дилера.</p>
            <Link className="ui-button ui-button--primary" to="/blackjack">
              Играть
            </Link>
          </article>
        </div>
      </section>
    </div>
  );
}
