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

const walletActions: Activity[] = [
  {
    id: 'balance',
    title: 'Баланс',
    description: 'Просмотр play money на демо-счёте.',
    action: 'Открыть',
  },
  {
    id: 'topup',
    title: 'Пополнение',
    description: 'Учебное зачисление без реальных платежей.',
    action: 'Пополнить',
  },
  {
    id: 'history',
    title: 'История',
    description: 'Лента демо-операций появится позже.',
    action: 'Смотреть',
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

function ActivitySection({
  id,
  title,
  lead,
  items,
}: {
  id: string;
  title: string;
  lead: string;
  items: Activity[];
}) {
  return (
    <section id={id} className="activity-section">
      <div className="activity-section__head">
        <h2>{title}</h2>
        <p>{lead}</p>
      </div>
      <div className="activity-grid">
        {items.map((activity) => (
          <ActivityCard key={activity.id} activity={activity} />
        ))}
      </div>
    </section>
  );
}

export function ActivityBoard() {
  return (
    <div className="activity-board">
      <ActivitySection
        id="games"
        title="Игры"
        lead="Ключевые игровые зоны. Кнопки активны визуально, логика появится позже."
        items={games}
      />
      <ActivitySection
        id="wallet"
        title="Кошелёк"
        lead="Демо-действия со счётом play money. Без реальных платежей."
        items={walletActions}
      />
    </div>
  );
}
