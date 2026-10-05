import { createHash,randomUUID } from "node:crypto";
import type { Pool } from "pg";
import type { IngestionOptions } from "./adapters";
import {checkSourceQuality} from "./quality";
import { ExhibitionAdapter } from "./exhibition-adapter";
export async function ingestEvents(pool:Pool,adapter:ExhibitionAdapter,options:IngestionOptions={}){
  const s=adapter.source,id=randomUUID(),counts={received:0,inserted:0,updated:0,failed:0};let fatal=false;
  await pool.query("INSERT INTO facility_sources(id,name,provider,url,license,adapter) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(id) DO NOTHING",[s.id,s.name,s.provider,s.url,s.license,s.adapter]);
  await pool.query("INSERT INTO ingestion_runs(id,source_id,status) VALUES($1,$2,'running')",[id,s.id]);
  await pool.query("UPDATE facility_sources SET last_attempt_at=now() WHERE id=$1",[s.id]);
  const staged:{original:string;event:ReturnType<ExhibitionAdapter["normalize"]>|null}[]=[];
  try{
    for await(const batch of adapter.fetch(options))for(const raw of batch){
      counts.received++;const original=JSON.stringify(raw);
      try{staged.push({original,event:adapter.normalize(raw,options)});}catch{counts.failed++;staged.push({original,event:null});}
    }
    const previous=(await pool.query("SELECT count(*)::int AS count FROM events WHERE source_id=$1",[s.id])).rows[0].count;
    const policy=(await pool.query("SELECT drop_threshold FROM facility_sources WHERE id=$1",[s.id])).rows[0];
    const valid=new Set(staged.filter(r=>r.event).map(r=>r.event!.source_record_id)).size;
    if(!counts.received||!valid||previous>0&&valid<previous*policy.drop_threshold)throw new Error("Source unavailable or count drop quarantined");
    const client=await pool.connect();
    try{
      await client.query("BEGIN");
      for(const row of staged){
        await client.query("INSERT INTO source_records(source_id,raw_hash,raw_data) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",[s.id,createHash("sha256").update(row.original).digest("hex"),row.original]);
        if(!row.event)continue;
        const event=row.event,keys=Object.keys(event),values=Object.entries(event).map(([k,v])=>k==="raw_data"?JSON.stringify(v):v);
        const prior=await client.query("SELECT id FROM events WHERE source_id=$1 AND source_record_id=$2",[s.id,event.source_record_id]);
        await client.query(`INSERT INTO events(${keys.join(",")},last_synced_at) VALUES(${keys.map((_,i)=>`$${i+1}`).join(",")},now()) ON CONFLICT(source_id,source_record_id) DO UPDATE SET ${keys.filter(k=>!["id","source_id","source_record_id","facility_id","region_id","latitude","longitude","road_address","jibun_address"].includes(k)).map(k=>`${k}=EXCLUDED.${k}`).join(",")},last_synced_at=now(),updated_at=now()`,values);
        counts[prior.rowCount?"updated":"inserted"]++;
      }
      await checkSourceQuality(client,s.id);await client.query("COMMIT");
    }catch{await client.query("ROLLBACK");counts.inserted=0;counts.updated=0;throw new Error("Database apply rolled back");}finally{client.release();}
  }catch{fatal=true;}
  const status=fatal||!counts.received||counts.failed===counts.received?"failed":counts.failed?"partial":"success";
  await pool.query("UPDATE ingestion_runs SET finished_at=now(),status=$2,records_received=$3,records_inserted=$4,records_updated=$5,records_failed=$6,error_summary=$7 WHERE id=$1",[id,status,counts.received,counts.inserted,counts.updated,counts.failed,status==="failed"?"Provider or validation failure; existing events preserved":null]);
  if(status!=="failed")await pool.query("UPDATE facility_sources SET last_synced_at=now(),last_success_at=CASE WHEN $2='success' THEN now() ELSE last_success_at END WHERE id=$1",[s.id,status]);return {id,status,...counts};
}
