import {cache} from "react";
import {unstable_cache} from "next/cache";
import {ShareControls} from "./share-controls";
import {addressOf,placePath} from "@/lib/types";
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
const regionFacilities=cache(unstable_cache(async (regionId:string,category:string|undefined,page:number)=>{const result=await searchFacilities({category,page},regionId);if(!result.available)throw new Error("Region data unavailable");return result;},["region-facilities-v1"],{revalidate:60}));
export async function regionMetadata(slug:string,key?:string,period?:"current"|"week"|"weekend"|"month",page=1):Promise<Metadata>{
  const region=await getRegion(slug),c=categoryByKey(key==="free-museum"?"museum":key);const eventMode=["exhibition","free-exhibition"].includes(key||"");if(!region||(key&&!c&&!eventMode))notFound();
  const input=searchSchema.parse({category:key,period,page});const result=eventMode?await searchEvents(input,region.id):await regionFacilities(region.id,key,page);if(!result.available)throw new Error("Region data unavailable");if(page>Math.max(1,Math.ceil(result.total/24)))notFound();
  const eventLabel=`${({current:"현재",week:"이번 주",weekend:"이번 주말",month:"이번 달"})[period||"current"]} ${key==="free-exhibition"?"무료 ":""}전시`;
  const location=[...new Set([region.sido,region.sigungu,region.name].filter(Boolean))].join(" ");
  const title=`${location} ${eventMode?eventLabel:key==="free-museum"?"무료 박물관":c?.label||"공공시설"} 위치 지도`,description=`${location}에 등록된 ${eventMode?eventLabel:key==="free-museum"?"무료 박물관":c?.label||"공공시설"} ${result.total}${eventMode?"건":"곳"}의 위치와 주소를 지도와 목록에서 확인하세요. 시설별 상세정보, 공공데이터 출처와 기준일을 함께 제공합니다.`;
  const query=new URLSearchParams();if(eventMode&&period&&period!=="current")query.set("period",period);if(page>1)query.set("page",String(page));const path=new URL(`/region/${slug}${key?`/${key}`:""}${query.size?`?${query}`:""}`,siteUrl()).href;return {title:page>1?`${title} · ${page}페이지`:title,description,robots:{index:eventMode||("facilities" in result&&result.facilities.some(f=>!!addressOf(f)||f.source_id==="seoul-subway")),follow:true},alternates:{canonical:path},openGraph:{title,description,url:path}};
}
export async function RegionContent({slug,categoryKey,page=1,period}:{slug:string;categoryKey?:string;page?:number;period?:"current"|"week"|"weekend"|"month"}) {
  const region=await getRegion(slug);const c=categoryByKey(categoryKey==="free-museum"?"museum":categoryKey);const eventMode=["exhibition","free-exhibition"].includes(categoryKey||"");if(!region||(categoryKey&&!c&&!eventMode))notFound();

  const breadcrumb={"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[{"@type":"ListItem",position:1,name:"우리동네 생활지도",item:siteUrl()},{"@type":"ListItem",position:2,name:region.name,item:new URL(`/region/${slug}`,siteUrl()).href}]};
  if(eventMode){const input=searchSchema.parse({category:categoryKey,page,period});const events=await searchEvents(input,region.id);if(!events.available)throw new Error("Region data unavailable");if(!events.total||page>Math.ceil(events.total/24))notFound();return <div className="page-shell"><script nonce={(await headers()).get("x-nonce")||undefined} type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb).replace(/</g,"\\u003c")}}/><nav className="breadcrumb"><Link href="/"><Text>{"홈"}</Text></Link> / <Link href={`/region/${slug}`}>{region.name}</Link></nav><h1>{region.name} {({current:"현재",week:"이번 주",weekend:"이번 주말",month:"이번 달"})[period||"current"]} {categoryKey==="free-exhibition"?"무료 전시":"전시"}</h1><EventResults input={input} regionId={region.id} regionSlug={slug}/></div>;}
  const result=await regionFacilities(region.id,categoryKey,page);if(!result.available)throw new Error("Region data unavailable");if(page>Math.max(1,Math.ceil(result.total/24)))notFound();
  const path=`/region/${slug}${categoryKey?`/${categoryKey}`:""}`;
  const location=[...new Set([region.sido,region.sigungu,region.name].filter(Boolean))].join(" ");
  const list={"@context":"https://schema.org","@type":"ItemList",name:`${location} ${c?.label||"공공시설"} 위치`,numberOfItems:result.facilities.length,itemListElement:result.facilities.map((f,i)=>({"@type":"ListItem",position:(page-1)*24+i+1,name:f.name,url:new URL(placePath(f),siteUrl()).href}))};

  return <div className="page-shell"><script nonce={(await headers()).get("x-nonce")||undefined} type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify([breadcrumb,list]).replace(/</g,"\\u003c")}}/><nav className="breadcrumb"><Link href="/"><Text>{"홈"}</Text></Link> / <Link href={`/region/${slug}`}>{region.name}</Link>{c&&` / ${c.label}`}</nav><span className="section-kicker">{[region.sido,region.sigungu].filter(Boolean).join(" ")}</span><h1>{location} {categoryKey==="free-museum"?"무료 박물관":c?.label||"생활지도"}{c&&" 위치 지도"}</h1><p>공개 공공데이터에 등록된 {c?.label||"시설"} {result.total.toLocaleString()}곳의 위치와 주소입니다.</p><div className="region-toolbar"><nav className="chips" aria-label="시설 종류"><Link href={`/region/${slug}`} className={`chip ${!c?"active":""}`}><Text>{"전체"}</Text></Link>{visibleCategories.map(item=><Link className={`chip ${item.key===categoryKey?"active":""}`} key={item.key} href={`/region/${slug}/${item.key}`}><Text>{item.label}</Text></Link>)}</nav><ShareControls baseUrl={siteUrl()}/></div>{result.total===0&&<p className="empty-state"><Text>등록된 시설이 없습니다.</Text></p>}{result.facilities.some(f=>f.latitude!==null)&&<div style={{height:320,marginBottom:25}}><MapView facilities={result.facilities} interactive={false}/></div>}<div className="facility-list region-facility-grid">{result.facilities.map(f=><FacilityCard key={f.id} facility={f}/>)}</div><nav className="pagination">{page>1&&<Link href={`${path}?page=${page-1}`}><Text>{"← 이전"}</Text></Link>}<span><Text>{`${page}페이지`}</Text></span>{result.total>page*24&&<Link href={`${path}?page=${page+1}`}><Text>{"다음 →"}</Text></Link>}</nav><p className="notice"><Text>{"시설별 기준일·동기화 시점·이용조건은 상세페이지에서 확인하세요."}</Text></p></div>;
}
