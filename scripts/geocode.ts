import "./env";
import { parseArgs } from "node:util";
import { setTimeout } from "node:timers/promises";
import { getPool } from "../src/db/connection";
import { KakaoGeocodingProvider } from "../src/ingestion/geocoding";
const {values}=parseArgs({options:{limit:{type:"string",default:"50"}}}),limit=Number(values.limit);
if(!Number.isInteger(limit)||limit<1||limit>1000)throw new Error("limit must be 1..1000");
const key=process.env.KAKAO_REST_API_KEY;if(!key)throw new Error("Configure server-only geocoding credentials");
const pool=getPool(),provider=new KakaoGeocodingProvider(key);let success=0,failed=0;
try{for(let i=0;i<limit;i++){
  const client=await pool.connect();let jobId:string|null=null;
  try{await client.query("BEGIN");const jobs=await client.query("SELECT j.facility_id,coalesce(f.road_address,f.jibun_address) AS address FROM geocoding_jobs j JOIN facilities f ON f.id=j.facility_id WHERE j.status IN ('pending','failed') AND j.attempts<3 AND f.latitude IS NULL ORDER BY j.updated_at FOR UPDATE OF j SKIP LOCKED LIMIT 1");if(!jobs.rows.length){await client.query("COMMIT");break;}
    const job=jobs.rows[0];jobId=job.facility_id;const point=job.address?await provider.geocode(job.address):null;
    if(point){await client.query("UPDATE facilities SET latitude=$2,longitude=$3,coordinate_status='geocoded',updated_at=now() WHERE id=$1 AND latitude IS NULL",[jobId,point.latitude,point.longitude]);success++;}else failed++;
    await client.query("UPDATE geocoding_jobs SET status=$2,attempts=attempts+1,last_error=$3,updated_at=now() WHERE facility_id=$1",[jobId,point?"success":"failed",point?null:"No unique address-level match"]);await client.query("COMMIT");
  }catch{await client.query("ROLLBACK");failed++;if(jobId)await pool.query("UPDATE geocoding_jobs SET status='failed',attempts=attempts+1,last_error='Provider request failed',updated_at=now() WHERE facility_id=$1",[jobId]);}finally{client.release();}
  await setTimeout(250);
}console.log(JSON.stringify({success,failed}));}finally{await pool.end();}
