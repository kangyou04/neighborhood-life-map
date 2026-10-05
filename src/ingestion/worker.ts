import { randomUUID,createHash } from "node:crypto";
import type { Pool,PoolClient } from "pg";
import type { SourceAdapter, IngestionOptions } from "./adapters";
import {checkSourceQuality} from "./quality";
import {regionFrom,type NormalizedFacility} from "./normalize";
export async function upsertFacility(pool:Pool, f:NormalizedFacility,shared?:PoolClient):Promise<"inserted"|"updated"> {
  const client=shared||await pool.connect();
  try {
    if(!shared)await client.query("BEGIN");
    if(f.region_id && f.sido) {
      const name=f.eup_myeon_dong || f.sigungu || f.sido;
      await client.query("INSERT INTO regions(id,slug,name,sido,sigungu,eup_myeon_dong) VALUES($1,$1,$2,$3,$4,$5) ON CONFLICT(id) DO NOTHING",[f.region_id,name,f.sido,f.sigungu,f.eup_myeon_dong]);
    }
    const existing=await client.query("SELECT id,latitude,longitude,coordinate_status,coordinate_source,coordinate_quality,attributes,normalized_address FROM facilities WHERE source_id=$1 AND source_record_id=$2",[f.source_id,f.source_record_id]);
    const previous=existing.rows[0];
    if(previous?.coordinate_status==="geocoded" && f.coordinate_status==="pending" && previous.normalized_address===f.normalized_address){
      f={...f,latitude:previous.latitude,longitude:previous.longitude,coordinate_status:"geocoded",attributes:{...Object.fromEntries(Object.entries(previous.attributes||{}).filter(([key])=>key.startsWith("좌표")||key==="행정구역출처")),...f.attributes}};
    }
    if(f.latitude!==null&&f.longitude!==null){
      const boundary=await client.query("SELECT d.name AS dong,g.name AS district FROM administrative_boundaries d JOIN administrative_boundaries g ON g.level='district' AND g.boundary && ST_PointOnSurface(d.boundary) AND ST_Covers(g.boundary,ST_PointOnSurface(d.boundary)) WHERE d.level='dong' AND d.boundary && ST_SetSRID(ST_MakePoint($1,$2),4326) AND ST_Covers(d.boundary,ST_SetSRID(ST_MakePoint($1,$2),4326)) ORDER BY d.code LIMIT 1",[f.longitude,f.latitude]);
      if(boundary.rows[0]){f={...f,...regionFrom({시도:"서울특별시",시군구:boundary.rows[0].district,행정동:boundary.rows[0].dong},null)};
        await client.query("INSERT INTO regions(id,slug,name,sido,sigungu,eup_myeon_dong) VALUES($1,$1,$2,$3,$4,$2) ON CONFLICT(id) DO NOTHING",[f.region_id,f.eup_myeon_dong,f.sido,f.sigungu]);}
    }
    const sameCoordinates=previous&&previous.latitude===f.latitude&&previous.longitude===f.longitude;
    const transformed=String(f.attributes?.["좌표처리"]||"").includes("5186");
    const entries=Object.entries({...f,
      coordinate_source:transformed?"TRANSFORMED":previous?.coordinate_status==="geocoded"&&f.coordinate_status==="geocoded"?previous.coordinate_source:f.coordinate_status==="provided"?"OFFICIAL":f.coordinate_status==="geocoded"?"GEOCODED":"UNKNOWN",
      coordinate_quality:sameCoordinates&&["SUSPECT","INVALID","VERIFIED"].includes(previous.coordinate_quality)?previous.coordinate_quality:transformed?"UNKNOWN":previous?.coordinate_status==="geocoded"&&f.coordinate_status==="geocoded"?previous.coordinate_quality:f.coordinate_status==="failed"?"INVALID":f.latitude!==null?"NORMAL":"UNKNOWN"});
    const columns=entries.map(([k])=>k);
    const values=entries.map(([k,v])=>["raw_data","attributes"].includes(k)?JSON.stringify(v):v);
    const persistedId=existing.rows[0]?.id||f.id;
    await client.query(`INSERT INTO facilities(${columns.join(",")},last_synced_at) VALUES(${values.map((_,i)=>`$${i+1}`).join(",")},now()) ON CONFLICT(source_id,source_record_id) DO UPDATE SET ${columns.filter(k=>!["id","source_id","source_record_id"].includes(k)).map(k=>`${k}=EXCLUDED.${k}`).join(",")},last_synced_at=now(),updated_at=now()`,values);
    if(f.latitude===null) await client.query("INSERT INTO geocoding_jobs(facility_id,status) VALUES($1,'pending') ON CONFLICT(facility_id) DO NOTHING",[persistedId]);
    if(previous && previous.normalized_address!==f.normalized_address && f.latitude===null)await client.query("UPDATE geocoding_jobs SET status='pending',attempts=0,last_error=NULL,updated_at=now() WHERE facility_id=$1",[persistedId]);
    await client.query(`INSERT INTO duplicate_candidates(facility_id,candidate_id,reason)
      SELECT $1, id, 'matching normalized name and address/category' FROM facilities
      WHERE id<>$1 AND category=$2 AND normalized_name=$3 AND normalized_address=$4 AND normalized_address<>''
      AND (location IS NULL OR $5::float8 IS NULL OR ST_DWithin(location,ST_SetSRID(ST_MakePoint($6,$5),4326)::geography,100))
      ON CONFLICT DO NOTHING`,[persistedId,f.category,f.normalized_name,f.normalized_address,f.latitude,f.longitude]);
    if(!shared)await client.query("COMMIT"); return existing.rowCount ? "updated":"inserted";
  } catch(e) { if(!shared)await client.query("ROLLBACK"); throw e; } finally { if(!shared)client.release(); }
}
export async function ingest(pool:Pool, adapter:SourceAdapter, options:IngestionOptions={}) {
  const source=adapter.source;
  await pool.query("INSERT INTO facility_sources(id,name,provider,url,license,adapter) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,provider=EXCLUDED.provider,url=EXCLUDED.url,license=EXCLUDED.license",[source.id,source.name,source.provider,source.url,source.license,source.adapter]);
  const id=randomUUID(); await pool.query("INSERT INTO ingestion_runs(id,source_id,status) VALUES($1,$2,'running')",[id,source.id]);
  const counts={received:0,inserted:0,updated:0,skipped:0,failed:0}; const errors:string[]=[]; let fatal=false;
  const staged:{original:string;facility:NormalizedFacility|null}[]=[];
  await pool.query("UPDATE facility_sources SET last_attempt_at=now() WHERE id=$1",[source.id]);
  try {
    for await(const batch of adapter.fetch(options))for(const row of batch){
      counts.received++;const original=JSON.stringify(row);
      try{staged.push({original,facility:adapter.normalize(row,options)});}
      catch{staged.push({original,facility:null});counts.failed++;if(errors.length<5)errors.push(`Record ${counts.received}: validation failed (raw input was not logged)`);}
    }
    const previous=(await pool.query("SELECT count(*)::int AS count FROM facilities WHERE source_id=$1",[source.id])).rows[0].count;
    const policy=(await pool.query("SELECT drop_threshold FROM facility_sources WHERE id=$1",[source.id])).rows[0];
    if(!counts.received)throw new Error("Provider returned zero records; existing data was preserved");
    const valid=new Set(staged.filter(r=>r.facility).map(r=>r.facility!.source_record_id)).size;
    if(previous>0&&valid<previous*policy.drop_threshold)throw new Error("Source count dropped below its configured threshold; quarantined, existing data was preserved");
    const client=await pool.connect();
    try{
      await client.query("BEGIN");
      for(const row of staged){
        await client.query("INSERT INTO source_records(source_id,raw_hash,raw_data) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",[source.id,createHash("sha256").update(row.original).digest("hex"),row.original]);
        if(row.facility)counts[await upsertFacility(pool,row.facility,client)]++;
      }
      await checkSourceQuality(client,source.id);
      await client.query("COMMIT");
    }catch{await client.query("ROLLBACK");counts.inserted=0;counts.updated=0;throw new Error("Database apply failed; transaction rolled back and existing data was preserved");}
    finally{client.release();}
  }catch(e){fatal=true;errors.push(e instanceof Error&&!/https?:|key|token|password/i.test(e.message)?e.message:"Source fetch failed; existing data was preserved");}
  const status=fatal || (counts.failed>0 && counts.inserted+counts.updated===0)?"failed":counts.failed?"partial":"success";
  await pool.query("UPDATE ingestion_runs SET finished_at=now(),status=$2,records_received=$3,records_inserted=$4,records_updated=$5,records_skipped=$6,records_failed=$7,error_summary=$8 WHERE id=$1",[id,status,counts.received,counts.inserted,counts.updated,counts.skipped,counts.failed,errors.join("; ")||null]);
  if(status!=="failed") await pool.query("UPDATE facility_sources SET last_synced_at=now(),last_success_at=CASE WHEN $2='success' THEN now() ELSE last_success_at END WHERE id=$1",[source.id,status]);
  return {id,status,...counts};
}
