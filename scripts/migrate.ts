import "./env";
import { readFile,readdir } from "node:fs/promises";
import { getPool } from "../src/db/connection";
if(process.env.MIGRATION_DATABASE_URL)process.env.DATABASE_URL=process.env.MIGRATION_DATABASE_URL;
const pool = getPool();
try { for(const file of (await readdir("db")).filter(f=>f.endsWith(".sql")).sort()) await pool.query(await readFile(`db/${file}`, "utf8")); console.log("Schema ready (PostGIS + spatial indexes)."); }
finally { await pool.end(); }
