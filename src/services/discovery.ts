import "server-only";
import {unstable_cache} from "next/cache";
import performanceData from "../../data/official/seoul-performances.json";
import restroomData from "../../data/official/seoul-restrooms.json";
import {bikeFacility,coordinates,discoveryKeys,discoverySelection,filterDiscovery,isDiscoveryKey,parkingFacility,rentalFacility,restroomFacility} from "../lib/discovery";
import {type SearchInput} from "../lib/validation";
import {todayKorea} from "../lib/event-dates";
import type {Facility,SearchResult} from "../lib/types";
const proxy="https://k-skill-proxy.nomadamas.org";
const present=(f:Facility|null):f is Facility=>f!==null;
async function read(url:string,init?:RequestInit){
  const response=await fetch(url,{...init,signal:AbortSignal.timeout(15000),redirect:"error",cache:"no-store"});
  if(!response.ok)throw new Error(`Official response ${response.status}`);
  const text=await response.text();if(text.length>6000000)throw new Error("응답 크기 초과");return text;
}
const restrooms=restroomData.rows.map(row=>restroomFacility(row,restroomData.checkedAt)).filter(present);
function bounds(input:SearchInput){
  const box=(input.bbox||input.viewport)?.split(",").map(Number);
  if(box)return box;
  const lat=input.lat??37.5665,lng=input.lng??126.978,span=(input.radius||3000)/111000;
  return [lng-span/Math.cos(lat*Math.PI/180),lat-span,lng+span/Math.cos(lat*Math.PI/180),lat+span];
}
const parking=unstable_cache(async(lat:number,lng:number,radius:number)=>{
  const data=JSON.parse(await read(`${proxy}/v1/parking-lots/search?${new URLSearchParams({latitude:String(lat),longitude:String(lng),radius:String(radius),limit:"50"})}`));
  if(!Array.isArray(data.items))throw new Error("주차장 응답 형식 변경");
  return data.items.filter((r:Record<string,unknown>)=>r.category==="공영").map((r:Record<string,unknown>)=>parkingFacility(r,data.proxy?.requested_at||new Date().toISOString())).filter(present) as Facility[];
},["discovery-parking-v2"],{revalidate:300});
const bikes=unstable_cache(async(lat:number,lng:number,radius:number)=>{
  const data=JSON.parse(await read(`${proxy}/v1/seoul-bike/nearby?${new URLSearchParams({lat:String(lat),lon:String(lng),radius_m:String(radius),limit:"50"})}`));
  if(!Array.isArray(data.items))throw new Error("따릉이 응답 형식 변경");
  return data.items.map((r:Record<string,unknown>)=>bikeFacility(r,data.proxy?.requested_at||new Date().toISOString())).filter(present) as Facility[];
},["discovery-bike-v2"],{revalidate:60});
const rentals=unstable_cache(async(w:number,s:number,e:number,n:number)=>{
  const data=JSON.parse(await read("https://www.eshare.go.kr/UserPortal/Upc/UpcMapSrch/selectUpcMap.do",{
    method:"POST",headers:{"Content-Type":"application/json",Referer:"https://www.eshare.go.kr/UserPortal/Upc/UpcMapSrch/index.do"},
    body:JSON.stringify({baseY:(w+e)/2,baseX:(s+n)/2,swLat:s,swLng:w,neLat:n,neLng:e,rsrcCdList:[],freeYN:"Y",rsrcClsCd:"010000",firstIndex:0,recordCountPerPage:100}),
  }));
  if(!Array.isArray(data.srchList))throw new Error("공유누리 응답 형식 변경");
  return data.srchList.map((r:Record<string,unknown>)=>rentalFacility(r,new Date().toISOString())).filter(present) as Facility[];
},["discovery-rentals-v1"],{revalidate:3600});
const performanceRows=performanceData.rows as Facility[];
export function databaseSelection(input:SearchInput):SearchInput|null {
  const keys=input.categories?.split(",");
  if(keys){const original=keys.filter(key=>!isDiscoveryKey(key));return original.length?{...input,categories:original.join(",")}:null;}
  return discoverySelection(input).length?null:input;
}
export async function searchDiscovery(input:SearchInput,limit=100):Promise<SearchResult>{
  const keys=discoverySelection(input),selected=keys.length?keys:discoveryKeys;
  const [w,s,e,n]=bounds(input),lat=Math.round((s+n)/2*10000)/10000,lng=Math.round((w+e)/2*10000)/10000;
  const radius=Math.min(5000,Math.max(500,Math.ceil(Math.hypot((n-s)*111000,(e-w)*88000)/2)));
  const notices:string[]=[];const facilities:Facility[]=[];let succeeded=0;
  const results=await Promise.allSettled(selected.map(async key=>{
    if(key==="restroom")return restrooms;
    if(key==="parking")return parking(lat,lng,radius);
    if(key==="bike")return bikes(lat,lng,radius);
    if(key==="rental")return rentals(w,s,e,n);
    return performanceRows.filter(f=>String(f.attributes["종료일"])>=todayKorea());
  }));
  results.forEach((result,i)=>{
    const key=selected[i];
    if(result.status==="fulfilled"){succeeded++;facilities.push(...filterDiscovery(result.value.map(f=>({...f})),{...input,category:key}));}
    else notices.push(`${({restroom:"화장실",parking:"주차장",bike:"따릉이",rental:"무료 대여공간",performance:"공연"})[key]} 정보를 불러오지 못했습니다. 잠시 후 다시 선택해 주세요.`);
  });
  if(selected.includes("restroom"))notices.push(`화장실은 서울시 공식 자료입니다. 자료 확인: ${restroomData.checkedAt.slice(0,10)} · 실제 개방 여부는 방문 전 확인하세요.`);
  if(selected.includes("parking"))notices.push("공영주차장은 지도 중심 반경 최대 5km에서 가까운 50곳까지 조회합니다. 실시간 빈자리 정보는 제공하지 않습니다.");
  if(selected.includes("bike"))notices.push("따릉이는 서울에서 지도 중심 반경 최대 5km, 가까운 50곳까지 조회합니다. 수량은 원본 갱신 시차가 있습니다.");
  if(selected.includes("rental"))notices.push("무료 대여공간은 공유누리의 무료 시설·공간입니다. 이용대상과 예약 가능 시간은 공식 사이트에서 확인하세요.");
  if(selected.includes("performance"))notices.push(`공연 자료 확인: ${performanceData.checkedAt?.slice(0,10)||"확인 필요"} · 수집일부터 30일간 일정이 겹치는 서울 최근 등록 최대 50건입니다. 최신 전체 목록은 공식 사이트에서 확인하세요.`);
  const rows=facilities.sort((a,b)=>(a.distance_m??0)-(b.distance_m??0)||a.name.localeCompare(b.name,"ko"));
  const groups=selected.map(key=>rows.filter(f=>f.source_id===`discovery-${key}`)),distributed:Facility[]=[];
  for(let i=0;groups.some(group=>i<group.length);i++)for(const group of groups)if(group[i])distributed.push(group[i]);
  return {facilities:distributed.slice((input.page-1)*limit,input.page*limit),total:rows.length,regions:[],page:input.page,available:succeeded>0,notices};
}
export async function getDiscoveryFacility(token:string):Promise<Facility|null>{
  if(token.length>300||!/^discovery-[A-Za-z0-9_-]+$/.test(token))return null;
  let values:unknown;try{values=JSON.parse(Buffer.from(token.slice(10),"base64url").toString("utf8"));}catch{return null;}
  if(!Array.isArray(values)||values.length!==4)return null;
  const [key,id,lat,lng]=values;if(!isDiscoveryKey(key)||typeof id!=="string"||id.length>80||!coordinates(lat,lng))return null;
  if(key==="restroom")return restrooms.find(f=>f.id===token)||null;
  if(key==="performance")return performanceRows.find(f=>f.slug===id)||null;
  const result=await searchDiscovery({q:"",page:1,category:key,lat:Number(lat),lng:Number(lng),radius:500},100);
  return result.facilities.find(f=>f.slug===id)||null;
}
