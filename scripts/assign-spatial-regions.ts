import './env';
import {getPool} from '../src/db/connection';
import {regionFrom} from '../src/ingestion/normalize';
const p=getPool();try{
 const rows=(await p.query("SELECT d.code,d.name,g.name AS district,ST_AsGeoJSON(d.boundary) AS geometry FROM administrative_boundaries d JOIN administrative_boundaries g ON g.level='district' AND g.boundary && ST_PointOnSurface(d.boundary) AND ST_Covers(g.boundary,ST_PointOnSurface(d.boundary)) WHERE d.level='dong' ORDER BY d.code")).rows;
 let changed=0;for(const row of rows){const r=regionFrom({'시도':'서울특별시','시군구':row.district,'행정동':row.name},null);
 await p.query("INSERT INTO regions(id,slug,name,sido,sigungu,eup_myeon_dong,boundary) VALUES($1,$1,$2,$3,$4,$2,ST_SetSRID(ST_GeomFromGeoJSON($5),4326)) ON CONFLICT(id) DO UPDATE SET boundary=EXCLUDED.boundary",[r.region_id,row.name,r.sido,r.sigungu,row.geometry]);
 const u=await p.query("UPDATE facilities f SET sido='서울특별시',sigungu=$2,eup_myeon_dong=$3,region_id=$4,attributes=attributes||jsonb_build_object('행정구역출처','서울시 공식 지도 경계: 설치 좌표 기준') WHERE f.location && ST_SetSRID(ST_GeomFromGeoJSON($1),4326)::geography AND ST_Covers(ST_SetSRID(ST_GeomFromGeoJSON($1),4326),f.location::geometry)",[row.geometry,row.district,row.name,r.region_id]);changed+=u.rowCount||0;
 }
 const districts=(await p.query("SELECT name,ST_AsGeoJSON(boundary) AS geometry FROM administrative_boundaries WHERE level='district' ORDER BY name")).rows;
 for(const row of districts){const r=regionFrom({시도:"서울특별시",시군구:row.name},null);
  await p.query("INSERT INTO regions(id,slug,name,sido,sigungu,boundary) VALUES($1,$1,$2,$3,$2,ST_SetSRID(ST_GeomFromGeoJSON($4),4326)) ON CONFLICT(id) DO UPDATE SET boundary=EXCLUDED.boundary",[r.region_id,row.name,r.sido,row.geometry]);
  await p.query("UPDATE facilities f SET sido='서울특별시',sigungu=$2,eup_myeon_dong=NULL,region_id=$3 WHERE f.sigungu IS NULL AND f.location && ST_SetSRID(ST_GeomFromGeoJSON($1),4326)::geography AND ST_Covers(ST_SetSRID(ST_GeomFromGeoJSON($1),4326),f.location::geometry)",[row.geometry,row.name,r.region_id]);
 }
 console.log(JSON.stringify({dong_boundaries_with_district:rows.length,assignments:changed}));
}finally{await p.end();}

