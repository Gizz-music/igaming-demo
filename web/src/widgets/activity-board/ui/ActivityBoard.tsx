import { useState } from 'react';
import { Button } from '../../../shared/ui/button';
import './ActivityBoard.css';

type Activity = {
  id: string;
  title: string;
  description: string;
  action: string;
};

const stubGames: Activity[] = [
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
];

function StubCard({ activity }: { activity: Activity }) {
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

type ActivityBoardProps = {
  onPlayBlackjack: () => void;
};

export function ActivityBoard({ onPlayBlackjack }: ActivityBoardProps) {
  return (
    <div className="activity-board">
      <section id="games" className="activity-section">
        <div className="activity-section__head">
          <h2>Игры</h2>
          <p>Слоты и рулетка пока заглушки. Блэкджек уже можно открыть на play money.</p>
        </div>
        <div className="activity-grid">
          {stubGames.map((activity) => (
            <StubCard key={activity.id} activity={activity} />
          ))}
          <article className="activity-card">
            <p className="activity-card__tag activity-card__tag--live">play money</p>
            <h3>Блэкджек</h3>
            <p>Классическая партия против дилера.</p>
            <Button onClick={onPlayBlackjack}>Играть</Button>
          </article>
        </div>
      </section>
    </div>
  );
}
