import "server-only";
import fs from "node:fs";
import path from "node:path";

export interface SqlExecutor {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
}

const MIGRATIONS_DIR = path.join(process.cwd(), "migrations");

function listMigrationFiles(): string[] {
  if (!fs.existsSync(MIGRATIONS_DIR)) return [];
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort((a, b) => a.localeCompare(b));
}

function splitSqlStatements(sql: string): string[] {
  return sql
    .split(/;\s*(?:\r?\n|$)/)
    .map((stmt) => stmt.trim())
    .filter(Boolean);
}

function isTrgmStatement(filename: string, statement: string): boolean {
  return (
    filename.includes("002_") &&
    /\b(pg_trgm|gin_trgm_ops)\b/i.test(statement)
  );
}

export async function runMigrations(executor: SqlExecutor): Promise<void> {
  await executor.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `);

  const appliedRows = await executor.query<{ filename: string }>(
    `SELECT filename FROM schema_migrations`
  );
  const applied = new Set(appliedRows.map((row) => row.filename));

  const files = listMigrationFiles();

  for (const filename of files) {
    if (applied.has(filename)) continue;

    const fullPath = path.join(MIGRATIONS_DIR, filename);
    const sqlText = fs.readFileSync(fullPath, "utf8");
    const statements = splitSqlStatements(sqlText);

    for (const statement of statements) {
      if (isTrgmStatement(filename, statement)) {
        // Skip pg_trgm extension / GIN trgm index statements on builds without pg_trgm.
        continue;
      }

      try {
        await executor.query(statement);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw new Error(`Migration ${filename} failed: ${message}`);
      }
    }

    await executor.query(
      `INSERT INTO schema_migrations (filename) VALUES ($1) ON CONFLICT (filename) DO NOTHING`,
      [filename]
    );
  }
}
