import { existsSync, readFileSync } from 'fs';
import { readdir, readFile } from 'fs/promises';
import { resolve } from 'path';
import { Pool, type PoolClient } from 'pg';

const apiRoot = resolve(__dirname, '..', '..');
const migrationsDir = resolve(apiRoot, 'migrations');

function applyEnvFile(filePath: string, loadedKeys: Set<string>): void {
  if (!existsSync(filePath)) {
    return;
  }

  const content = readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.length === 0 || line.startsWith('#')) {
      continue;
    }

    const separatorIndex = line.indexOf('=');
    if (separatorIndex <= 0) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    if (process.env[key] !== undefined || loadedKeys.has(key)) {
      continue;
    }

    let value = line.slice(separatorIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    process.env[key] = value;
    loadedKeys.add(key);
  }
}

function loadEnv(): void {
  const loadedKeys = new Set<string>();
  applyEnvFile(resolve(apiRoot, '.env'), loadedKeys);
  applyEnvFile(resolve(apiRoot, '..', '.env'), loadedKeys);
}

function redactSecrets(message: string): string {
  let result = message.replace(/postgres(?:ql)?:\/\/\S+/gi, '[redacted]');
  const databaseUrl = process.env.DATABASE_URL;
  if (databaseUrl) {
    result = result.split(databaseUrl).join('[redacted]');
  }
  return result;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    return redactSecrets(error.message);
  }
  return 'Unknown error';
}

async function ensureMigrationsTable(client: PoolClient): Promise<void> {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
}

async function appliedFilenames(client: PoolClient): Promise<Set<string>> {
  const result = await client.query<{ filename: string }>(
    'SELECT filename FROM schema_migrations',
  );
  return new Set(result.rows.map((row) => row.filename));
}

async function applyMigration(
  client: PoolClient,
  filename: string,
  sql: string,
): Promise<void> {
  await client.query('BEGIN');
  try {
    await client.query(sql);
    await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [
      filename,
    ]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}

async function migrate(): Promise<void> {
  loadEnv();

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set');
  }

  const pool = new Pool({ connectionString: databaseUrl });
  const client = await pool.connect();

  try {
    await ensureMigrationsTable(client);
    const applied = await appliedFilenames(client);
    const files = (await readdir(migrationsDir))
      .filter((name) => name.endsWith('.sql'))
      .sort();

    for (const filename of files) {
      if (applied.has(filename)) {
        console.log(`Skipped ${filename}`);
        continue;
      }

      const sql = await readFile(resolve(migrationsDir, filename), 'utf8');
      await applyMigration(client, filename, sql);
      console.log(`Applied ${filename}`);
    }
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((error: unknown) => {
  console.error(errorMessage(error));
  process.exitCode = 1;
});
