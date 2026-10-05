import {boundedText} from "@/lib/http-security";
import {securityLimit} from "@/services/security-limit";
import { NextResponse } from "next/server";
import { z } from "zod";
import { weatherSummary } from "@/lib/weather";
const pointSchema=z.object({lat:z.coerce.number().min(33).max(39.5),lng:z.coerce.number().min(124).max(132)});
export async function GET(request:Request){
  const point=pointSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));if(!point.success)return NextResponse.json({error:"Invalid weather region"},{status:400});
  // Only an approximate public map region reaches the weather provider.
  const latitude=Math.round(point.data.lat*10)/10,longitude=Math.round(point.data.lng*10)/10;
  const url=new URL("https://api.open-meteo.com/v1/forecast");url.search=new URLSearchParams({latitude:String(latitude),longitude:String(longitude),current:"temperature_2m,weather_code",daily:"precipitation_probability_max,snowfall_sum",timezone:"Asia/Seoul",forecast_days:"1"}).toString();
  try{if(!await securityLimit("weather",120))return NextResponse.json({error:"Too many requests"},{status:429,headers:{"Retry-After":"60","Cache-Control":"no-store"}});const response=await fetch(url,{redirect:"error",next:{revalidate:900},signal:AbortSignal.timeout(10000)});if(!response.ok)throw new Error("Weather provider unavailable");return NextResponse.json({...weatherSummary(JSON.parse(await boundedText(response,1000000))),latitude,longitude,source:"Open-Meteo",sourceUrl:"https://open-meteo.com/",retrievedAt:new Date().toISOString()},{headers:{"Cache-Control":"public, max-age=300"}});}
  catch{return NextResponse.json({error:"날씨 정보를 불러오지 못했습니다."},{status:503});}
}
