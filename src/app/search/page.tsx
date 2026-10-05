import { Text } from "@/components/language";
import { ExtraFilters } from "@/components/extra-filters";
import { EventResults } from "@/components/event-results";
import Link from "next/link";
import { SearchForm } from "@/components/search-form";
import { CategoryChips } from "@/components/category-chips";
import { FacilityCard } from "@/components/facility-card";
import { NearbyButton } from "@/components/nearby-button";
import { searchFacilities,PAGE_SIZE,childcareSubtypes } from "@/services/facilities";
import { parseSearch } from "@/lib/categories";
import { searchSchema } from "@/lib/validation";
export const metadata={title:"시설 검색",robots:{index:false,follow:true},alternates:{canonical:"/search"}};
export default async function SearchPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const raw=await searchParams;const parsed=searchSchema.safeParse(raw);
  if(!parsed.success)return <div className="page-shell"><h1><Text>{"검색 조건을 확인해 주세요"}</Text></h1><p><Text>{"검색어는 120자 이하, 주변 반경은 500m·1km·3km로 설정할 수 있습니다."}</Text></p><SearchForm/></div>;
  const input=parsed.data;const intent=parseSearch(input.q,input.category);
  if(intent.eventSearch){if(!input.category||!["exhibition","free-exhibition"].includes(input.category))input.category=intent.freeOnly?"free-exhibition":"exhibition";if(!input.period&&intent.period)input.period=intent.period;return <div className="page-shell"><h1><Text>{"동네 전시 찾기"}</Text></h1><SearchForm query={input.q} category={input.category} compact input={input}/><NearbyButton category={input.category} input={input}/><EventResults input={input}/></div>;}
  const result=await searchFacilities(input);const category=parseSearch(input.q,input.category).category;
  const qs=new URLSearchParams(Object.entries(raw).filter((pair):pair is [string,string]=>typeof pair[1]==="string"));
  function pageLink(page:number){const next=new URLSearchParams(qs);next.set("page",String(page));return `/search?${next}`;}
  return <div className="page-shell"><span className="section-kicker"><Text>{"동네에서 찾는 생활 정보"}</Text></span><h1><Text>{input.lat!==undefined?"내 주변 공공시설":input.q?`“${input.q}” 검색`:category?`${category.label} 찾기`:"어떤 시설을 찾으세요?"}</Text></h1><SearchForm query={input.q} category={input.category} compact input={input}/><CategoryChips selected={category?.key} query={input.q} input={input}/><ExtraFilters input={input} subtypes={category?.key==="childcare"?await childcareSubtypes():[]}/><NearbyButton category={category?.key} input={input}/>
    <div className="map-radius">{input.lat!==undefined&&[500,1000,3000].map(r=>{const next=new URLSearchParams(qs);next.set("radius",String(r));next.delete("page");return <Link className={input.radius===r?"active":""} key={r} href={`/search?${next}`}>{r<1000?"500m":`${r/1000}km`}</Link>;})}<Link href={`/map?${qs}`}><Text>{"지도에서 보기 →"}</Text></Link></div>
    {!result.available&&<p className="notice" role="status"><Text>{"지금 시설 정보를 불러오지 못했습니다. 잠시 후 다시 검색해 주세요."}</Text></p>}
    {result.regions.length>0&&<><h2><Text>{"지역"}</Text></h2><div className="region-links">{result.regions.map(r=><Link key={r.id} href={`/region/${r.slug}`}>{[r.sido,r.sigungu,r.name].filter(Boolean).join(" ")}</Link>)}</div></>}
    <div className="results-heading"><h2><Text>{`시설 ${result.available?result.total.toLocaleString():"—"}곳`}</Text></h2><span><Text>{"공식 공공데이터 기준"}</Text></span></div>{result.facilities.length?<div className="facility-list">{result.facilities.map(f=><FacilityCard key={f.id} facility={f}/>)}</div>:<div className="empty-state"><h2><Text>{"검색된 시설이 없습니다"}</Text></h2><p><Text>{"다른 동네 이름이나 주소로 검색해 보세요. 수집되지 않은 정보는 표시하지 않습니다."}</Text></p><Link href="/map"><Text>전체 시설 보기</Text></Link></div>}
    <nav className="pagination" aria-label="검색 결과 페이지">{input.page>1&&<Link href={pageLink(input.page-1)}><Text>{"← 이전"}</Text></Link>}<span><Text>{`${input.page}페이지`}</Text></span>{result.total>input.page*PAGE_SIZE&&<Link href={pageLink(input.page+1)}><Text>{"다음 →"}</Text></Link>}</nav></div>;
}
