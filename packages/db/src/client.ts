import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema/index";

export type Database = NeonHttpDatabase<typeof schema>;

let cachedDb: Database | null = null;

/**
 * Lazily instantiate the Neon Drizzle client so Next.js static builds
 * succeed even when DATABASE_URL is only provided at runtime.
 */
export function getDb(): Database {
  if (cachedDb) {
    return cachedDb;
  }
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL is not set. Add your Neon PostgreSQL connection string to .env.",
    );
  }
  const sql = neon(databaseUrl);
  cachedDb = drizzle({ client: sql, schema });
  return cachedDb;
}

export const db: Database = new Proxy({} as Database, {
  get(_target, prop) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
  has(_target, prop) {
    return prop in getDb();
  },
  ownKeys() {
    return Reflect.ownKeys(getDb());
  },
  getOwnPropertyDescriptor(_target, prop) {
    return Reflect.getOwnPropertyDescriptor(getDb(), prop);
  },
});
