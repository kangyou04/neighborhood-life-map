import "./env";
import {readFile} from "node:fs/promises";
import ExcelJS from "exceljs";
import {getPool} from "../src/db/connection";
import {sources} from "../src/ingestion/sources";
import {baseFacility,stableId} from "../src/ingestion/normalize";
import {ingest} from "../src/ingestion/worker";
import type {SourceAdapter} from "../src/ingestion/adapters";
const norm=(s:string)=>s.replace(/^0+(?=\d)/,'').replace(/호선$/,'').replace('공항철도1','공항철도').replace('경의선','경의중앙선').replace('수도권 광역급행철도','GTX-A');
const code=(s:string)=>s.replace(/^0+(?=\d)/,'');
const masters=JSON.parse(await readFile('data/official/subway-master.json','utf8')) as Record<string,string>[];
const names=JSON.parse(await readFile('data/official/subway-lines.json','utf8')) as Record<string,string>[];
const wb=new ExcelJS.Workbook();await wb.xlsx.readFile('data/official/subway-stations-20260902.xlsx');
const realtime:Record<string,string>[]=[];wb.worksheets[0].eachRow((r,i)=>{if(i>1)realtime.push({line:String(r.getCell(1).value),id:String(r.getCell(2).value),name:String(r.getCell(3).value),lineName:String(r.getCell(4).value)});});
const nameFor=(r:Record<string,string>)=>names.find(n=>code(n['전철역코드'])===code(r['역사_ID']))||null;
const adapter:SourceAdapter={source:sources['seoul-subway'],fetch:async function*(){yield masters;},normalize(r){
 const f=baseFacility(r,sources['seoul-subway'],'SUBWAY_STATION',String(r['역사명']),String(r['역사_ID']),null);
 const n=nameFor(r as Record<string,string>);f.slug=`subway-${r['역사_ID']}`;f.attributes={노선:r['호선'],영문역명:n?.['전철명명(영문)']||'',자료갱신일:'2026-10-02',역명출처:'https://data.seoul.go.kr/dataList/OA-15442/S/1/datasetView.do'};return f;
}};
const p=getPool();try{
 const run=await ingest(p,adapter);if(run.status!=='success')throw new Error('Static subway ingestion did not complete');
 const c=await p.connect();try{await c.query('BEGIN');
 for(const r of masters){const n=nameFor(r),id=r['역사_ID'],line=norm(r['호선']);const name=r['역사명'];
 const live=realtime.find(x=>norm(x.lineName)===norm(n?.["호선"]||r["호선"])&&x.name.replace(/역$/,'')===name.replace(/역$/,''));
 const en=n?.['전철명명(영문)']||null;const aliases=en?[en,en.replace(/[.\-]/g,''),en.replace(/Univ\.?/,'University'),`${en} Station`]:[];
 if(name==='홍대입구')aliases.push('Hongdae','Hongdae Station','Hongik University','Hongik Univ');if(name==='서울'||name==='서울역')aliases.push('Seoul','Seoul Station');
 await c.query('INSERT INTO subway_lines(id,name_ko,name_en,realtime_line_id,source_url) VALUES($1,$2,$3,$4,$5) ON CONFLICT(id) DO UPDATE SET realtime_line_id=EXCLUDED.realtime_line_id,last_synced_at=now()',[line,r['호선'],/^\d+$/.test(line)?`Line ${line}`:null,live?.line||null,sources['seoul-subway'].url]);
 await c.query(`INSERT INTO subway_stations(id,official_station_id,facility_id,name_ko,name_en,name_ja,name_zh,api_station_name,latitude,longitude,aliases,source_name,source_url) VALUES($1,$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT(id) DO UPDATE SET name_ko=EXCLUDED.name_ko,name_en=EXCLUDED.name_en,name_ja=EXCLUDED.name_ja,name_zh=EXCLUDED.name_zh,api_station_name=EXCLUDED.api_station_name,latitude=EXCLUDED.latitude,longitude=EXCLUDED.longitude,aliases=EXCLUDED.aliases,last_synced_at=now()`,[id,stableId(`seoul-subway:${id}`),name,en,n?.['전철명명(일문)']&&!n['전철명명(일문)'].includes('?')?n['전철명명(일문)']:null,n?.['전철명명(중문)']&&!n['전철명명(중문)'].includes('?')?n['전철명명(중문)']:null,live?.name||null,Number(r['위도'])||null,Number(r['경도'])||null,[...new Set(aliases)],sources['seoul-subway'].name,sources['seoul-subway'].url]);
 await c.query('UPDATE subway_lines SET api_line_name=$2 WHERE id=$1',[line,live?.lineName||null]);
 await c.query('INSERT INTO subway_station_lines(station_id,line_id,realtime_station_id,external_code) VALUES($1,$2,$3,$4) ON CONFLICT(station_id,line_id) DO UPDATE SET realtime_station_id=EXCLUDED.realtime_station_id,external_code=EXCLUDED.external_code',[id,line,live?.id||null,n?.['외부코드']||null]);
 }
 await c.query('COMMIT');}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
 console.log(JSON.stringify({ingestion:run,status:(await p.query('SELECT count(*)::int AS stations,count(location)::int AS coordinates,count(name_en)::int AS english_names FROM subway_stations')).rows[0]}));
}finally{await p.end();}

