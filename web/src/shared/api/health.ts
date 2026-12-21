import { apiUrl } from '../config';

export type Health = {
  status: 'ok' | 'degraded';
  api: 'up';
  database: 'up' | 'down';
};

export async function fetchHealth(): Promise<Health> {
  const response = await fetch(`${apiUrl}/health`);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return (await response.json()) as Health;
}
