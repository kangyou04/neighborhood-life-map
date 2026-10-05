import "./env";
import { randomUUID } from "node:crypto";
import { mkdir,writeFile } from "node:fs/promises";
import { getPool } from "../src/db/connection";
const pool=getPool();
try {
 const totals=(await pool.query(`SELECT count(*)::int AS total,count(location)::int AS coordinates,
 count(*) FILTER(WHERE location IS NULL)::int AS missing_coordinates,
 count(*) FILTER(WHERE coordinate_quality='SUSPECT')::int AS suspect,
 count(*) FILTER(WHERE coordinate_quality='INVALID')::int AS invalid,
 count(*) FILTER(WHERE road_address IS NULL AND jibun_address IS NULL AND address_detail IS NULL)::int AS missing_address,
 count(*) FILTER(WHERE phone IS NULL)::int AS missing_phone
 FROM facilities WHERE source_id='snow'`)).rows[0];
 const districts=(await pool.query(`SELECT b.code,b.name,count(f.id)::int AS total FROM administrative_boundaries b LEFT JOIN facilities f ON f.source_id='snow' AND f.location && b.boundary::geography AND ST_Covers(b.boundary,f.location::geometry) WHERE b.level='district' GROUP BY b.code,b.name ORDER BY b.name`)).rows;
 const dongs=(await pool.query(`SELECT b.code,b.name,count(f.id)::int AS total FROM administrative_boundaries b LEFT JOIN facilities f ON f.source_id='snow' AND f.location && b.boundary::geography AND ST_Covers(b.boundary,f.location::geometry) WHERE b.level='dong' GROUP BY b.code,b.name ORDER BY b.code`)).rows;
 const outside=(await pool.query(`SELECT f.id,f.name,f.management_agency,f.latitude,f.longitude FROM facilities f WHERE f.source_id='snow' AND f.location IS NOT NULL AND NOT EXISTS(SELECT 1 FROM administrative_boundaries b WHERE b.level='district' AND f.location && b.boundary::geography AND ST_Covers(b.boundary,f.location::geometry)) ORDER BY f.id`)).rows;
 const duplicates=(await pool.query(`SELECT count(*)::int AS groups,COALESCE(sum(n-1),0)::int AS extra_rows FROM (SELECT count(*) AS n FROM facilities WHERE source_id='snow' GROUP BY latitude,longitude,name HAVING count(*)>1) d`)).rows[0];
 // Independent OFFICIAL/NORMAL facility coordinates, exact road name + house number.
 // Do not use managing agency as the physical district or accept partial house-number matches.
 const controls=(await pool.query(`WITH snow AS (
 SELECT f.*,regexp_match(COALESCE(address_detail,road_address,''),'([가-힣0-9]+(?:로|길))\\s*([0-9]+(?:-[0-9]+)?)(?:[^0-9-]|$)') AS address FROM facilities f WHERE source_id='snow'), reference_points AS (
 SELECT f.*,regexp_match(road_address,'([가-힣0-9]+(?:로|길))\\s*([0-9]+(?:-[0-9]+)?)(?:[^0-9-]|$)') AS address FROM facilities f WHERE source_id<>'snow' AND coordinate_source='OFFICIAL' AND coordinate_quality='NORMAL' AND location IS NOT NULL)
 SELECT s.id,s.name,s.address,round(ST_Distance(s.location,r.location)::numeric,1)::float8 AS distance_m,r.id AS reference_id,r.source_name AS reference_source FROM snow s
 JOIN administrative_boundaries b ON b.level='district' AND s.location && b.boundary::geography AND ST_Covers(b.boundary,s.location::geometry)
 JOIN reference_points r ON s.address=r.address AND ST_Covers(b.boundary,r.location::geometry)
 WHERE s.address IS NOT NULL AND s.location IS NOT NULL ORDER BY s.id,r.id`)).rows;
 const distinct=[...new Map(controls.map(r=>[r.id,r])).values()];
 const bins={"0-30":0,"30-100":0,"100-300":0,"300+":0};
 for(const r of distinct){const d=Number(r.distance_m);bins[d<30?"0-30":d<100?"30-100":d<300?"100-300":"300+"]++;}
 const report={checked_at:new Date().toISOString(),source_id:"snow",totals,districts,dongs,outside,duplicates,address_check:{method:"Exact road/house number and same physical district against other official source coordinates. A comparison is not proof of identical entrance/location.",sample:distinct.length,bins,controls:distinct},coordinate_system:{status:"UNCONFIRMED",transformation:"raw /1000, assumed EPSG:5186 to EPSG:4326",quality:"UNKNOWN",technical_debt:"Official snow source CRS and units must be confirmed before independent verification."},boundary_source:"https://map.seoul.go.kr/smgis/webs/jsp/hybridmap/js/templateMap/boundaryData.js",boundary_reference_date:null};
 await pool.query("INSERT INTO data_quality_runs(id,source_id,report) VALUES($1,'snow',$2)",[randomUUID(),JSON.stringify(report)]);
 await mkdir("docs/data-quality",{recursive:true});await writeFile("docs/data-quality/snow-baseline.json",JSON.stringify(report,null,2));
 console.log(JSON.stringify({totals,outside:outside.length,districts:districts.length,dongs:dongs.length,duplicates,address_sample:distinct.length,bins}));
}finally{await pool.end();}

