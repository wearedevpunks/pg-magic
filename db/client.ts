import "dotenv/config";
import { Pool, type QueryResultRow } from "pg";

const DATABASE_URL =
  process.env.DATABASE_URL ??
  "postgres://postgres:postgres@localhost:5499/pg_magic";

export const pool = new Pool({
  connectionString: DATABASE_URL,
  max: 10,
});

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<{ rows: T[] }> {
  const result = await pool.query<T>(text, params);
  return { rows: result.rows };
}

export async function closeDb(): Promise<void> {
  await pool.end();
}
