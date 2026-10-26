import {siteUrl} from "@/lib/site-url";
import { searchEvents } from "@/services/events";
import { exhibitionFacility } from "@/lib/event-types";
import { searchFacilities,childcareSubtypes } from "@/services/facilities";
import { searchSchema } from "@/lib/validation";
import { parseSearch } from "@/lib/categories";
import {resolveStationSearch} from "@/services/subway-search";
import { MapExplorer } from "@/components/map-explorer";
export async function generateMetadata({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const raw=await searchParams,parsed=searchSchema.safeParse(raw),input=parsed.success?parsed.data:null;
 void input;
 return {title:"공공시설 지도",robots:{index:false,follow:true},alternates:{canonical:"/map"}};
}
export default async function MapPage({searchParams,showHeading=true}:{searchParams:Promise<Record<string,string|string[]|undefined>>;showHeading?:boolean}) {
  const parsed=searchSchema.safeParse(await searchParams);if(!parsed.success)return <div className="page-shell">{showHeading?<h1>지도 검색 조건을 확인해 주세요</h1>:<p>지도 검색 조건을 확인해 주세요</p>}</div>;
  const input=await resolveStationSearch(parsed.data);const intent=parseSearch(input.q,input.category);const category=intent.category;
  if(intent.freeOnly)input.free="1";if(intent.subtype&&!input.subtype)input.subtype=intent.subtype;
  if(intent.eventSearch&&!input.categories){input.category=input.free||input.category==="free-exhibition"?"free-exhibition":"exhibition";if(!input.period&&intent.period)input.period=intent.period;const events=await searchEvents(input,undefined,undefined,60);return <MapExplorer shareBaseUrl={siteUrl()} showHeading={showHeading} key={JSON.stringify(input)} initial={{facilities:events.events.map(exhibitionFacility),regions:[],total:events.total,page:input.page,available:events.available}} input={input}/>;}
  if(!input.categories&&category)input.category=category.key;
  if(input.category==="119")input.category="fire";
  const result=await searchFacilities(input,undefined,60);
  return <MapExplorer shareBaseUrl={siteUrl()} showHeading={showHeading} key={JSON.stringify(input)} initial={result} input={input} subtypes={await childcareSubtypes()}/>;
}
