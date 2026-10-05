"use client";
import { Text } from "@/components/language";
import { useEffect,useState } from "react";
import Link from "next/link";
import type { SearchInput } from "@/lib/validation";
import { selectedCategories } from "@/lib/categories";
import { weatherLabel,type WeatherSummary } from "@/lib/weather";
export function MapWeather({latitude,longitude,input}:{latitude:number;longitude:number;input:SearchInput}){
  const [result,setResult]=useState<WeatherSummary|null>(null),[message,setMessage]=useState("날씨 확인 중…");
  useEffect(()=>{const controller=new AbortController();async function load(){try{const response=await fetch(`/api/weather?lat=${latitude}&lng=${longitude}`,{signal:controller.signal});if(!response.ok)throw new Error();const value=await response.json();if(!controller.signal.aborted){setResult(value);setMessage("");}}catch{if(!controller.signal.aborted){setResult(null);setMessage("날씨 정보를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.");}}}void load();const refresh=setInterval(load,900000);return()=>{controller.abort();clearInterval(refresh);};},[latitude,longitude]);
  const qs=new URLSearchParams(Object.entries(input).filter(([,v])=>v!==undefined).map(([k,v])=>[k,String(v)]));qs.delete("category");qs.delete("page");qs.delete("q");qs.delete("free");qs.delete("subtype");qs.set("categories",[...new Set([...selectedCategories(input).filter(k=>!["exhibition","free-exhibition","free-museum"].includes(k)),"snow-box"])].join(","));
  return <section className={`map-weather ${result?.snowExpected?"snow-warning":""}`} aria-label="지도 지역 날씨" aria-live="polite"><strong><Text>{"지도 지역 날씨"}</Text></strong>{result?<><span>{result.temperature!==null?`${result.temperature}°C · `:""}<Text>{weatherLabel(result.code)}</Text> · <Text>오늘 강수 확률</Text> {result.precipitationProbability===null?<Text>미제공</Text>:`${result.precipitationProbability}%`}</span>{result.snowExpected&&<p><Text>오늘 눈이 예상돼요</Text>{result.snowCm!==null?<> (<Text>예상 적설</Text> {result.snowCm}cm)</>:null}. <Text>제설함 위치를 미리 알아두세요.</Text> <Link href={`/map?${qs}`}><Text>{"제설함 함께 보기 →"}</Text></Link></p>}<Link href={`/map?${qs}`}><Text>지도 지역 제설함 보기</Text></Link><small>{result.updatedAt.replace("T"," ")} <Text>기준 · 모델 예보</Text> · <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo (CC BY 4.0)</a></small></>:<span><Text>{message}</Text></span>}</section>;
}
