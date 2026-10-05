import Link from "next/link";
import { categories } from "@/lib/categories";
import { Icon } from "@/components/icon";
import { SearchForm } from "@/components/search-form";
import { NearbyButton } from "@/components/nearby-button";
export const metadata = { alternates: { canonical: "/" } };
export default function Home() {
  const homeCategories=categories.filter(c=>!["museum","art-museum","119"].includes(c.key));
  return <>
    <section className="hero"><div className="hero-copy"><span className="eyebrow"><span className="tiny-dot"/> 우리 동네, 조금 더 가까이</span><h1>우리동네에<br/><span>뭐가 있을까?</span></h1><p className="hero-description">필요한 순간, 가까운 곳에서.<br/>생활에 도움이 되는 공공시설을 한곳에서 찾아보세요.</p><SearchForm/><div className="hero-under"><NearbyButton/><span>또는 동네 이름으로 검색해 보세요</span></div></div>
    <div className="town-illustration" aria-hidden="true"><div className="town-grid"/><div className="town-river"/><div className="town-road road-one"/><div className="town-road road-two"/><div className="town-road road-three"/><div className="town-park"><span>우리동네</span><i/><i/><i/></div><div className="town-house house-one"><i/><i/><i/><i/></div><div className="town-house house-two"><i/><i/><i/><i/></div><div className="town-house house-three"><i/><i/><i/><i/></div><span className="town-marker marker-one"><Icon name="building" size={27}/></span><span className="town-marker marker-two blue"><Icon name="shield" size={26}/></span><span className="town-marker marker-three purple"><Icon name="umbrella" size={27}/></span><span className="town-marker marker-four orange"><Icon name="cross" size={25}/></span><div className="town-note"><Icon name="check" size={15}/> 일상을 연결하는 생활지도</div></div></section>
    <section className="category-section content-width"><div className="section-heading"><div><span className="section-kicker">일상에 필요한 장소</span><h2>어떤 곳을 찾고 계세요?</h2></div><Link href="/map">전체 지도 보기 <Icon name="arrow" size={18}/></Link></div><div className="category-grid">{homeCategories.map(c => <Link key={c.key} href={`/search?category=${c.key}`} className="category-card"><span className={`category-icon ${c.color}`}><Icon name={c.icon} size={29}/></span><strong>{c.label}</strong><span>{c.description}</span><Icon name="arrow" size={18}/></Link>)}</div></section>
    <section className="map-callout content-width"><div className="callout-art" aria-hidden="true"><div className="mini-grid"/><span><Icon name="pin" size={35}/></span></div><div><span className="section-kicker">목록으로도, 지도로도</span><h2>내 주변을 한눈에 살펴보세요</h2><p>동네를 검색하고 지도를 움직여<br className="mobile-break"/> 필요한 시설을 찾아보세요.</p></div><Link className="primary-link" href="/map">지도 둘러보기 <Icon name="arrow" size={19}/></Link></section>
    <section className="trust-section content-width"><div><span className="trust-icon"><Icon name="shield"/></span><h3>공식 공공데이터를 바탕으로</h3><p>제공기관의 공개 데이터에서<br/>시설 정보를 확인합니다.</p></div><div><span className="trust-icon"><Icon name="clock"/></span><h3>출처와 기준일을 함께</h3><p>정보가 언제, 어디에서 왔는지<br/>시설 상세에서 확인할 수 있어요.</p></div><div><span className="trust-icon"><Icon name="locate"/></span><h3>위치 정보는 선택적으로</h3><p>위치 권한 없이도 동네·주소로<br/>편하게 검색할 수 있어요.</p></div></section>
    <div className="data-note content-width"><Icon name="info" size={18}/><p>그늘막·제설함은 서울시 데이터로 제공됩니다. 수집된 데이터에 따라 지역별 제공 범위가 다를 수 있습니다.</p><Link href="/board">게시판 <Icon name="arrow" size={15}/></Link></div>
  </>;
}
