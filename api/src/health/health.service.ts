import { Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.constants';

export type HealthStatus = {
  status: 'ok' | 'degraded';
  api: 'up';
  database: 'up' | 'down';
};

@Injectable()
export class HealthService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async check(): Promise<HealthStatus> {
    try {
      await this.pool.query('SELECT 1');
      return { status: 'ok', api: 'up', database: 'up' };
    } catch {
      return { status: 'degraded', api: 'up', database: 'down' };
    }
  }
}
