import { useEffect, useState } from 'react';
import './App.css';

type Health = {
  status: 'ok' | 'degraded';
  api: 'up';
  database: 'up' | 'down';
};

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

function App() {
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${apiUrl}/health`)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        return (await response.json()) as Health;
      })
      .then(setHealth)
      .catch((err: Error) => {
        setError(err.message);
      });
  }, []);

  return (
    <main className="page">
      <p className="badge">18+ · play money</p>
      <h1>igaming-demo</h1>
      <p>Окружение React + NestJS + PostgreSQL</p>
      {error && (
        <p className="status error">
          API недоступен ({error}). Запустите `npm run dev:api` и `npm run db:up`.
        </p>
      )}
      {health && (
        <ul className="status">
          <li>API: {health.api}</li>
          <li>PostgreSQL: {health.database}</li>
          <li>Статус: {health.status}</li>
        </ul>
      )}
    </main>
  );
}

export default App;
