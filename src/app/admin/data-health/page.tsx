import {siteUrl} from "@/lib/site-url";
import {categories} from "@/lib/categories";
import {cookies,headers} from "next/headers";
import {redirect} from "next/navigation";
import {getPool} from "@/db/connection";
import {adminSession,validAdminPassword,validAdminSession} from "@/lib/admin-auth";
import {securityLimit} from "@/services/security-limit";
import {sameOriginMutation} from "@/lib/http-security";
export const dynamic="force-dynamic";
export const metadata={title:"데이터 품질 관리",robots:{index:false,follow:false}};
async function login(form:FormData){"use server";
 if(!sameOriginMutation(await headers(),'http:'))redirect('/admin/data-health?error=1');
 let allowed=false;try{allowed=await securityLimit('admin-login',5);}catch{/* Fail closed if the shared limiter is unavailable. */}
 if(!allowed)redirect('/admin/data-health?error=1');
 const value=form.get("password");if(typeof value!=="string"||value.length>128||!validAdminPassword(value))redirect('/admin/data-health?error=1');
 (await cookies()).set('data-health-session',adminSession(),{httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production'&&siteUrl().startsWith('https://'),maxAge:3600,path:'/admin'});redirect('/admin/data-health');
}
export default async function DataHealth(){
 if(!validAdminSession((await cookies()).get('data-health-session')?.value))return <div className="page-shell"><h1>데이터 품질 관리</h1><p>관리자 전용 화면입니다. 서버 ADMIN_DATA_HEALTH_SECRET 설정이 필요합니다.</p><form action={login}><label>관리자 암호<input type="password" name="password" required minLength={32} maxLength={128} autoComplete="current-password"/></label><button type="submit">확인</button></form></div>;
 const p=getPool();const [sources,regions,searches,subway,usage]=await Promise.all([
 p.query(`SELECT s.id,s.name,s.expected_coverage,s.sync_frequency,s.last_attempt_at,s.last_success_at,q.checked_at,q.report,(SELECT status FROM ingestion_runs i WHERE i.source_id=s.id ORDER BY started_at DESC LIMIT 1) AS ingestion_status FROM facility_sources s LEFT JOIN LATERAL (SELECT checked_at,report FROM data_quality_runs WHERE source_id=s.id ORDER BY checked_at DESC LIMIT 1) q ON true ORDER BY s.id`),
 p.query(`SELECT b.name,c.category,count(f.id)::int AS count FROM administrative_boundaries b CROSS JOIN unnest($1::text[]) c(category) LEFT JOIN facilities f ON f.sigungu=b.name AND f.sido='서울특별시' AND f.category=c.category WHERE b.level='district' GROUP BY b.name,c.category ORDER BY b.name,c.category`,[[...new Set(categories.map(c=>c.category))]]),
 p.query("SELECT day,intent,language,result_band,requests FROM search_metrics ORDER BY day DESC,requests DESC LIMIT 100"),
 p.query(`SELECT (SELECT count(*)::int FROM subway_stations) AS stations,(SELECT count(*)::int FROM subway_lines) AS lines,(SELECT count(*)::int FROM subway_stations WHERE name_en IS NULL) AS missing_english,(SELECT count(*)::int FROM subway_stations WHERE location IS NULL) AS missing_coordinates,(SELECT max(last_synced_at) FROM subway_stations) AS static_synced_at,(SELECT max(last_success_at) FROM subway_api_cache) AS realtime_success_at,(SELECT COALESCE(sum(hits),0)::int FROM subway_api_cache) AS cache_hits,(SELECT COALESCE(sum(misses),0)::int FROM subway_api_cache) AS cache_misses,(SELECT COALESCE(sum(errors),0)::int FROM subway_api_cache) AS errors`),
 p.query("SELECT day,calls FROM subway_api_usage ORDER BY day DESC LIMIT 7")]);
 return <div className="page-shell"><h1>데이터 품질 관리</h1><p>좌표 품질·갱신 정책·수집 상태를 구분해 확인합니다. 원문 검색어·개인 위치는 기록하지 않습니다.</p><h2>데이터 출처</h2>{sources.rows.map(s=><article key={s.id}><h3>{s.name}</h3><p>{s.expected_coverage} · {s.sync_frequency} · 수집 {s.ingestion_status||'기록 없음'}</p><p>최근 시도: {String(s.last_attempt_at||'없음')} · 최근 성공: {String(s.last_success_at||'없음')}</p><pre style={{whiteSpace:'pre-wrap'}}>{JSON.stringify(s.report||{status:'품질 보고서 없음'},null,2)}</pre></article>)}<h2>서울 25개 구 × 카테고리</h2><table><thead><tr><th>구</th><th>카테고리</th><th>등록 건수</th></tr></thead><tbody>{regions.rows.map((r,i)=><tr key={i}><td>{r.name}</td><td>{r.category||'미수집'}</td><td>{r.count}</td></tr>)}</tbody></table><h2>익명 검색 집계</h2><pre>{JSON.stringify(searches.rows,null,2)}</pre><h2>지하철</h2><p>실시간 연결 설정: {process.env.SEOUL_SUBWAY_API_BASE_URL?"설정됨 (성공 시각 별도 확인)":"미설정"} · 서버 요청 예산 950회/일 · 공급자 제한 1,000회/일</p><pre>{JSON.stringify(subway.rows[0],null,2)}</pre><pre>{JSON.stringify(usage.rows,null,2)}</pre>{usage.rows.some(r=>r.calls>=850)&&<p role="alert">실시간 API 일일 요청 예산에 근접했습니다.</p>}</div>;
}
