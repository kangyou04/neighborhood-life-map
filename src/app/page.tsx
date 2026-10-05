import Link from "next/link";
import MapPage from "./map/page";
import {getPool} from "@/db/connection";
import { categories } from "@/lib/categories";
import { Icon } from "@/components/icon";
import { SearchForm } from "@/components/search-form";
import { NearbyButton } from "@/components/nearby-button";
export const metadata = { alternates: { canonical: "/" } };
export default async function Home({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  return <><MapPage searchParams={searchParams}/><details className="map-directory content-width"><summary>지역별 생활정보 · 데이터 출처</summary><HomeDirectory/></details></>;
}
async function HomeDirectory() {
  const regions=(await getPool().query("SELECT slug,name FROM regions WHERE sido='서울특별시' AND eup_myeon_dong IS NULL ORDER BY sigungu NULLS FIRST LIMIT 9")).rows as {slug:string;name:string}[];
  const categoryRows=(await getPool().query("SELECT DISTINCT ON (CASE WHEN f.category='FIRE_119' THEN 'FIRE_STATION' ELSE f.category END) CASE WHEN f.category='FIRE_119' THEN 'FIRE_STATION' ELSE f.category END AS category,r.slug,count(*) AS n FROM regions r JOIN facilities f ON f.sido=r.sido AND f.sigungu=r.sigungu WHERE r.sido='서울특별시' AND r.eup_myeon_dong IS NULL AND f.coordinate_quality NOT IN ('INVALID','SUSPECT') AND (f.category<>'PUBLIC_FACILITY' OR f.fee_status='FREE') GROUP BY 1,r.slug ORDER BY 1,n DESC,r.slug")).rows as {category:string;slug:string}[];
  const categoryRegions=new Map(categoryRows.map(row=>[row.category,row.slug]));
  const freeExhibition=(await getPool().query("SELECT r.slug FROM events e JOIN regions r ON r.id=e.region_id WHERE e.fee_status='FREE' AND e.start_date<=CURRENT_DATE AND e.end_date>=CURRENT_DATE ORDER BY e.end_date LIMIT 1")).rows[0] as {slug:string}|undefined;
  const homeCategories=categories.filter(c=>c.key!=="119"&&categoryRegions.has(c.category));
  return <>
    <section className="hero"><div className="hero-copy"><span className="eyebrow"><span className="tiny-dot"/> 우리 동네, 조금 더 가까이</span><h2>우리동네 생활지도</h2><p className="hero-description">공공데이터로 주변 무료 공공시설, 경찰·119, 어린이집, 박물관·미술관, 전시, 지하철 등 생활정보를 찾아보세요.</p><SearchForm/><div className="hero-under"><NearbyButton/><span>또는 동네 이름으로 검색해 보세요</span></div></div>
    <div className="town-illustration" aria-hidden="true"><div className="town-grid"/><div className="town-river"/><div className="town-road road-one"/><div className="town-road road-two"/><div className="town-road road-three"/><div className="town-park"><span>우리동네</span><i/><i/><i/></div><div className="town-house house-one"><i/><i/><i/><i/></div><div className="town-house house-two"><i/><i/><i/><i/></div><div className="town-house house-three"><i/><i/><i/><i/></div><span className="town-marker marker-one"><Icon name="building" size={27}/></span><span className="town-marker marker-two blue"><Icon name="shield" size={26}/></span><span className="town-marker marker-three purple"><Icon name="umbrella" size={27}/></span><span className="town-marker marker-four orange"><Icon name="cross" size={25}/></span><div className="town-note"><Icon name="check" size={15}/> 일상을 연결하는 생활지도</div></div></section>
    <section className="category-section content-width"><div className="section-heading"><div><span className="section-kicker">일상에 필요한 장소</span><h2>어떤 곳을 찾고 계세요?</h2></div><Link href="/map">전체 지도 보기 <Icon name="arrow" size={18}/></Link></div><div className="category-grid">{homeCategories.map(c => <Link key={c.key} href={`/region/${categoryRegions.get(c.category)}/${c.key}`} className="category-card"><span className={`category-icon ${c.color}`}><Icon name={c.icon} size={29}/></span><strong>{c.label}</strong><span>{c.description}</span><Icon name="arrow" size={18}/></Link>)}</div></section>
    <section className="content-width"><h2>지역별 생활정보</h2><nav className="chips">{regions.map(r=><Link className="chip" key={r.slug} href={`/region/${r.slug}`}>{r.name}</Link>)}{freeExhibition&&<Link className="chip" href={`/region/${freeExhibition.slug}/free-exhibition`}>무료전시</Link>}<Link className="chip" href="/sources">데이터 출처</Link></nav></section>
    <section className="map-callout content-width"><div className="callout-art" aria-hidden="true"><div className="mini-grid"/><span><Icon name="pin" size={35}/></span></div><div><span className="section-kicker">목록으로도, 지도로도</span><h2>내 주변을 한눈에 살펴보세요</h2><p>동네를 검색하고 지도를 움직여<br className="mobile-break"/> 필요한 시설을 찾아보세요.</p></div><Link className="primary-link" href="/map">지도 둘러보기 <Icon name="arrow" size={19}/></Link></section>
    <section className="trust-section content-width"><div><span className="trust-icon"><Icon name="shield"/></span><h3>공식 공공데이터를 바탕으로</h3><p>제공기관의 공개 데이터에서<br/>시설 정보를 확인합니다.</p></div><div><span className="trust-icon"><Icon name="clock"/></span><h3>출처와 기준일을 함께</h3><p>정보가 언제, 어디에서 왔는지<br/>시설 상세에서 확인할 수 있어요.</p></div><div><span className="trust-icon"><Icon name="locate"/></span><h3>위치 정보는 선택적으로</h3><p>위치 권한 없이도 동네·주소로<br/>편하게 검색할 수 있어요.</p></div></section>
    <div className="data-note content-width"><Icon name="info" size={18}/><p>그늘막·제설함은 서울시 데이터로 제공됩니다. 수집된 데이터에 따라 지역별 제공 범위가 다를 수 있습니다.</p><Link href="/board">게시판 <Icon name="arrow" size={15}/></Link></div>
  </>;
}
