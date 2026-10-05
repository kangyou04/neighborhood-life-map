import "server-only";
import {getPool} from "../db/connection";
export interface SubwayStation{id:string;official_station_id:string;facility_id:string;name_ko:string;name_en:string|null;name_ja:string|null;name_zh:string|null;api_station_name:string|null;latitude:number;longitude:number;source_name:string;source_url:string;source_reference_date:string|null;last_synced_at:string;lines:{id:string;name_ko:string;name_en:string|null;realtime_line_id:string|null;external_code:string|null}[]}
export async function getSubwayStation(id:string):Promise<SubwayStation|null>{
 if(!/^\d{1,8}$/.test(id))return null;
 const r=await getPool().query(`SELECT s.*,jsonb_agg(jsonb_build_object('id',l.id,'name_ko',l.name_ko,'name_en',l.name_en,'realtime_line_id',l.realtime_line_id,'external_code',sl.external_code) ORDER BY l.id) AS lines FROM subway_stations s JOIN subway_stations sibling ON sibling.name_ko=s.name_ko AND ST_DWithin(s.location,sibling.location,500) JOIN subway_station_lines sl ON sl.station_id=sibling.id JOIN subway_lines l ON l.id=sl.line_id WHERE s.id=$1 GROUP BY s.id`,[id]);
 return r.rows[0]?JSON.parse(JSON.stringify(r.rows[0])):null;
}
