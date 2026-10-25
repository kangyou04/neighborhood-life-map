"use client";
import {trackAnalytics} from "@/lib/analytics";
import { Text,useLanguage } from "@/components/language";
import { CrimeLegend } from "./crime-legend";
import {SubwayPreview} from "./subway-realtime";
import { FacilityFacts } from "./facility-facts";
import { useCallback,useEffect,useRef,useState } from "react";
import { leafletProvider } from "@/map/leaflet-provider";
import { crimeNames,crimeGradeText,type CrimeStatistic } from "@/lib/crime";
import { locateMap } from "@/map/location";
import type { MapHandle,Bounds,MapAggregate } from "@/map/provider";
import { addressOf,type Facility } from "@/lib/types";
import { categoryByValue } from "@/lib/categories";
import { FacilityActions } from "./facility-actions";
export function MapView({facilities,initialTotal=facilities.length,onBounds,onResults,onNearby,query="",category,categories,lat,lng,radius,free,subtype,period,region,interactive=true,weather,viewport,crime=false}:{facilities:Facility[];initialTotal?:number;onBounds?:(bounds:Bounds)=>void;onResults?:(rows:Facility[],total:number,unlocated?:boolean,notices?:string[])=>void;onNearby?:(latitude:number,longitude:number,name:string)=>void;query?:string;category?:string;categories?:string;lat?:number;lng?:number;radius?:number;free?:string;subtype?:string;period?:string;region?:string;interactive?:boolean;weather?:React.ReactNode;viewport?:string;crime?:boolean}) {
  const {language,t}=useLanguage();const languageRef=useRef(language);const displayedRows=useRef(facilities);
  const displayedAggregates=useRef<MapAggregate[]|null>(null);
  const container=useRef<HTMLDivElement>(null);const handle=useRef<MapHandle|null>(null);
  const [selected,setSelected]=useState<Facility|null>(null);const [fallback,setFallback]=useState(false);const [status,setStatus]=useState("");
  const [selectedCrime,setSelectedCrime]=useState<CrimeStatistic|null>(null),[crimeMessage,setCrimeMessage]=useState("");const crimeRows=useRef<CrimeStatistic[]>([]);
  const selectAggregate=useCallback(async(id:string)=>{const current=displayedRows.current.find(f=>f.id===id);if(current){setSelectedCrime(null);setSelected(current);return;}const r=await fetch(`/api/facilities/${id}`);if(r.ok){const f=await r.json();setSelectedCrime(null);trackAnalytics("map_marker_click",{category:f.category,source_component:"marker"});setSelected(f);}},[]);
  useEffect(()=>{if(!crime){crimeRows.current=[];handle.current?.setCrimeStatistics([],setSelectedCrime);return;}const abort=new AbortController();fetch("/api/crime",{signal:abort.signal,cache:"no-cache"}).then(async r=>{if(!r.ok)throw new Error();return r.json();}).then(data=>{if(abort.signal.aborted)return;crimeRows.current=data.statistics;handle.current?.setCrimeStatistics(data.statistics,row=>{setSelected(null);setSelectedCrime(row);},languageRef.current);setCrimeMessage(data.statistics.length?"":"범죄 통계가 없습니다.");}).catch(()=>{if(!abort.signal.aborted)setCrimeMessage("범죄 통계를 불러오지 못했습니다.");});return()=>abort.abort();},[crime]);
  useEffect(()=>{languageRef.current=language;if(displayedAggregates.current)handle.current?.setAggregates(displayedAggregates.current,id=>void selectAggregate(id),language);else handle.current?.setFacilities(displayedRows.current,f=>{setSelectedCrime(null);trackAnalytics("map_marker_click",{category:f.category,source_component:"marker"});setSelected(f);},language);handle.current?.setCrimeStatistics(crimeRows.current,row=>{setSelected(null);setSelectedCrime(row);},language);},[language,selectAggregate]);
  const [locationMessage,setLocationMessage]=useState("");
  const callbacks=useRef({onBounds,onResults});const options=useRef({query,category,categories,lat,lng,radius,free,subtype,period,region});const initial=useRef(facilities);const refresh=useRef<(()=>void)|null>(null);const filterChanged=useRef(false);
  useEffect(()=>{callbacks.current={onBounds,onResults}; options.current={query,category,categories,lat,lng,radius,free,subtype,period,region};},[onBounds,onResults,query,category,categories,lat,lng,radius,free,subtype,period,region]);
  useEffect(()=>{filterChanged.current=true;refresh.current?.();},[query,category,categories,free,subtype,period,region,radius]);
  useEffect(()=>{
    if(!container.current)return;
    const initAbort=new AbortController();let disposed=false;let timer:ReturnType<typeof setTimeout>;let abort:AbortController|undefined;let localHandle:MapHandle|null=null;let lastBounds:Bounds|undefined;let lastZoom=12;
    const resultCache=new Map<string,{at:number;result:{facilities:Facility[];total:number;aggregates?:MapAggregate[];notices?:string[]}}>();
    refresh.current=()=>{clearTimeout(timer);if(lastBounds)void request(lastBounds,lastZoom);};
    async function request(bounds:Bounds,zoom:number) {
      if(!interactive)return;abort?.abort();abort=new AbortController();const requestAbort=abort;
      if(filterChanged.current){setSelected(null);displayedRows.current=[];displayedAggregates.current=null;handle.current?.setFacilities([],()=>{});callbacks.current.onResults?.([],0,false,["시설 정보를 불러오는 중입니다."]);}
      const values=options.current;const params=new URLSearchParams({bbox:bounds.join(","),limit:"100",zoom:String(zoom)});
      for(const key of ["free","subtype","period","region"] as const)if(values[key])params.set(key,values[key]);
      if(values.query)params.set("q",values.query);if(values.category)params.set("category",values.category);if(values.categories)params.set("categories",values.categories);
      if(values.lat!==undefined&&values.lng!==undefined){params.set("lat",String(values.lat));params.set("lng",String(values.lng));params.set("radius",String(values.radius||1000));}
      try {
        const cacheKey=params.toString(),cached=resultCache.get(cacheKey);
        let result:{facilities:Facility[];total:number;aggregates?:MapAggregate[];notices?:string[]};
        if(cached&&Date.now()-cached.at<30000)result=cached.result;
        else{const response=await fetch(`/api/facilities?${params}`,{signal:requestAbort.signal});if(!response.ok){if(disposed||requestAbort.signal.aborted)return;const failed=await response.json().catch(()=>({}));callbacks.current.onResults?.([],0,false,failed.notices||["시설 정보를 불러오지 못했습니다. 잠시 후 다시 선택해 주세요."]);setSelected(null);handle.current?.setFacilities([],()=>{});throw new Error("unavailable");}result=await response.json();if(disposed||requestAbort.signal.aborted)return;if(resultCache.size>=20)resultCache.delete(resultCache.keys().next().value!);resultCache.set(cacheKey,{at:Date.now(),result});}
        if(disposed||requestAbort.signal.aborted)return;
        if(filterChanged.current){setSelected(null);filterChanged.current=false;}
        displayedRows.current=result.facilities;
        displayedAggregates.current=result.aggregates||null;
        if(result.aggregates)handle.current?.setAggregates(result.aggregates,id=>void selectAggregate(id),languageRef.current);
        else handle.current?.setFacilities(result.facilities,f=>{setSelectedCrime(null);trackAnalytics("map_marker_click",{category:f.category,source_component:"marker"});setSelected(f);},languageRef.current);
        const unlocated=!values.category&&!values.categories&&result.total===0&&initial.current.some(f=>f.latitude===null||f.longitude===null);
        callbacks.current.onResults?.(unlocated?initial.current:result.facilities,unlocated?initialTotal:result.total,unlocated,result.notices);
        setStatus(result.total>100?`이 지도 영역에 ${result.total.toLocaleString()}곳 · 최대 100개 목록을 표시합니다. 확대하면 범위를 좁힐 수 있어요`:result.total?`이 지도 영역에 ${result.total.toLocaleString()}곳` : "이 지도 영역에는 좌표가 확인된 시설이 없습니다.");
      }catch(e){if((e as Error).name!=="AbortError"&&!disposed&&!requestAbort.signal.aborted){setStatus("시설 정보를 불러오지 못했습니다.");callbacks.current.onResults?.([],0,false,["시설 정보를 불러오지 못했습니다. 잠시 후 다시 선택해 주세요."]);setSelected(null);handle.current?.setFacilities([],()=>{});}}
    }
    leafletProvider.create(container.current,(bounds,zoom)=>{lastBounds=bounds;lastZoom=zoom;callbacks.current.onBounds?.(bounds);clearTimeout(timer);timer=setTimeout(()=>request(bounds,zoom),400);},initAbort.signal).then(h=>{
      if(disposed){h.destroy();return;}localHandle=h;handle.current=h;h.setFacilities(initial.current,f=>{setSelectedCrime(null);trackAnalytics("map_marker_click",{category:f.category,source_component:"marker"});setSelected(f);},languageRef.current);h.setCrimeStatistics(crimeRows.current,row=>{setSelected(null);setSelectedCrime(row);},languageRef.current);if(viewport)h.fitBounds(viewport.split(",").map(Number) as Bounds);else if(!interactive||options.current.query||options.current.region)h.fitFacilities(initial.current);
      if(lat!==undefined&&lng!==undefined)h.moveTo(lat,lng);
      else if(!viewport&&interactive&&!options.current.query&&!options.current.region){
        locateMap(h,navigator.geolocation,setLocationMessage,()=>!disposed);
      }
    }).catch(()=>{if(!disposed)setFallback(true);});
    return()=>{disposed=true;refresh.current=null;initAbort.abort();clearTimeout(timer);abort?.abort();localHandle?.destroy();handle.current=null;};
  // Initial center is captured when a search result creates this map instance.
  },[interactive,lat,lng,initialTotal,viewport,selectAggregate]);
  return <div className="map-area">{selectedCrime&&<section className="map-popup crime-popup" aria-label={`${selectedCrime.district} 범죄 통계`}><button className="popup-close" onClick={()=>setSelectedCrime(null)} aria-label={t("범죄 통계 닫기")}>×</button><h2>{selectedCrime.district} · {selectedCrime.year}</h2><p><Text>{"5대 범죄 발생·검거 (건)"}</Text></p>{selectedCrime.safety&&<p className={`crime-grade-${selectedCrime.safety.grade}`}><i className="crime-grade-dot" aria-hidden="true"/>{t("공식 범죄 분야 {grade} · {year}년 공표 ({reference}년 통계)",{grade:t(crimeGradeText(selectedCrime.safety.grade)),year:selectedCrime.safety.publication_year,reference:selectedCrime.safety.statistics_year})}<br/><a href={selectedCrime.safety.source_url} target="_blank" rel="noopener noreferrer"><Text>{"행정안전부 등급표 →"}</Text></a></p>}<table><thead><tr><th><Text>{"유형"}</Text></th><th><Text>{"발생"}</Text></th><th><Text>{"검거"}</Text></th></tr></thead><tbody>{crimeNames.map(name=><tr key={name}><th><Text>{name}</Text></th><td>{selectedCrime.counts[name].occurred?.toLocaleString()??<Text>미제공</Text>}</td><td>{selectedCrime.counts[name].arrested?.toLocaleString()??<Text>미제공</Text>}</td></tr>)}</tbody></table><p className="facility-meta"><Text>{"경찰관서 주소지 기준 집계 · 사건 발생 지점이 아닙니다. 검거는 다른 기간 발생 사건을 포함할 수 있습니다."}</Text></p><a href={selectedCrime.source_url} target="_blank" rel="noopener noreferrer"><Text>서울특별시경찰청 원본</Text> · {selectedCrime.source_license} →</a></section>}{fallback?<div className="map-fallback"><div><strong><Text>{"지도를 불러오지 못했습니다"}</Text></strong><p><Text>{"시설 목록과 주소, 길찾기는 계속 이용할 수 있어요."}</Text></p></div></div>:<div ref={container} className="map-canvas" role="region" aria-label={t("공공시설 지도")}/>}{weather}{crime&&<CrimeLegend/>}<div className="sr-only" role="status">{crimeMessage&&<p role="status"><Text>{crimeMessage}</Text></p>}{locationMessage&&<p role="status"><Text>{locationMessage}</Text></p>}<Text>{status||"OpenStreetMap 기반 지도 · 좌표가 확인된 시설만 표시합니다"}</Text></div>{selected&&<section className={`map-popup${selected.category==="SUBWAY_STATION"?" subway-popup":""}`} aria-label={`${selected.name} 시설 정보`}><button className="popup-close" onClick={()=>setSelected(null)} aria-label={t("시설 정보 닫기")}>×</button><span className="section-kicker"><Text>{selected.source_id==="exhibition"?"전시":categoryByValue(selected.category)?.label||"시설"}</Text></span><h2>{selected.name}{selected.category==="SUBWAY_STATION"&&typeof selected.attributes["영문역명"]==="string"&&<span className="station-name-en"> {selected.attributes["영문역명"]}</span>}</h2>{addressOf(selected)&&<p>{addressOf(selected)}</p>}{selected.distance_m!=null&&<p><Text>{`내 위치에서 ${Math.round(selected.distance_m)}m`}</Text></p>}{selected.weekday_hours&&<p><Text>평일</Text> {selected.weekday_hours}</p>}{selected.weekend_hours&&<p><Text>주말</Text> {selected.weekend_hours}</p>}<p className="facility-meta"><Text>{selected.source_reference_date?`데이터 기준일 ${selected.source_reference_date.slice(0,10)}`:"데이터 기준일 미제공"}</Text></p><FacilityFacts facility={selected} compact/>{selected.category==="SUBWAY_STATION"&&<SubwayPreview key={selected.slug} id={selected.slug.replace(/^subway-/,"")}/>}<FacilityActions onNearby={onNearby} facility={selected} websiteLabel={selected.source_id==="exhibition"?"공식정보":"홈페이지"}/></section>}</div>;
}
