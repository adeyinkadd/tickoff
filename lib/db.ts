import "server-only";
import { runMigrations } from "./migrations";

type Row = Record<string, unknown>;

export interface Db {
  query<T = Row>(text: string, params?: unknown[]): Promise<T[]>;
}

async function connectPostgres(rawUrl: string): Promise<Db> {
  const postgres = (await import("postgres")).default;
  const parsed = new URL(rawUrl);
  parsed.search = "";
  const url = parsed.toString();
  const isLocal = ["localhost", "127.0.0.1"].includes(parsed.hostname);

  const sql = postgres(url, {
    ssl: isLocal ? false : "require",
    prepare: false,
    max: 5,
    idle_timeout: 20,
    onnotice: () => {},
  });

  await sql.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(530053)`;
    await runMigrations({
      async query<T>(text: string, params: unknown[] = []) {
        return (await tx.unsafe(text, params as any[])) as unknown as T[];
      },
    });
  });

  return {
    async query<T>(text: string, params: unknown[] = []) {
      return (await sql.unsafe(text, params as any[])) as unknown as T[];
    },
  };
}

async function connectLocal(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { pg_trgm } = await import("@electric-sql/pglite/contrib/pg_trgm");
  const dataDir = process.env.PGLITE_DIR || "./.data/pglite";
  if (!dataDir.includes("://")) {
    (await import("node:fs")).mkdirSync(dataDir, { recursive: true });
  }

  const pg = await PGlite.create(dataDir, { extensions: { pg_trgm } });
  const localDb: Db = {
    async query<T>(text: string, params: unknown[] = []) {
      const result = await pg.query<T>(text, params);
      return result.rows;
    },
  };

  await pg.exec("BEGIN");
  try {
    await runMigrations(localDb);
    await pg.exec("COMMIT");
  } catch (error) {
    await pg.exec("ROLLBACK").catch(() => {});
    throw error;
  }

  return localDb;
}

function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) return connectPostgres(url);
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL is not set. Add a Postgres connection string to the environment.");
  }
  return connectLocal();
}

const globalForDb = globalThis as unknown as { __tickoffDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  if (!globalForDb.__tickoffDb) {
    globalForDb.__tickoffDb = connect().catch((error) => {
      globalForDb.__tickoffDb = undefined;
      throw error;
    });
  }
  return globalForDb.__tickoffDb;
}

export async function query<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  const db = await getDb();
  return db.query<T>(text, params);
}
