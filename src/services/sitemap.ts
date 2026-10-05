import "server-only";
import { getPool } from "@/db/connection";
import { todayKorea } from "@/lib/event-dates";
// The database creates and counts URLs; each response loads at most 10,000.
const urlQuery=`
WITH active_facilities AS (SELECT * FROM facilities WHERE coordinate_quality NOT IN ('SUSPECT','INVALID') AND NOT(category='CHILDCARE' AND COALESCE(attributes->>'운영상태','')='폐지') AND (source_id='seoul-subway' OR COALESCE(NULLIF(trim(road_address),''),NULLIF(trim(jibun_address),''),NULLIF(trim(address_detail),'')) IS NOT NULL)),
regional_facilities AS (SELECT sido,sigungu,eup_myeon_dong,category,fee_status,max(updated_at) AS updated_at FROM active_facilities GROUP BY sido,sigungu,eup_myeon_dong,category,fee_status),
regional AS (SELECT r.id AS region_key,f.category,f.fee_status,f.updated_at FROM regions r JOIN regional_facilities f ON f.sido=r.sido AND (r.sigungu IS NULL OR r.sigungu=f.sigungu) AND (r.eup_myeon_dong IS NULL OR r.eup_myeon_dong=f.eup_myeon_dong))
SELECT '/' AS path,NULL::timestamptz AS modified
UNION ALL SELECT '/sources',NULL::timestamptz
UNION ALL SELECT '/en/subway/'||s.id,f.updated_at FROM subway_stations s JOIN active_facilities f ON f.id=s.facility_id WHERE NULLIF(trim(s.name_en),'') IS NOT NULL
UNION ALL SELECT CASE WHEN source_id='seoul-subway' THEN '/subway/'||replace(slug,'subway-','') ELSE '/place/'||slug||'-'||id::text END,updated_at FROM active_facilities WHERE source_id='seoul-subway' OR COALESCE(road_address,jibun_address,address_detail) IS NOT NULL
UNION ALL SELECT '/region/'||region_key,max(updated_at) FROM regional GROUP BY region_key
UNION ALL SELECT '/region/'||region_key||'/'||CASE category WHEN 'PUBLIC_FACILITY' THEN 'free' WHEN 'POLICE' THEN 'police' WHEN 'FIRE_STATION' THEN 'fire' WHEN 'FIRE_119' THEN 'fire' WHEN 'SHADE' THEN 'shade' WHEN 'SNOW_BOX' THEN 'snow-box' WHEN 'CHILDCARE' THEN 'childcare' WHEN 'MUSEUM' THEN 'museum' WHEN 'ART_MUSEUM' THEN 'art-museum' WHEN 'COMMUNITY_CENTER' THEN 'community-center' WHEN 'DISTRICT_OFFICE' THEN 'district-office' WHEN 'SUBWAY_STATION' THEN 'subway' ELSE 'culture' END,max(updated_at)
FROM regional WHERE category<>'PUBLIC_FACILITY' OR fee_status='FREE' GROUP BY region_key,category
UNION ALL SELECT '/region/'||region_key||'/culture',max(updated_at) FROM regional WHERE category IN ('MUSEUM','ART_MUSEUM','CULTURAL_FACILITY') GROUP BY region_key
UNION ALL SELECT '/region/'||region_key||'/free-museum',max(updated_at) FROM regional WHERE category='MUSEUM' AND fee_status='FREE' GROUP BY region_key
UNION ALL SELECT '/exhibition/'||slug||'-'||id::text,updated_at FROM events WHERE start_date IS NOT NULL AND end_date>=$1::date
UNION ALL SELECT '/region/'||region_id||'/exhibition',max(updated_at) FROM events WHERE region_id IS NOT NULL AND start_date<=$1::date AND end_date>=$1::date GROUP BY region_id
UNION ALL SELECT '/region/'||region_id||'/free-exhibition',max(updated_at) FROM events WHERE region_id IS NOT NULL AND fee_status='FREE' AND start_date<=$1::date AND end_date>=$1::date GROUP BY region_id`;
const unique=`SELECT path,max(modified) AS modified FROM (${urlQuery}) links GROUP BY path`;
export async function sitemapCount(){const result=await getPool().query(`SELECT count(*)::int AS n FROM (${unique}) urls`,[todayKorea()]);return Number(result.rows[0].n);}
export async function sitemapUrls(offset=0,limit=10000):Promise<{path:string;modified?:string}[]>{const result=await getPool().query(`${unique} ORDER BY path LIMIT $2 OFFSET $3`,[todayKorea(),limit,offset]);return result.rows.map(r=>({path:r.path,modified:r.modified?new Date(r.modified).toISOString():undefined}));}
export async function homepageDiscovery(){
 const [categories,regions]=await Promise.all([
  getPool().query<{category:string;path:string}>(`SELECT DISTINCT ON (split_part(path,'/',4)) split_part(path,'/',4) AS category,path FROM (${unique}) urls LEFT JOIN regions r ON r.id=split_part(path,'/',3) WHERE path ~ '^/region/[^/]+/(free|police|fire|childcare|museum|art-museum|free-exhibition|subway|shade|snow-box)$' ORDER BY split_part(path,'/',4),(r.sigungu IS NULL) DESC,r.name,path`,[todayKorea()]),
  getPool().query<{slug:string;name:string;count:number}>(`SELECT r.slug,r.name,count(f.id)::int AS count FROM regions r JOIN facilities f ON f.sido=r.sido AND (r.sigungu IS NULL OR f.sigungu=r.sigungu) AND (r.eup_myeon_dong IS NULL OR f.eup_myeon_dong=r.eup_myeon_dong) WHERE f.coordinate_quality NOT IN ('SUSPECT','INVALID') AND NOT(f.category='CHILDCARE' AND COALESCE(f.attributes->>'운영상태','')='폐지') AND (f.source_id='seoul-subway' OR COALESCE(NULLIF(trim(f.road_address),''),NULLIF(trim(f.jibun_address),''),NULLIF(trim(f.address_detail),'')) IS NOT NULL) GROUP BY r.id HAVING count(f.id)>=10 ORDER BY count(f.id) DESC,r.slug LIMIT 6`)
 ]);return {categories:categories.rows,regions:regions.rows};
}
