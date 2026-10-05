import {securityLimit} from "@/services/security-limit";
import {resolveStationSearch} from "@/services/subway-search";
import { searchEvents } from "@/services/events";
import { exhibitionFacility } from "@/lib/event-types";
import { parseSearch } from "@/lib/categories";
import { NextResponse } from "next/server";
import { searchSchema } from "@/lib/validation";
import { mapAggregates,searchFacilities } from "@/services/facilities";
export async function GET(request:Request) {
  const params=Object.fromEntries(new URL(request.url).searchParams);const input=searchSchema.safeParse(params);
  if(!input.success)return NextResponse.json({error:"Invalid search parameters"},{status:400});
  const limit=params.limit===undefined?60:Number(params.limit);if(!Number.isInteger(limit)||limit<1||limit>100)return NextResponse.json({error:"Invalid limit"},{status:400});
  const zoom=params.zoom===undefined?undefined:Number(params.zoom);if(zoom!==undefined&&(!Number.isInteger(zoom)||zoom<0||zoom>19||!input.data.bbox))return NextResponse.json({error:"Invalid zoom"},{status:400});
  try {
  if(!await securityLimit("facilities",600))return NextResponse.json({error:"Too many requests"},{status:429,headers:{"Retry-After":"60","Cache-Control":"no-store"}});
  const effective=await resolveStationSearch(input.data);
  const eventMode=!input.data.categories&&parseSearch(input.data.q,input.data.category).eventSearch;
  const events=eventMode?await searchEvents(effective,undefined,undefined,limit):null;
  const [result,aggregates]=await Promise.all([
    events?Promise.resolve({facilities:events.events.map(exhibitionFacility),regions:[],total:events.total,page:input.data.page,available:events.available}):searchFacilities(effective,undefined,limit),
    zoom!==undefined&&!eventMode?mapAggregates(effective,zoom):Promise.resolve(undefined),
  ]);
  return NextResponse.json({...result,aggregates},{status:result.available?200:503,headers:{"Cache-Control":input.data.lat!==undefined?"private, no-store":"public, max-age=30, stale-while-revalidate=60"}});
  } catch {return NextResponse.json({error:"Facilities unavailable"},{status:503,headers:{"Cache-Control":"no-store"}});}
}
