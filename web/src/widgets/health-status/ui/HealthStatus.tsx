import { useEffect, useState } from 'react';
import { fetchHealth, type Health } from '../../../shared/api';
import './HealthStatus.css';

export function HealthStatus() {
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchHealth()
      .then(setHealth)
      .catch((err: Error) => {
        setError(err.message);
      });
  }, []);

  return (
    <section className="health-status" aria-live="polite">
      <h2>Статус окружения</h2>
      {error && (
        <p className="health-status__error">
          API недоступен ({error}). Запустите `npm run dev:api` и `npm run db:up`.
        </p>
      )}
      {!error && !health && <p className="health-status__pending">Проверяем API…</p>}
      {health && (
        <ul>
          <li>
            API: <span>{health.api}</span>
          </li>
          <li>
            PostgreSQL:{' '}
            <span className={health.database === 'up' ? 'is-up' : 'is-down'}>
              {health.database}
            </span>
          </li>
          <li>
            Статус:{' '}
            <span className={health.status === 'ok' ? 'is-up' : 'is-down'}>
              {health.status}
            </span>
          </li>
        </ul>
      )}
    </section>
  );
}
