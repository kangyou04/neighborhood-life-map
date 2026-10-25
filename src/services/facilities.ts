import {resolveStationSearch} from "./subway-search";
import "server-only";
import {cache} from "react";
import {unstable_cache} from "next/cache";
import { sql } from "drizzle-orm";
import { getDb } from "../db/connection";
import { todayKorea } from "../lib/event-dates";
import { parseSearch,categoryByKey } from "../lib/categories";
import { searchSchema, type SearchInput } from "../lib/validation";
import type { Facility, Region, SearchResult } from "../lib/types";
import {databaseSelection,searchDiscovery} from "./discovery";
import {discoverySelection} from "../lib/discovery";
export const PAGE_SIZE=24;
const publicFields=sql.raw("f.id,f.source_id,f.name,f.slug,f.category,f.subcategory,f.region_id,f.sido,f.sigungu,f.eup_myeon_dong,f.road_address,f.jibun_address,f.address_detail,f.latitude,f.longitude,f.coordinate_status,f.coordinate_source,f.coordinate_quality,f.phone,f.is_free,f.fee_text,f.fee_status,f.attributes,f.weekday_hours,f.weekend_hours,f.closed_days,f.homepage_url,f.reservation_url,f.management_agency,f.source_name,f.source_url,f.source_license,f.source_reference_date,f.last_synced_at,f.updated_at");
const freeFacilities=sql`(f.category IN ('PUBLIC_FACILITY','MUSEUM','ART_MUSEUM','CULTURAL_FACILITY') AND f.fee_status='FREE')`;
const operatingFacility=sql`NOT (f.category='CHILDCARE' AND COALESCE(f.attributes->>'운영상태','')='폐지')`;
export function buildFacilityQuery(input:SearchInput, regionId?:string, limit=PAGE_SIZE) {
  const {category,terms,freeOnly,subtype}=parseSearch(input.q,input.category); const where=[operatingFacility,sql`f.coordinate_quality NOT IN ('SUSPECT','INVALID')`];
  if(input.categories){const filters=input.categories.split(",").map(key=>key==="free"?freeFacilities:key==="fire"||key==="119"?sql`f.category IN ('FIRE_STATION','FIRE_119')`:key==="culture"?sql`f.category IN ('MUSEUM','ART_MUSEUM','CULTURAL_FACILITY')`:sql`f.category=${categoryByKey(key)!.category}`);where.push(sql`(${sql.join(filters,sql` OR `)})`);}
  else if(category?.key==="free")where.push(freeFacilities);
  else if(category?.key==="fire")where.push(sql`f.category IN ('FIRE_STATION','FIRE_119')`);
  else if(category?.key==="culture")where.push(sql`f.category IN ('MUSEUM','ART_MUSEUM','CULTURAL_FACILITY')`);
  else if(category) where.push(sql`f.category=${category.category}`);
  if(freeOnly||input.free)where.push(sql`f.fee_status='FREE'`);
  if(input.subtype||subtype)where.push(input.categories?sql`(f.category<>'CHILDCARE' OR f.subcategory=${input.subtype||subtype})`:sql`f.subcategory=${input.subtype||subtype}`);
  regionId=regionId||input.region;
  if(regionId) where.push(sql`EXISTS(SELECT 1 FROM regions r WHERE r.id=${regionId} AND f.sido=r.sido AND (r.sigungu IS NULL OR f.sigungu=r.sigungu) AND (r.eup_myeon_dong IS NULL OR f.eup_myeon_dong=r.eup_myeon_dong))`);
  for(const term of terms) {
    const escaped=`%${term.replace(/[\\%_]/g,"\\$&")}%`;
    where.push(sql`concat_ws(' ',f.name,f.sido,f.sigungu,f.eup_myeon_dong,f.road_address,f.jibun_address) ILIKE ${escaped}`);
  }
  let distance=sql`NULL::float8`, order=sql`f.name,f.id`;
  if(input.lat!==undefined && input.lng!==undefined) {
    const point=sql`ST_SetSRID(ST_MakePoint(${input.lng},${input.lat}),4326)::geography`;
    distance=sql`ST_Distance(f.location,${point})`;
    where.push(sql`ST_DWithin(f.location,${point},${input.radius||1000})`);
    order=sql`distance_m NULLS LAST,f.id`;
  }
  if(input.bbox) {
    const [w,s,e,n]=input.bbox.split(",").map(Number);
    where.push(sql`ST_Intersects(f.location,ST_MakeEnvelope(${w},${s},${e},${n},4326)::geography)`);
  }
  const clause=where.length?sql`WHERE ${sql.join(where,sql` AND `)}`:sql``;
  if(input.bbox){
    const [w,s,e,n]=input.bbox.split(",").map(Number),x=sql`floor((f.longitude-${w})/${e-w}*8)`,y=sql`floor((f.latitude-${s})/${n-s}*8)`;
    const withinCategory=input.lat!==undefined?sql`distance_m,id`:sql`cell_rank,cell_order,id`;
    return {clause,query:sql`WITH candidates AS (SELECT ${publicFields},(SELECT count(*)::int FROM events e WHERE e.facility_id=f.id AND e.start_date<=${todayKorea()}::date AND e.end_date>=${todayKorea()}::date) AS current_exhibitions,${distance} AS distance_m,row_number() OVER (PARTITION BY f.category,${x},${y} ORDER BY f.id) AS cell_rank,md5(concat_ws(':',${x},${y})) AS cell_order FROM facilities f ${clause}),distributed AS (SELECT *,row_number() OVER (PARTITION BY category ORDER BY ${withinCategory}) AS category_rank FROM candidates) SELECT ${publicFields},f.current_exhibitions,f.distance_m FROM distributed f ORDER BY category_rank,f.category,f.id LIMIT ${limit} OFFSET ${(input.page-1)*limit}`,count:sql`SELECT count(*)::int AS total FROM facilities f ${clause}`};
  }
  return {clause,query:sql`SELECT ${publicFields},(SELECT count(*)::int FROM events e WHERE e.facility_id=f.id AND e.start_date<=${todayKorea()}::date AND e.end_date>=${todayKorea()}::date) AS current_exhibitions,${distance} AS distance_m FROM facilities f ${clause} ORDER BY ${order} LIMIT ${limit} OFFSET ${(input.page-1)*limit}`,count:sql`SELECT count(*)::int AS total FROM facilities f ${clause}`};
}
function serialize<T>(data:T):T { return JSON.parse(JSON.stringify(data)); }
async function searchDatabaseFacilities(raw:unknown,regionId?:string,limit=PAGE_SIZE):Promise<SearchResult> {
  const input=await resolveStationSearch(searchSchema.parse(raw)); const query=buildFacilityQuery(input,regionId,limit);
  try {
    const db=getDb();
    const [rows,counts]=await Promise.all([db.execute(query.query),db.execute(query.count)]);
    let regions:Region[]=[];
    if(input.q.trim() && input.lat===undefined) {
      const terms=parseSearch(input.q,input.category).terms;
      if(terms.length) {
        const pattern=`%${terms.join(" ").replace(/[\\%_]/g,"\\$&")}%`;
        const r=await db.execute(sql`SELECT r.*,count(f.id)::int AS count FROM regions r JOIN facilities f ON f.region_id=r.id WHERE ${operatingFacility} AND concat_ws(' ',r.sido,r.sigungu,r.name) ILIKE ${pattern} GROUP BY r.id ORDER BY count(f.id) DESC LIMIT 8`);
        regions=r.rows as unknown as Region[];
      }
    }
    const total=Number(counts.rows[0]?.total||0);
    // Only category intent, script and count bands are retained: never query text or device coordinates.
    if(input.q&&!input.bbox&&input.lat===undefined){const intent=parseSearch(input.q,input.category);const language=/[가-힣]/.test(input.q)?"ko":/[ぁ-ゟ゠-ヿ]/.test(input.q)?"ja":/[一-鿿]/.test(input.q)?"zh":"en";
      await db.execute(sql`INSERT INTO search_metrics(day,intent,language,result_band) VALUES(current_date,${intent.eventSearch?"exhibition":intent.category?.key||"general"},${language},${total===0?"zero":total<=10?"1-10":total<=100?"11-100":"100+"}) ON CONFLICT(day,intent,language,result_band) DO UPDATE SET requests=search_metrics.requests+1`);
    }
    return serialize({facilities:rows.rows as unknown as Facility[],regions,total:Number(counts.rows[0]?.total||0),page:input.page,available:true});
  } catch { return {facilities:[],regions:[],total:0,page:input.page,available:false}; }
}
export async function searchFacilities(raw:unknown,regionId?:string,limit=PAGE_SIZE):Promise<SearchResult> {
  const input=await resolveStationSearch(searchSchema.parse(raw));
  const selected=discoverySelection(input),database=databaseSelection(input);
  if(!selected.length&&(input.categories||parseSearch(input.q,input.category).category||parseSearch(input.q,input.category).eventSearch))return searchDatabaseFacilities(input,regionId,limit);
  let externalInput={...input};
  let scope=regionId||input.region;
  if(!scope&&selected.length&&!input.bbox&&!input.viewport&&input.lat===undefined){
    const terms=parseSearch(input.q,input.category).terms;
    if(terms.length){const candidates=await getDb().execute(sql`SELECT id FROM regions WHERE name=${terms[0]} AND sigungu IS NOT NULL AND eup_myeon_dong IS NULL LIMIT 2`);if(candidates.rows.length===1)scope=String(candidates.rows[0].id);}
  }
  if(scope){
    try{
      const r=await getDb().execute(sql`SELECT r.name,r.sido,r.sigungu,min(f.longitude)::float8 AS west,min(f.latitude)::float8 AS south,max(f.longitude)::float8 AS east,max(f.latitude)::float8 AS north FROM regions r JOIN facilities f ON f.sido=r.sido AND (r.sigungu IS NULL OR f.sigungu=r.sigungu) AND (r.eup_myeon_dong IS NULL OR f.eup_myeon_dong=r.eup_myeon_dong) WHERE r.id=${scope} AND f.latitude IS NOT NULL GROUP BY r.id`);
      const region=r.rows[0];if(!region)throw new Error("Region unavailable");
      const margin=.0001;externalInput={...input,q:[input.q,region.sido,region.sigungu,region.name].filter(Boolean).filter((value,index,values)=>values.indexOf(value)===index).join(" "),bbox:[Number(region.west)-margin,Number(region.south)-margin,Number(region.east)+margin,Number(region.north)+margin].join(",")};
    }catch{if(database)return searchDatabaseFacilities(database,regionId,limit);return {facilities:[],regions:[],total:0,page:input.page,available:false,notices:["지역 범위를 확인하지 못했습니다. 지도에서 다시 선택해 주세요."]};}
  }
  const [base,extra]=await Promise.all([database?searchDatabaseFacilities({...database,page:1},regionId,limit*input.page):Promise.resolve(null),searchDiscovery({...externalInput,page:1},limit*input.page)]);
  // Interleave sources so a large original category cannot hide a newly selected layer.
  const combined:Facility[]=[];const groups=[base?.facilities||[],...Array.from(new Set(extra.facilities.map(f=>f.category))).map(category=>extra.facilities.filter(f=>f.category===category))];
  for(let i=0;groups.some(group=>i<group.length);i++)for(const group of groups)if(group[i])combined.push(group[i]);
  return {facilities:combined.slice((input.page-1)*limit,input.page*limit),total:(base?.total||0)+extra.total,regions:base?.regions||[],page:input.page,available:!!base?.available||extra.available,notices:[...(extra.notices||[]),...(base&&!base.available?["기존 시설 자료를 불러오지 못했습니다."]:[])]};
}
export async function getFacility(slugId:string,strict=true):Promise<Facility|null> {
  const id=slugId.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/)?.[1];
  if(!id) return null;
  try { const result=await getDb().execute(sql`SELECT ${publicFields} FROM facilities f WHERE id=${id}::uuid LIMIT 1`); return serialize((result.rows[0] as unknown as Facility)||null); } catch(error) { if(strict)throw error;return null; }
}
export const getRegion=cache(unstable_cache(async function getRegion(slug:string):Promise<Region|null> {
  try { const result=await getDb().execute(sql`SELECT r.*,count(f.id)::int AS count FROM regions r JOIN facilities f ON f.sido=r.sido AND (r.sigungu IS NULL OR f.sigungu=r.sigungu) AND (r.eup_myeon_dong IS NULL OR f.eup_myeon_dong=r.eup_myeon_dong) WHERE f.coordinate_quality NOT IN ('INVALID','SUSPECT') AND NOT (f.category='CHILDCARE' AND COALESCE(f.attributes->>'운영상태','')='폐지') AND r.slug=${slug} GROUP BY r.id`); return serialize((result.rows[0] as unknown as Region)||null); } catch(error) { throw error; }
},["region-lookup-v1"],{revalidate:60}));
export async function dataStatus() {
  try {
    const result=await getDb().execute(sql`SELECT s.*,(count(f.id)+(SELECT count(*) FROM events e WHERE e.source_id=s.id))::int AS count, (SELECT status FROM ingestion_runs i WHERE i.source_id=s.id ORDER BY started_at DESC LIMIT 1) AS status FROM facility_sources s LEFT JOIN facilities f ON f.source_id=s.id GROUP BY s.id ORDER BY s.id`);
    return serialize(result.rows) as {id:string;count:number;last_synced_at:string|null;status:string|null}[];
  } catch { return []; }
}

