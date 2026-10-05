import {siteUrl} from "@/lib/site-url";
import {headers} from "next/headers";
import { Text } from "@/components/language";
import { searchEvents } from "@/services/events";
import { EventResults } from "./event-results";
import { searchSchema } from "@/lib/validation";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getRegion, searchFacilities } from "@/services/facilities";
import { categoryByKey,visibleCategories } from "@/lib/categories";
import { FacilityCard } from "./facility-card";
import { MapView } from "./map-view";
export async function regionMetadata(slug:string,key?:string,period?:"current"|"week"|"weekend"|"month"):Promise<Metadata>{
  const region=await getRegion(slug),c=categoryByKey(key==="free-museum"?"museum":key);const eventMode=["exhibition","free-exhibition"].includes(key||"");if(!region||(key&&!c&&!eventMode))return {title:"지역을 찾을 수 없습니다",robots:{index:false}};
  const input=searchSchema.parse({category:key,period});const result=eventMode?await searchEvents(input,region.id):await searchFacilities(input,region.id);if(!result.total)return {title:"시설 정보가 없습니다",robots:{index:false}};
  const eventLabel=`${({current:"현재",week:"이번 주",weekend:"이번 주말",month:"이번 달"})[period||"current"]} ${key==="free-exhibition"?"무료 ":""}전시`;
  const title=`${region.name} ${eventMode?eventLabel:key==="free-museum"?"무료 박물관":c?.label||"공공시설"} 위치 지도`,description=`${[region.sido,region.sigungu,region.name].filter(Boolean).join(" ")}에 등록된 ${eventMode?eventLabel:key==="free-museum"?"무료 박물관":c?.label||"공공시설"} ${result.total}${eventMode?"건":"곳"}의 주소와 위치를 확인하세요. 데이터 출처와 기준일을 함께 제공합니다.`;
  const path=`/region/${slug}${key?`/${key}`:""}${eventMode&&period&&period!=="current"?`?period=${period}`:""}`;return {title,description,alternates:{canonical:path},openGraph:{title,description,url:path}};
}
export async function RegionContent({slug,categoryKey,page=1,period}:{slug:string;categoryKey?:string;page?:number;period?:"current"|"week"|"weekend"|"month"}) {
  const region=await getRegion(slug);const c=categoryByKey(categoryKey==="free-museum"?"museum":categoryKey);const eventMode=["exhibition","free-exhibition"].includes(categoryKey||"");if(!region||(categoryKey&&!c&&!eventMode))notFound();
  if(eventMode){const input=searchSchema.parse({category:categoryKey,page,period});const events=await searchEvents(input,region.id);if(!events.available||!events.total)notFound();return <div className="page-shell"><nav className="breadcrumb"><Link href="/"><Text>{"홈"}</Text></Link> / <Link href={`/region/${slug}`}>{region.name}</Link></nav><h1>{region.name} {({current:"현재",week:"이번 주",weekend:"이번 주말",month:"이번 달"})[period||"current"]} {categoryKey==="free-exhibition"?"무료 전시":"전시"}</h1><EventResults input={input} regionId={region.id} regionSlug={slug}/></div>;}
  const result=await searchFacilities({category:categoryKey,page},region.id);if(!result.available||!result.total)notFound();
  const categoriesWithData=[];
  for(const category of visibleCategories){const count=await searchFacilities({category:category.key},region.id,1);if(count.total)categoriesWithData.push(category);}
  const path=`/region/${slug}${categoryKey?`/${categoryKey}`:""}`;
  const breadcrumb={"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[{"@type":"ListItem",position:1,name:"우리동네 생활지도",item:siteUrl()},{"@type":"ListItem",position:2,name:region.name,item:new URL(`/region/${slug}`,siteUrl()).href}]};
  return <div className="page-shell"><script nonce={(await headers()).get("x-nonce")||undefined} type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb).replace(/</g,"\\u003c")}}/><nav className="breadcrumb"><Link href="/"><Text>{"홈"}</Text></Link> / <Link href={`/region/${slug}`}>{region.name}</Link>{c&&` / ${c.label}`}</nav><span className="section-kicker">{[region.sido,region.sigungu].filter(Boolean).join(" ")}</span><h1>{region.name} {categoryKey==="free-museum"?"무료 박물관":c?.label||"생활지도"}</h1><p>공개 공공데이터에 등록된 {c?.label||"시설"} {result.total.toLocaleString()}곳의 위치와 주소입니다.</p><nav className="chips"><Link href={`/region/${slug}`} className={`chip ${!c?"active":""}`}><Text>{"전체"}</Text></Link>{categoriesWithData.map(item=><Link className={`chip ${item.key===categoryKey?"active":""}`} key={item.key} href={`/region/${slug}/${item.key}`}><Text>{item.label}</Text></Link>)}</nav>{result.facilities.some(f=>f.latitude!==null)&&<div style={{height:320,marginBottom:25}}><MapView facilities={result.facilities} interactive={false}/></div>}<div className="facility-list">{result.facilities.map(f=><FacilityCard key={f.id} facility={f}/>)}</div><nav className="pagination">{page>1&&<Link href={`${path}?page=${page-1}`}><Text>{"← 이전"}</Text></Link>}<span><Text>{`${page}페이지`}</Text></span>{result.total>page*24&&<Link href={`${path}?page=${page+1}`}><Text>{"다음 →"}</Text></Link>}</nav><p className="notice"><Text>{"시설별 기준일·동기화 시점·이용조건은 상세페이지에서 확인하세요."}</Text></p></div>;
}
