import "./env";
import { readFile } from "node:fs/promises";
import { getPool } from "../src/db/connection";
const pool=getPool();
try {
 for(const level of ["district","dong"]){
  const data=JSON.parse(await readFile(`data/official/seoul-${level}-boundaries.geojson`,"utf8"));
  if(data.features.length!==(level==="district"?25:424))throw new Error("Unexpected boundary count");
  for(const f of data.features){
   await pool.query(`INSERT INTO administrative_boundaries(code,name,level,boundary,source_url,reference_date,retrieved_at)
    VALUES($1,$2,$3,ST_Multi(ST_SetSRID(ST_GeomFromGeoJSON($4),4326)),$5,$6,$7)
    ON CONFLICT(code) DO UPDATE SET name=EXCLUDED.name,boundary=EXCLUDED.boundary,source_url=EXCLUDED.source_url,retrieved_at=EXCLUDED.retrieved_at`,[f.properties.code,f.properties.name,level,JSON.stringify(f.geometry),data.source_url,data.reference_date,data.retrieved_at]);
  }
 }
 const check=await pool.query("SELECT level,count(*)::int AS count,bool_and(ST_IsValid(boundary)) AS valid FROM administrative_boundaries GROUP BY level ORDER BY level");
 console.log(JSON.stringify(check.rows));
}finally{await pool.end();}