export async function childcareSubtypes(){
  const labels:Record<string,string>={PUBLIC:"국공립",PRIVATE:"민간",HOME:"가정",WORKPLACE:"직장",COOPERATIVE:"부모협동",SOCIAL_WELFARE:"사회복지법인",OTHER:"기타"};
  try{const result=await getDb().execute(sql`SELECT DISTINCT subcategory FROM facilities WHERE category='CHILDCARE' AND subcategory IS NOT NULL ORDER BY subcategory`);return result.rows.map(r=>({subcategory:String(r.subcategory),label:labels[String(r.subcategory)]||String(r.subcategory)}));}catch{return [];}
}

export async function mapAggregates(input:SearchInput,zoom:number){
 const database=databaseSelection(input);if(!database)return [];
 const {clause}=buildFacilityQuery(database);
 const bounds=input.bbox?.split(",").map(Number);
 const cell=Math.max(40075016.686/2**zoom*64/256,bounds?(bounds[2]-bounds[0])*111320/30:0,bounds?(bounds[3]-bounds[1])*111320/30:0);
 const grouping=zoom<=11?sql`COALESCE(f.sigungu,'미확인')`:sql`concat(floor(ST_X(ST_Transform(f.location::geometry,3857))/${cell}),':',floor(ST_Y(ST_Transform(f.location::geometry,3857))/${cell}))`;
 const result=await getDb().execute(sql`SELECT ${grouping} AS key,count(*)::int AS count,avg(f.latitude)::float8 AS latitude,avg(f.longitude)::float8 AS longitude,min(f.longitude)::float8 AS west,min(f.latitude)::float8 AS south,max(f.longitude)::float8 AS east,max(f.latitude)::float8 AS north,CASE WHEN count(*)=1 THEN min(f.id::text) ELSE NULL END AS facility_id,CASE WHEN count(*)<=100 THEN jsonb_agg(jsonb_build_object('id',f.id,'name',f.name) ORDER BY f.name,f.id) ELSE NULL END AS members FROM facilities f ${clause} GROUP BY 1 ORDER BY key`);
 return serialize(result.rows);
}


export async function nearbyCategoryCounts(lat:number,lng:number){
 const {clause}=buildFacilityQuery(searchSchema.parse({lat,lng,radius:500}));
 const r=await getDb().execute(sql`SELECT CASE WHEN f.category='FIRE_119' THEN 'FIRE_STATION' ELSE f.category END AS category,count(*)::int AS total,count(*) FILTER(WHERE f.fee_status='FREE')::int AS free_count FROM facilities f ${clause} AND f.category<>'SUBWAY_STATION' GROUP BY 1 ORDER BY 1`);
 return r.rows as {category:string;total:number;free_count:number}[];
}
