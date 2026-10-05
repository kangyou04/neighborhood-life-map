import "./env";
import { getPool } from "../src/db/connection";
import { shadeIdentity } from "../src/ingestion/shade-identity";
const pool=getPool(),client=await pool.connect();try{
  await client.query("BEGIN");const records=await client.query("SELECT id,raw_data FROM facilities WHERE source_id='shade'");
  for(const record of records.rows)await client.query("UPDATE facilities SET source_record_id=$2 WHERE id=$1",[record.id,shadeIdentity(record.raw_data)]);
  await client.query("COMMIT");console.log(JSON.stringify({preserved_ids:records.rowCount}));
}catch{await client.query("ROLLBACK");throw new Error("Shade identity upgrade failed; transaction rolled back");}finally{client.release();await pool.end();}
