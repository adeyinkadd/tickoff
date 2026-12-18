import "server-only";

type Row = Record<string, unknown>;

export interface Db {
  query<T = Row>(text: string, params?: unknown[]): Promise<T[]>;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL UNIQUE,
    password_hash text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash text PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id)`,
  `CREATE TABLE IF NOT EXISTS lists (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS lists_user_id_idx ON lists(user_id)`,
  `CREATE TABLE IF NOT EXISTS items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    list_id uuid NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
    text text NOT NULL,
    done boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS items_list_id_idx ON items(list_id)`,
];

async function connectPostgres(rawUrl: string): Promise<Db> {
  const postgres = (await import("postgres")).default;
  // Hosted providers add their own query flags to the URL; SSL is set below instead.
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

  // An advisory lock stops two cold starts from creating the schema at once.
  await sql.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(530053)`;
    for (const statement of SCHEMA) await tx.unsafe(statement);
  });

  return {
    async query<T>(text: string, params: unknown[] = []) {
      return (await sql.unsafe(text, params as any[])) as unknown as T[];
    },
  };
}

async function connectLocal(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const dataDir = process.env.PGLITE_DIR || "./.data/pglite";
  if (!dataDir.includes("://")) (await import("node:fs")).mkdirSync(dataDir, { recursive: true });
  const pg = await PGlite.create(dataDir);
  for (const statement of SCHEMA) await pg.query(statement);
  return {
    async query<T>(text: string, params: unknown[] = []) {
      const result = await pg.query<T>(text, params);
      return result.rows;
    },
  };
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
