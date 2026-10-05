import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
const globalDb = globalThis as unknown as { neighborhoodPool?: Pool };
export function getPool() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  return globalDb.neighborhoodPool ??= new Pool({ connectionString: process.env.DATABASE_URL, ...(process.env.DATABASE_SSL_CA ? { ssl: { ca: process.env.DATABASE_SSL_CA.replace(/\\n/g, "\n"), rejectUnauthorized: true } } : {}), max: 5, connectionTimeoutMillis: 4000, idleTimeoutMillis: 10000, statement_timeout:10000, query_timeout:12000 });
}
export function getDb() { return drizzle(getPool()); }
