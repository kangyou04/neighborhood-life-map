import MapPage from "./map/page";
import Link from "next/link";
import {headers} from "next/headers";
import {siteUrl} from "@/lib/site-url";
import {homepageDiscovery} from "@/services/sitemap";
export const metadata = { title:{absolute:"우리동네 생활지도 | 공공시설·안전·문화·지하철 정보"},description:"공공데이터를 기반으로 내 주변 무료 공공시설, 경찰·119, 어린이집, 박물관·미술관, 전시와 지하철 정보를 지도와 상세페이지에서 확인하세요.",alternates: { canonical: "/" } };
const categoryLabels:Record<string,string>={free:"무료 공공시설",police:"경찰·지구대·파출소",fire:"소방서·119안전센터",childcare:"어린이집",museum:"박물관","art-museum":"미술관","free-exhibition":"무료 전시",subway:"지하철",shade:"그늘막","snow-box":"제설함"};
export default async function Home({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const discovery=await homepageDiscovery(),website={"@context":"https://schema.org","@type":"WebSite",name:"우리동네 생활지도",alternateName:["Neighborhood Life Map"],url:new URL("/",siteUrl()).href};
  return <><MapPage searchParams={searchParams} showHeading={false}/><section className="page-shell home-discovery" aria-labelledby="home-title"><script nonce={(await headers()).get("x-nonce")||undefined} type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(website).replace(/</g,"\\u003c")}}/><h1 id="home-title">우리동네 생활지도</h1><p>우리동네 생활지도는 공공데이터를 바탕으로 가까운 공공시설과 생활정보를 찾는 서비스입니다. 무료 공공시설과 어린이집, 경찰·소방시설부터 박물관·미술관과 전시, 지하철까지 지도와 상세페이지에서 살펴볼 수 있습니다. 더운 날의 그늘막이나 눈 오는 날 필요한 제설함을 찾고, 시설별 연락처와 데이터 출처·기준일도 함께 확인하세요.</p><h2>찾고 싶은 생활정보</h2><nav className="chips" aria-label="대표 생활정보">{Object.entries(categoryLabels).map(([key,label])=>{const item=discovery.categories.find(c=>c.category===key);return <Link key={key} className="chip" data-category={key} href={item?.path||"#home-regions"}>{label}{!item&&" · 지역 선택"}</Link>;})}</nav><h2 id="home-regions">지역별 생활정보</h2><nav className="chips" aria-label="대표 지역">{discovery.regions.map(region=><Link key={region.slug} className="chip" href={`/region/${region.slug}`}>{region.name} · {region.count.toLocaleString()}곳</Link>)}</nav></section></>;
}
