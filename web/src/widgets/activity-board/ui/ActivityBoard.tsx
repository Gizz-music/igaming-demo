import { useState } from 'react';
import { Button } from '../../../shared/ui/button';
import './ActivityBoard.css';

type Activity = {
  id: string;
  title: string;
  description: string;
  action: string;
};

const games: Activity[] = [
  {
    id: 'slots',
    title: 'Слоты',
    description: 'Неоновые барабаны и линии на play money.',
    action: 'Играть',
  },
  {
    id: 'roulette',
    title: 'Рулетка',
    description: 'Европейское колесо в демо-режиме.',
    action: 'Играть',
  },
  {
    id: 'blackjack',
    title: 'Блэкджек',
    description: 'Классическая партия против дилера.',
    action: 'Играть',
  },
];

function ActivityCard({ activity }: { activity: Activity }) {
  const [soon, setSoon] = useState(false);
  const hintId = `${activity.id}-soon`;

  return (
    <article className="activity-card">
      <p className="activity-card__tag">заглушка</p>
      <h3>{activity.title}</h3>
      <p>{activity.description}</p>
      {soon && (
        <p id={hintId} className="activity-card__hint" role="status">
          Раздел появится в следующих версиях демо.
        </p>
      )}
      <Button
        onClick={() => setSoon(true)}
        aria-describedby={soon ? hintId : undefined}
      >
        {soon ? 'Скоро' : activity.action}
      </Button>
    </article>
  );
}

export function ActivityBoard() {
  return (
    <div className="activity-board">
      <section id="games" className="activity-section">
        <div className="activity-section__head">
          <h2>Игры</h2>
          <p>Ключевые игровые зоны. Кнопки активны визуально, логика появится позже.</p>
        </div>
        <div className="activity-grid">
          {games.map((activity) => (
            <ActivityCard key={activity.id} activity={activity} />
          ))}
        </div>
      </section>
    </div>
  );
}
