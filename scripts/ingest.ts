import "./env";
import { parseArgs } from "node:util";
import { getPool } from "../src/db/connection";
import { adapterFor } from "../src/ingestion/adapters";
import { sources, type SourceKey } from "../src/ingestion/sources";
import { ingest } from "../src/ingestion/worker";
const {values}=parseArgs({options:{source:{type:"string"},file:{type:"string"},"reference-date":{type:"string"}}});
if(!values.source || !(values.source in sources)) throw new Error(`--source must be one of: ${Object.keys(sources).join(", ")}`);
const pool=getPool();
try {
  const result=await ingest(pool,adapterFor(values.source as SourceKey),{file:values.file,referenceDate:values["reference-date"]});
  console.log(JSON.stringify(result)); if(result.status!=="success") process.exitCode=1;
} finally { await pool.end(); }
