import {resolveStationSearch} from "./subway-search";
import "server-only";
import { getPool } from "@/db/connection";
import { parseSearch } from "@/lib/categories";
import { dateRange,todayKorea } from "@/lib/event-dates";
import type { Exhibition } from "@/lib/event-types";
import type { SearchInput } from "@/lib/validation";
// Explicit projection keeps original provider payloads on the server.
const columns="id,slug,title,facility_id,region_id,venue_name,description,to_char(start_date,'YYYY-MM-DD') AS start_date,to_char(end_date,'YYYY-MM-DD') AS end_date,start_time,end_time,fee_status,fee_text,reservation_required,road_address,jibun_address,latitude,longitude,phone,official_url,reservation_url,image_url,organizer,source_name,source_url,source_license,to_char(source_reference_date,'YYYY-MM-DD') AS source_reference_date,last_synced_at,updated_at";
export async function searchEvents(input:SearchInput,regionId?:string,facilityId?:string,limit=24){
  input=await resolveStationSearch(input);
  const range=dateRange(input.period||parseSearch(input.q).period),where:string[]=[],values:unknown[]=[];
  const bind=(value:unknown)=>{values.push(value);return `$${values.length}`;};
  where.push(`start_date<=${bind(range.end)}::date AND end_date>=${bind(range.start)}::date`);
  if(input.category==="free-exhibition"||input.free||parseSearch(input.q).freeOnly)where.push("fee_status='FREE'");
  regionId=regionId||input.region;
  if(regionId)where.push(`region_id=${bind(regionId)}`);if(facilityId)where.push(`facility_id=${bind(facilityId)}::uuid`);
  const terms=input.q.replace(/무료|전시회?|이번\s*주말|이번\s*주|이번\s*달|현재/g," ").trim().split(/\s+/).filter(Boolean);
  for(const term of terms)where.push(`concat_ws(' ',title,venue_name,road_address,jibun_address) ILIKE ${bind(`%${term.replace(/[\\%_]/g,"\\$&")}%`)}`);
  let distance="NULL::float8",order="start_date,title,id";
  if(input.lat!==undefined&&input.lng!==undefined){const point=`ST_SetSRID(ST_MakePoint(${bind(input.lng)},${bind(input.lat)}),4326)::geography`;distance=`ST_Distance(location,${point})`;where.push(`ST_DWithin(location,${point},${bind(input.radius||1000)})`);order="distance_m,id";}
  if(input.bbox){const [w,s,e,n]=input.bbox.split(",").map(Number);where.push(`ST_Intersects(location,ST_MakeEnvelope(${bind(w)},${bind(s)},${bind(e)},${bind(n)},4326)::geography)`);}
  const clause=`WHERE ${where.join(" AND ")}`;
  try{const pool=getPool();const count=await pool.query(`SELECT count(*)::int AS total FROM events ${clause}`,values);const rows=await pool.query(`SELECT ${columns},${distance} AS distance_m FROM events ${clause} ORDER BY ${order} LIMIT ${bind(limit)} OFFSET ${bind((input.page-1)*limit)}`,values);return {events:JSON.parse(JSON.stringify(rows.rows)) as Exhibition[],total:Number(count.rows[0].total),available:true};}catch{return {events:[] as Exhibition[],total:0,available:false};}
}
export async function getEvent(slugId:string){const id=slugId.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/)?.[1];if(!id)return null;try{const result=await getPool().query(`SELECT ${columns} FROM events WHERE id=$1::uuid`,[id]);return JSON.parse(JSON.stringify(result.rows[0]||null)) as Exhibition|null;}catch(error){throw error;}}
export async function eventSitemap(){const result=await getPool().query("SELECT id,slug,region_id,fee_status,updated_at FROM events WHERE end_date >= $1::date AND start_date IS NOT NULL",[todayKorea()]);return result.rows;}
