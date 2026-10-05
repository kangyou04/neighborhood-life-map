import {randomUUID} from "node:crypto";
import type {Pool,PoolClient} from "pg";
export async function checkSourceQuality(db:Pick<Pool|PoolClient,"query">,source:string){
 const report=(await db.query(`SELECT count(*)::int AS total,count(location)::int AS coordinates,
 count(*) FILTER(WHERE location IS NULL)::int AS missing_coordinates,
 count(*) FILTER(WHERE coordinate_quality IN ('INVALID','SUSPECT'))::int AS invalid_or_suspect,
 count(*) FILTER(WHERE name IS NULL OR btrim(name)='')::int AS missing_name,
 count(*) FILTER(WHERE road_address IS NULL AND jibun_address IS NULL AND address_detail IS NULL)::int AS missing_address,
 count(*) FILTER(WHERE phone IS NULL)::int AS missing_phone,
 count(*) FILTER(WHERE source_reference_date IS NULL)::int AS missing_reference_date,
 count(*) FILTER(WHERE source_reference_date<current_date-365)::int AS stale_reference_date,
 min(source_reference_date) AS oldest_reference_date,max(source_reference_date) AS newest_reference_date FROM facilities WHERE source_id=$1`,[source])).rows[0];
 const eventCount=(await db.query("SELECT count(*)::int AS total,count(location)::int AS coordinates,count(*) FILTER(WHERE source_reference_date IS NULL)::int AS missing_reference_date,min(source_reference_date) AS oldest_reference_date,max(source_reference_date) AS newest_reference_date FROM events WHERE source_id=$1",[source])).rows[0];
 const eventOnly=report.total===0&&eventCount.total>0;
 if(eventOnly)Object.assign(report,eventCount,{missing_coordinates:eventCount.total-eventCount.coordinates,invalid_or_suspect:0,missing_name:0,missing_address:null,missing_phone:null,stale_reference_date:null});
 const distribution=(await db.query("SELECT sido,sigungu,eup_myeon_dong,count(*)::int AS count FROM facilities WHERE source_id=$1 GROUP BY sido,sigungu,eup_myeon_dong ORDER BY sido,sigungu,eup_myeon_dong",[source])).rows;
 const duplicates=(await db.query("SELECT count(*)::int AS groups FROM (SELECT normalized_name,normalized_address,count(*) FROM facilities WHERE source_id=$1 AND normalized_address<>'' GROUP BY normalized_name,normalized_address HAVING count(*)>1) d",[source])).rows[0].groups;
 const policy=(await db.query("SELECT expected_coverage,sync_frequency FROM facility_sources WHERE id=$1",[source])).rows[0];
 const missingDistricts=!eventOnly&&policy.expected_coverage==='SEOUL_ALL'?(await db.query("SELECT name FROM administrative_boundaries b WHERE level='district' AND NOT EXISTS(SELECT 1 FROM facilities f WHERE source_id=$1 AND sido='서울특별시' AND sigungu=b.name) ORDER BY name",[source])).rows.map(r=>r.name):[];
 const result={dataset_kind:eventOnly?"EVENTS":"FACILITIES",coverage_note:eventOnly?"Event listings do not imply permanent facilities in every district":null,...report,distribution,duplicate_groups:duplicates,policy,missing_districts:missingDistricts};
 await db.query("INSERT INTO data_quality_runs(id,source_id,report) VALUES($1,$2,$3)",[randomUUID(),source,JSON.stringify(result)]);
 return result;
}
