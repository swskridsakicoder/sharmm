import { mkdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";

export type QueryClient = {
  query<T extends Record<string, unknown> = Record<string, unknown>>(
    text: string,
    params?: unknown[],
  ): Promise<T[]>;
};

export type AuthContext = { userId: string; role: string } | null;

type Adapter = {
  query<T extends Record<string, unknown> = Record<string, unknown>>(
    text: string,
    params?: unknown[],
  ): Promise<T[]>;
  transaction<T>(fn: (client: QueryClient) => Promise<T>, auth: AuthContext): Promise<T>;
  exec(text: string): Promise<void>;
  close(): Promise<void>;
};

type GlobalDb = { adapter?: Adapter; ready?: Promise<Adapter> };
const globalForDb = globalThis as unknown as { __portfolioDb?: GlobalDb };
globalForDb.__portfolioDb ??= {};

function parseRows(result: unknown): Record<string, unknown>[] {
  if (Array.isArray(result)) return result as Record<string, unknown>[];
  const maybe = result as { rows?: Record<string, unknown>[] };
  return maybe?.rows ?? [];
}

async function createAdapter(): Promise<Adapter> {
  const url = process.env.DATABASE_URL?.trim();

  if (url) {
    const sql = postgres(url, { max: 10, prepare: false, onnotice: () => {} });
    return {
      query: async <T extends Record<string, unknown>>(text: string, params: unknown[] = []) =>
        (await sql.unsafe(text, params as never[])) as unknown as T[],
      transaction: async <T>(fn: (client: QueryClient) => Promise<T>, auth: AuthContext) =>
        sql.begin(async (tx) => {
          await tx.unsafe("select set_config('app.user_id', $1, true)", [auth?.userId ?? ""]);
          await tx.unsafe("select set_config('app.user_role', $1, true)", [auth?.role ?? "anonymous"]);
          return fn({
            query: async <R extends Record<string, unknown>>(text: string, params: unknown[] = []) =>
              (await tx.unsafe(text, params as never[])) as unknown as R[],
          });
        }) as Promise<T>,
      exec: async (text: string) => {
        await sql.unsafe(text);
      },
      close: async () => {
        await sql.end();
      },
    };
  }

  const dir = path.resolve(process.cwd(), process.env.PGLITE_DIR || path.join(".data", "pgdata"));
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL не задан. На Vercel локальный PGlite недоступен: подключите внешний PostgreSQL.");
  }
  const { PGlite } = await import("@electric-sql/pglite");
  await mkdir(path.dirname(dir), { recursive: true });
  const pg = new PGlite(dir);
  await pg.waitReady;
  return {
    query: async <T extends Record<string, unknown>>(text: string, params: unknown[] = []) =>
      parseRows(await pg.query(text, params)) as T[],
    transaction: async <T>(fn: (client: QueryClient) => Promise<T>, auth: AuthContext) =>
      pg.transaction(async (tx) => {
        await tx.query("select set_config('app.user_id', $1, true)", [auth?.userId ?? ""]);
        await tx.query("select set_config('app.user_role', $1, true)", [auth?.role ?? "anonymous"]);
        return fn({
          query: async <R extends Record<string, unknown>>(text: string, params: unknown[] = []) =>
            parseRows(await tx.query(text, params)) as R[],
        });
      }),
    exec: async (text: string) => {
      await pg.exec(text);
    },
    close: async () => {
      await pg.close();
    },
  };
}

export function getDb(): Promise<Adapter> {
  globalForDb.__portfolioDb!.ready ??= createAdapter().catch((error) => {
    globalForDb.__portfolioDb!.ready = undefined;
    throw error;
  });
  return globalForDb.__portfolioDb!.ready;
}

export async function query<T extends Record<string, unknown> = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
  auth: AuthContext = null,
): Promise<T[]> {
  const db = await getDb();
  if (!auth) return db.query<T>(text, params);
  return db.transaction((client) => client.query<T>(text, params), auth);
}

export async function transaction<T>(fn: (client: QueryClient) => Promise<T>, auth: AuthContext = null) {
  const db = await getDb();
  return db.transaction(fn, auth);
}

export async function resetDb() {
  const holder = globalForDb.__portfolioDb!;
  if (holder.adapter) await holder.adapter.close();
  holder.adapter = undefined;
  holder.ready = undefined;
  if (!process.env.DATABASE_URL) {
    await rm(path.resolve(process.cwd(), process.env.PGLITE_DIR || path.join(".data", "pgdata")), { recursive: true, force: true });
    await rm(path.resolve(process.cwd(), process.env.STORAGE_DIR || path.join(".data", "uploads")), { recursive: true, force: true });
  }
}

export async function applyMigrations() {
  const db = await getDb();
  const dir = path.join(process.cwd(), "db");
  const { readdir } = await import("node:fs/promises");
  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    const sql = await readFile(path.join(dir, file), "utf8");
    await db.exec(sql);
  }
}
