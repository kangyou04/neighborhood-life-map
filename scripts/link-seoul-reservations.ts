import "./env";
import { parseArgs } from "node:util";
import { createHash } from "node:crypto";
import { readRecords } from "../src/ingestion/files";
import { field,normalizedText } from "../src/ingestion/normalize";
import { safeWebUrl } from "../src/lib/validation";
import { getPool } from "../src/db/connection";
const {values}=parseArgs({options:{file:{type:"string",default:"data/official/seoul-reservations.json"}}});
const pool=getPool();let archived=0,linked=0;
try{
  await pool.query("INSERT INTO facility_sources(id,name,provider,url,license,adapter) VALUES('seoul-reservations','서울시 공공서비스예약(종합) 정보','서울특별시','https://data.seoul.go.kr/dataList/OA-20497/S/1/datasetView.do','공공누리 제1유형: 출처표시','ReservationLinker') ON CONFLICT DO NOTHING");
  const candidates=new Map<string,Set<string>>();
  const records=await readRecords(values.file!);
  if(!records.length)throw new Error("Empty reservation snapshot; existing links preserved");
  for(const raw of records){
    const original=JSON.stringify(raw);
    await pool.query("INSERT INTO source_records(source_id,raw_hash,raw_data) VALUES('seoul-reservations',$1,$2) ON CONFLICT DO NOTHING",[createHash("sha256").update(original).digest("hex"),original]);archived++;
    const url=safeWebUrl(field(raw,"svcurl")),name=field(raw,"placenm"),x=Number(raw.x),y=Number(raw.y);
    const end=Number(raw.rcptenddt);
    if(!url||!name||new URL(url).hostname!=="yeyak.seoul.go.kr"||field(raw,"svcstatnm")!=="접수중"||!Number.isFinite(end)||end<Date.now()||!Number.isFinite(x)||!Number.isFinite(y))continue;
    const matches=await pool.query("SELECT id FROM facilities WHERE normalized_name=$1 AND latitude BETWEEN $2-0.0005 AND $2+0.0005 AND longitude BETWEEN $3-0.0005 AND $3+0.0005",[normalizedText(name),y,x]);
    if(matches.rowCount!==1)continue;
    const id=matches.rows[0].id;const urls=candidates.get(id)||new Set<string>();urls.add(url);candidates.set(id,urls);
  }
  // Multiple offers cannot be represented faithfully by a single booking button.
  await pool.query("UPDATE facilities SET reservation_url=NULL,attributes=attributes-'예약정보출처'-'예약원본URL' WHERE attributes->>'예약정보출처'='서울시 공공서비스예약'");
  for(const [id,urls] of candidates)if(urls.size===1){const url=[...urls][0];const result=await pool.query("UPDATE facilities SET reservation_url=$2,attributes=attributes||$3::jsonb WHERE id=$1 AND reservation_url IS NULL",[id,url,JSON.stringify({예약정보출처:"서울시 공공서비스예약",예약원본URL:"https://data.seoul.go.kr/dataList/OA-20497/S/1/datasetView.do"})]);linked+=result.rowCount||0;}
  console.log(JSON.stringify({archived,linked,ambiguous:[...candidates.values()].filter(x=>x.size>1).length}));
}finally{await pool.end();}
