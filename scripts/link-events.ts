import "./env";
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { z } from "zod";
import { getPool } from "../src/db/connection";
// Operator-reviewed exact identifiers with an official evidence URL; never fuzzy venue matching.
const {values}=parseArgs({options:{file:{type:"string"}}});if(!values.file)throw new Error("Provide a reviewed linkage JSON file");
const links=z.array(z.object({event_id:z.uuid(),facility_id:z.uuid(),evidence_url:z.url().refine(v=>new URL(v).protocol==="https:")})).parse(JSON.parse(await readFile(values.file,"utf8")));
const pool=getPool(),client=await pool.connect();let linked=0;try{await client.query("BEGIN");for(const link of links){const result=await client.query("UPDATE events e SET facility_id=f.id,region_id=f.region_id,road_address=f.road_address,jibun_address=f.jibun_address,latitude=f.latitude,longitude=f.longitude,updated_at=now() FROM facilities f WHERE e.id=$1::uuid AND f.id=$2::uuid AND f.category IN ('MUSEUM','ART_MUSEUM','CULTURAL_FACILITY')",[link.event_id,link.facility_id]);if(result.rowCount!==1)throw new Error("Link identifiers did not resolve to an exhibition and cultural facility");await client.query("INSERT INTO event_facility_links(event_id,facility_id,evidence_url) VALUES($1,$2,$3) ON CONFLICT(event_id) DO UPDATE SET facility_id=EXCLUDED.facility_id,evidence_url=EXCLUDED.evidence_url,reviewed_at=now()",[link.event_id,link.facility_id,link.evidence_url]);linked++;}await client.query("COMMIT");console.log(JSON.stringify({linked}));}catch{await client.query("ROLLBACK");throw new Error("Event linkage failed; transaction rolled back");}finally{client.release();await pool.end();}
