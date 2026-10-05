import "server-only";
import {getPool} from "../db/connection";
import {parseSearch} from "../lib/categories";
import {normalizeSearchLanguage} from "../lib/search-language";
import type {SearchInput} from "../lib/validation";
export async function resolveStationSearch(input:SearchInput):Promise<SearchInput>{
 if(!input.q||input.lat!==undefined)return input;
 const raw=input.q.trim(),anchor=raw.match(/\bnear\s+(.+)$/i)?.[1]||raw;
 const candidate=anchor.replace(/\bstation\b/ig,'').replace(/역$/,'').replace(/[\s.\-]/g,'').toLowerCase();if(!candidate)return input;
 const r=await getPool().query(`SELECT name_ko,latitude,longitude FROM subway_stations WHERE location IS NOT NULL AND (regexp_replace(lower(name_ko),'[[:space:].-]','','g')=$1 OR regexp_replace(lower(name_en),'[[:space:].-]','','g')=$1 OR EXISTS(SELECT 1 FROM unnest(aliases) a WHERE regexp_replace(lower(a),'[[:space:].-]','','g')=$1)) ORDER BY id LIMIT 1`,[candidate]);
 const station=r.rows[0];if(!station)return input;
 const near=/\bnear\b/i.test(raw),prefix=near?raw.slice(0,raw.toLowerCase().lastIndexOf('near')).trim():'';
 const intent=parseSearch(prefix,input.category);
 return {...input,q:near?normalizeSearchLanguage(prefix):station.name_ko,category:input.categories?input.category:input.category||intent.category?.key||(intent.eventSearch?'exhibition':'subway'),lat:station.latitude,lng:station.longitude,radius:500,free:intent.freeOnly?'1':input.free};
}
