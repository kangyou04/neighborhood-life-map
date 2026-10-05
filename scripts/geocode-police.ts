import "./env";
import { readFile,appendFile } from "node:fs/promises";
import { setTimeout } from "node:timers/promises";
import { getPool } from "../src/db/connection";
import { normalizedText } from "../src/ingestion/normalize";
type Match={lat:string;lon:string;place_rank:number;osm_type:string;osm_id:number;display_name:string;address:Record<string,string>};
const cacheFile="data/official/police-geocoding.jsonl",cache=new Map<string,Match[]>(),pool=getPool();
try{for(const line of (await readFile(cacheFile,"utf8")).trim().split("\n").filter(Boolean)){const row=JSON.parse(line);cache.set(row.address,row.results);}}catch(e){if((e as NodeJS.ErrnoException).code!=="ENOENT")throw e;}
let checked=0,updated=0,unmatched=0;const started=Date.now();
try{
  const rows=(await pool.query("SELECT id,name,road_address,sigungu FROM facilities WHERE category='POLICE' AND latitude IS NULL AND road_address IS NOT NULL ORDER BY CASE WHEN road_address LIKE '서울%' THEN 0 ELSE 1 END,id")).rows;
  for(const f of rows){
    const address=String(f.road_address),road=address.match(/([가-힣\d·]+(?:로|길))\s*(\d+(?:-\d+)?)(?:\s|$|\()/);if(!road){unmatched++;checked++;continue;}
    let results=cache.get(address);
    if(!results&&process.argv.includes("--cached-only")){unmatched++;checked++;continue;}
    if(!results){
      const url=new URL("https://nominatim.openstreetmap.org/search");url.search=new URLSearchParams({q:address,format:"jsonv2",addressdetails:"1",limit:"2",countrycodes:"kr"}).toString();
      const response=await fetch(url,{headers:{"User-Agent":"NeighborhoodLifeMap/0.1 (one-time public police address validation)","Accept-Language":"ko"},signal:AbortSignal.timeout(15000)});
      if(!response.ok)throw new Error(`Geocoding stopped: HTTP ${response.status}`);
      results=await response.json() as Match[];cache.set(address,results);
      await appendFile(cacheFile,JSON.stringify({address,results,retrieved_at:new Date().toISOString(),source:"https://nominatim.openstreetmap.org",license:"ODbL-1.0"})+"\n");
      await setTimeout(1100);
    }
    const matches=results.filter(r=>r.place_rank>=28&&r.address?.country_code==="kr"&&r.address.house_number===road[2]&&normalizedText(r.address.road||"")===normalizedText(road[1])&&(!f.sigungu||String(r.display_name).includes(f.sigungu))&&Number(r.lat)>=33&&Number(r.lat)<=39.5&&Number(r.lon)>=124&&Number(r.lon)<=132);
    if(matches.length===1){const r=matches[0];await pool.query("UPDATE facilities SET latitude=$2,longitude=$3,coordinate_status='geocoded',attributes=attributes||$4::jsonb,updated_at=now() WHERE id=$1 AND latitude IS NULL",[f.id,Number(r.lat),Number(r.lon),JSON.stringify({좌표출처:"OpenStreetMap contributors (ODbL)",좌표원본URL:`https://www.openstreetmap.org/${r.osm_type}/${r.osm_id}`,좌표처리:"도로명·건물번호·시군구 정확 일치 주소 대조",좌표확인일:new Date().toISOString().slice(0,10)})]);await pool.query("UPDATE geocoding_jobs SET status='success',last_error=NULL,updated_at=now() WHERE facility_id=$1",[f.id]);updated++;}else unmatched++;
    checked++;if(checked%25===0)console.log(JSON.stringify({checked,updated,unmatched,remaining:rows.length-checked,seconds:Math.round((Date.now()-started)/1000)}));
  }
  console.log(JSON.stringify({checked,updated,unmatched,complete:true}));
}finally{await pool.end();}
