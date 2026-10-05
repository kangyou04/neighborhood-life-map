import "./env";
import { readFile } from "node:fs/promises";
import { getPool } from "../src/db/connection";
import { parseCrimeRow,parseCrimeNumber } from "../src/lib/crime";
const pool=getPool();
try{
  await pool.query(await readFile("db/004_crime_statistics.sql","utf8"));
  const raw=JSON.parse(await readFile("data/official/seoul-crime-table.json","utf8")),year=Number(raw.headers.match(/20\d{2}/)?.[0]);if(!year)throw new Error("Missing crime reference year");
  const rows=(raw.rows as string[][]).filter(row=>row[1]?.endsWith("구")).map(row=>({...parseCrimeRow(row),original:row}));if(rows.length!==25||new Set(rows.map(r=>r.district)).size!==25)throw new Error("Expected 25 unique Seoul districts");
  const total=parseCrimeNumber(raw.rows[0][2]);if(total!==null&&rows.every(row=>row.counts.합계.occurred!==null)&&rows.reduce((sum,row)=>sum+row.counts.합계.occurred!,0)!==total)throw new Error("District totals do not match source total");
  const client=await pool.connect();try{await client.query("BEGIN");
  for(const row of rows)await client.query("INSERT INTO crime_statistics (year,district,counts,source_url,source_license,original_row,label_latitude,label_longitude) SELECT $1,$2,$3::jsonb,$4,$5,$6::jsonb,avg(latitude),avg(longitude) FROM facilities WHERE category='SHADE' AND sigungu=$2 AND latitude BETWEEN 37.4 AND 37.8 AND longitude BETWEEN 126.7 AND 127.3 ON CONFLICT (year,district) DO UPDATE SET counts=excluded.counts,original_row=excluded.original_row,source_url=excluded.source_url,source_license=excluded.source_license,label_latitude=excluded.label_latitude,label_longitude=excluded.label_longitude,updated_at=now()",[year,row.district,JSON.stringify(row.counts),raw.source_url,raw.license,JSON.stringify(row.original)]);
  await client.query("COMMIT");}catch(error){await client.query("ROLLBACK");throw error;}finally{client.release();}
  console.log(JSON.stringify({year,districts:rows.length,source:raw.source_url}));
}finally{await pool.end();}
