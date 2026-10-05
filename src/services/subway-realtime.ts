import {boundedText} from "../lib/http-security";
import "server-only";
import {getPool} from "../db/connection";
import {arrivalSchema,positionSchema,validLocalizedStationName} from "../lib/subway";
const TTL_SECONDS=60,DAILY_BUDGET=950;
const pending=new Map<string,Promise<{rows:unknown[];fetched_at:string;stale:boolean;cached:boolean}>>();
export async function subwayRealtime(kind:'arrival'|'position',id:string){
 const p=getPool();let argument:string|undefined;
 if(kind==='arrival')argument=(await p.query('SELECT api_station_name FROM subway_stations WHERE id=$1',[id])).rows[0]?.api_station_name;
 else argument=(await p.query('SELECT api_line_name FROM subway_lines WHERE id=$1',[id])).rows[0]?.api_line_name;
 if(!argument)throw new Error('This station or line has no verified realtime mapping');
 const key=`subway:v3:${kind}:${argument}`;
 if(pending.has(key))return pending.get(key)!;
 const job=(async()=>{
  const cached=(await p.query('SELECT * FROM subway_api_cache WHERE key=$1',[key])).rows[0];
  if(cached?.payload&&new Date(cached.expires_at).getTime()>Date.now()){await p.query('UPDATE subway_api_cache SET hits=hits+1 WHERE key=$1',[key]);return {...cached.payload,cached:true,stale:false};}
  const stale=cached?.payload&&Date.now()-new Date(cached.fetched_at).getTime()<300000?{...cached.payload,cached:true,stale:true}:null;
  const configured=process.env.SEOUL_SUBWAY_API_BASE_URL,apiKey=process.env.SEOUL_SUBWAY_API_KEY;
  if(!configured||!apiKey)throw new Error('Realtime provider connection is not configured');
  const base=new URL(configured);
  if(base.hostname.toLowerCase()!=='swopenapi.seoul.go.kr'||base.username||base.password||base.port||!['https:','http:'].includes(base.protocol)||base.protocol==='http:'&&process.env.SEOUL_SUBWAY_ALLOW_HTTP!=='1')throw new Error('Realtime provider transport is not approved');
  const claim=await p.query(`INSERT INTO subway_api_cache(key,refreshing_until,misses) VALUES($1,now()+interval '15 seconds',1) ON CONFLICT(key) DO UPDATE SET refreshing_until=EXCLUDED.refreshing_until,misses=subway_api_cache.misses+1 WHERE COALESCE(subway_api_cache.refreshing_until,'epoch')<now() RETURNING key`,[key]);
  if(!claim.rowCount){if(stale)return stale;throw new Error('Realtime cache is refreshing');}
  try{
   const usage=await p.query(`INSERT INTO subway_api_usage(day,calls) VALUES((now() AT TIME ZONE 'Asia/Seoul')::date,1) ON CONFLICT(day) DO UPDATE SET calls=subway_api_usage.calls+1 WHERE subway_api_usage.calls<$1 RETURNING calls`,[DAILY_BUDGET]);
   if(!usage.rowCount)throw new Error('Realtime daily request budget exhausted');
   const service=kind==='arrival'?'realtimeStationArrival':'realtimePosition';
   const url=`${configured.replace(/\/$/,'')}/${encodeURIComponent(apiKey)}/json/${service}/0/1000/${encodeURIComponent(argument!)}`;
   const response=await fetch(url,{signal:AbortSignal.timeout(10000),cache:'no-store',redirect:'error'});
   if(!response.ok)throw new Error('Realtime provider request failed');
   const body=await boundedText(response,2000000);
   const data=JSON.parse(body),code=data.errorMessage?.code;
   if(code&&code!=='INFO-000'&&code!=='INFO-200')throw new Error('Realtime provider returned an error');
   const raw=kind==='arrival'?data.realtimeArrivalList:data.realtimePositionList;
   if(!Array.isArray(raw)&&code!=='INFO-200')throw new Error('Realtime provider response did not match its contract');
   const rows=(raw||[]).map((r:unknown)=>kind==='arrival'?arrivalSchema.parse(r):positionSchema.parse(r));
   const englishNames=(await p.query("SELECT name_ko,name_en,name_ja,name_zh FROM subway_stations WHERE name_en IS NOT NULL")).rows;
   const names:Record<string,string>={},localized_names:Record<string,{ja:string|null;"zh-CN":string|null}>={};
   for(const r of englishNames){names[r.name_ko]=r.name_en;const old=localized_names[r.name_ko];localized_names[r.name_ko]={ja:validLocalizedStationName(r.name_ja)||old?.ja||null,"zh-CN":validLocalizedStationName(r.name_zh)||old?.['zh-CN']||null};}
   for(const r of englishNames){const alias=r.name_ko.replace(/\([^)]*\)/g,'').trim();const candidates=englishNames.filter(n=>n.name_ko.replace(/\([^)]*\)/g,'').trim()===alias);if(alias!==r.name_ko&&!names[alias]&&new Set(candidates.map(n=>n.name_en)).size===1){names[alias]=r.name_en;localized_names[alias]=localized_names[r.name_ko];}}
   const value={rows,names,localized_names,fetched_at:new Date().toISOString(),stale:false,cached:false};
   await p.query("UPDATE subway_api_cache SET payload=$2,fetched_at=now(),last_success_at=now(),expires_at=now()+make_interval(secs=>$3),refreshing_until=NULL,last_error=NULL WHERE key=$1",[key,JSON.stringify(value),TTL_SECONDS]);return value;
  }catch{
   await p.query("UPDATE subway_api_cache SET refreshing_until=NULL,last_error='Provider unavailable or budget exhausted',errors=errors+1 WHERE key=$1",[key]);if(stale)return stale;throw new Error('Realtime information is currently unavailable');
  }
 })();pending.set(key,job);try{return await job;}finally{pending.delete(key);}
}
