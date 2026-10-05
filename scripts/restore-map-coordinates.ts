import "./env";
import { readRecords } from "../src/ingestion/files";
import { field,normalizedText } from "../src/ingestion/normalize";
import { getPool } from "../src/db/connection";
const pool=getPool();const counts={snow:0,fire:0,centers:0,unmatched:0,invalid:0};
async function transform(x:number,y:number){
  if(!Number.isFinite(x)||!Number.isFinite(y)||x<100000||x>300000||y<500000||y>600000)return null;
  const result=await pool.query("SELECT ST_X(p) AS longitude,ST_Y(p) AS latitude FROM (SELECT ST_Transform(ST_SetSRID(ST_MakePoint($1,$2),5186),4326) AS p) t",[x,y]);
  const point=result.rows[0];if(point.latitude<37.3||point.latitude>37.8||point.longitude<126.6||point.longitude>127.3)return null;return point;
}
async function save(id:string,point:{latitude:number;longitude:number},attributes:Record<string,unknown>){
  await pool.query("UPDATE facilities SET latitude=$2,longitude=$3,coordinate_status='geocoded',attributes=attributes||$4::jsonb,updated_at=now() WHERE id=$1",[id,point.latitude,point.longitude,JSON.stringify(attributes)]);
  await pool.query("UPDATE geocoding_jobs SET status='success',last_error=NULL,updated_at=now() WHERE facility_id=$1",[id]);
}
try{
  for(const r of await readRecords("data/official/snow.json")){
    const identity=`${field(r,"mgc_nm")||""}|${field(r,"sbox_num")||""}`;
    const match=await pool.query("SELECT id FROM facilities WHERE source_id='snow' AND source_record_id=$1",[identity]);
    const point=await transform(Number(r.g2_xmin)/1000,Number(r.g2_ymin)/1000);
    if(!point){counts.invalid++;continue;}if(match.rowCount!==1){counts.unmatched++;continue;}
    await save(match.rows[0].id,point,{좌표처리:"원본 좌표 /1000 → EPSG:5186 → WGS84 (주소 교차 검증 기반 추정)",좌표원본URL:"https://data.seoul.go.kr/dataList/OA-22648/S/1/datasetView.do"});counts.snow++;
  }
  const records=await readRecords("data/official/seoul-fire-locations.csv");
  const names=new Map(records.map(r=>[field(r,"서ㆍ센터ID"),field(r,"서ㆍ센터명")]));
  for(const r of records){
    const name=field(r,"서ㆍ센터명"),kind=field(r,"유형구분명");
    const category=kind==="소방서"?"FIRE_STATION":name?.endsWith("119안전센터")?"FIRE_119":null;
    if(!category)continue;
    const parent=names.get(field(r,"상위서ㆍ센터ID"));
    const matches=await pool.query("SELECT id,management_agency FROM facilities WHERE sido='서울특별시' AND category=$1 AND normalized_name=$2",[category,normalizedText(name!)]);
    const rows=matches.rows.filter(f=>category==="FIRE_STATION"||f.management_agency===parent);
    if(rows.length!==1){counts.unmatched++;continue;}
    const point=await transform(Number(r.X좌표),Number(r.Y좌표));if(!point){counts.invalid++;continue;}
    await save(rows[0].id,point,{좌표처리:"공식 ITRF2000_MTM (TM20만60만, 중부원점) → EPSG:5186 → WGS84",좌표원본URL:"https://data.seoul.go.kr/dataList/OA-21072/S/1/datasetView.do",좌표원본기관ID:field(r,"서ㆍ센터ID")});counts[category==="FIRE_STATION"?"fire":"centers"]++;
  }
  console.log(JSON.stringify(counts));
}finally{await pool.end();}
