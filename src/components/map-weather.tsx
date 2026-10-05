"use client";
import { Text } from "@/components/language";
import { useEffect,useState } from "react";
import { type WeatherSummary } from "@/lib/weather";
export function MapWeather({latitude,longitude}:{latitude:number;longitude:number}){
  const [result,setResult]=useState<WeatherSummary|null>(null),[message,setMessage]=useState("날씨 확인 중…");
  useEffect(()=>{const controller=new AbortController();async function load(){try{const response=await fetch(`/api/weather?lat=${latitude}&lng=${longitude}`,{signal:controller.signal});if(!response.ok)throw new Error();const value=await response.json();if(!controller.signal.aborted){setResult(value);setMessage("");}}catch{if(!controller.signal.aborted){setResult(null);setMessage("날씨 정보를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.");}}}void load();const refresh=setInterval(load,900000);return()=>{controller.abort();clearInterval(refresh);};},[latitude,longitude]);
  return <section className="map-weather" aria-label="지도 지역 날씨" aria-live="polite"><strong>{result?.temperature!==null&&result?.temperature!==undefined?`${result.temperature}°C`:"—°C"}</strong><a className="mobile-map-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a><span><Text>오늘 강수 확률</Text> {result?.precipitationProbability===null||result?.precipitationProbability===undefined?"—":result.precipitationProbability}%</span>{message&&<span className="sr-only"><Text>{message}</Text></span>}</section>;
}
