"use client";
import {trackAnalytics} from "@/lib/analytics";
import {useCallback,useEffect,useState} from 'react';
import {useLanguage} from './language';
import {arrivalEstimate,groupArrivals,subwayLineColor,subwayReceivedAge,type SubwayArrival,type SubwayPosition} from '@/lib/subway';
import {subwayText,subwayDirection,subwayLineName,type SubwayCopyKey} from '@/lib/subway-i18n';
interface Realtime {rows:(SubwayArrival|SubwayPosition)[];fetched_at:string;stale:boolean;names?:Record<string,string>;localized_names?:Record<string,{ja:string|null;"zh-CN":string|null}>}
export function SubwayRealtime({stationId,lines,initialOpen=false}:{initialOpen?:boolean;stationId:string;lines:{id:string;name_ko:string;name_en:string|null;realtime_line_id:string|null}[]}){
 const {language}=useLanguage(),t=(key:SubwayCopyKey,v?:Record<string,string|number>)=>subwayText(language,key,v);
 const [open,setOpen]=useState(initialOpen),[kind,setKind]=useState<'arrival'|'position'>('arrival'),[line,setLine]=useState(lines.find(x=>x.realtime_line_id)?.id||lines[0]?.id||''),[data,setData]=useState<Realtime|null>(null),[error,setError]=useState(false),[busy,setBusy]=useState(false),[now,setNow]=useState(0),[shown,setShown]=useState(6);
 const request=useCallback(async(signal:AbortSignal)=>{
  setBusy(true);try{const r=await fetch(`/api/subway/realtime?kind=${kind}&id=${encodeURIComponent(kind==='arrival'?stationId:line)}`,{signal});if(!r.ok)throw new Error();const value=await r.json();if(!signal.aborted){setData(value);setError(false);setNow(Date.now());}}
  catch{if(!signal.aborted)setError(true);}finally{if(!signal.aborted)setBusy(false);}
 },[kind,line,stationId]);
 useEffect(()=>{if(!open)return;let abort=new AbortController();const refresh=()=>{if(document.visibilityState!=='visible')return;abort.abort();abort=new AbortController();void request(abort.signal);};refresh();const timer=setInterval(refresh,60000);const clock=setInterval(()=>{if(document.visibilityState==='visible')setNow(Date.now());},1000);document.addEventListener('visibilitychange',refresh);return()=>{abort.abort();clearInterval(timer);clearInterval(clock);document.removeEventListener('visibilitychange',refresh);};},[open,request]);
 const english=(name:string)=>{if(language==='ko')return name;const suffix=name.match(/(종착|지선)$/)?.[1],base=suffix?name.slice(0,-suffix.length):name;const translated=(language==='ja'||language==='zh-CN'?data?.localized_names?.[base]?.[language]:null)||data?.names?.[base]||base;const ending=suffix==='종착'?({en:'terminus',ja:'終点','zh-CN':'终点'})[language]:suffix==='지선'?({en:'branch',ja:'支線','zh-CN':'支线'})[language]:'';return ending?`${translated} · ${ending}`:translated;};
 const relevant=data?.rows.filter(r=>kind==='position'||lines.some(l=>l.realtime_line_id===r.subwayId))||[];
 return <section id="arrivals"><h2>{t('arrivals')}</h2><button type="button" className="primary-link" aria-expanded={open} onClick={()=>{if(!open)trackAnalytics("subway_realtime_open",{page_type:"subway",source_component:"realtime"});setOpen(!open);}}>{t(open?'close':'open')}</button>{open&&<><div className="chips"><button type="button" className="chip" aria-pressed={kind==='arrival'} onClick={()=>{setKind('arrival');setData(null);}}>{t('arrivals')}</button><button id="trains" type="button" className="chip" aria-pressed={kind==='position'} onClick={()=>{setKind('position');setData(null);}}>{t('positions')}</button></div>{kind==='position'&&<><p>{t('basis')}</p><label>{t('line')}<select value={line} onChange={e=>{setLine(e.target.value);setData(null);}}>{lines.map(l=><option key={l.id} value={l.id}>{subwayLineName(language,l.name_ko,l.name_en)}</option>)}</select></label></>}{busy&&!data&&<p role="status">{t('loading')}</p>}{error&&<p role="status">{t('unavailable')}</p>}{data?.stale&&<p className="notice">{t('delayed')}</p>}{data&&!relevant.length&&<p>{t('empty')}</p>}{kind==='arrival'?<div className="subway-arrival-lines">{groupArrivals(relevant as SubwayArrival[]).map(group=>{
 const l=lines.find(l=>l.realtime_line_id===group.lineId);
 const renderArrival=(a:SubwayArrival,i:number)=>{const e=arrivalEstimate(a,now),status=e.status.replace('subway.','') as SubwayCopyKey;return <div className="subway-arrival-row" key={`${a.btrainNo}-${i}`}><span>{t('toward')} {english(a.bstatnNm||a.trainLineNm)}</span><strong>{e.minutes!==null?t('minutes',{minutes:e.minutes}):t(status)}</strong>{e.age!==null&&<small>{t('updated',{seconds:Math.round(e.age)})}</small>}{e.stale&&<small>{t('delayed')}</small>}</div>;};
 return <section className="subway-arrival-line" key={group.lineId}><h3 className="subway-line-label" style={{borderColor:subwayLineColor(l?.id||group.lineId)}}>{l?subwayLineName(language,l.name_ko,l.name_en):group.lineId}</h3><div className="subway-directions">{[...group.directions].map(([direction,rows])=><div className="subway-direction" key={direction}><h4>{subwayDirection(language,direction)}</h4>{rows.slice(0,1).map(renderArrival)}{rows.length>1&&<details><summary>{t('more')} ({rows.length-1})</summary>{rows.slice(1).map(renderArrival)}</details>}</div>)}</div></section>;
 })}</div>:<div className="facility-list">{relevant.slice(0,shown).map((r,i)=>{
 const p=r as SubwayPosition,age=subwayReceivedAge(p.recptnDt,now);
 const status=({'0':'entering','1':'arrived','2':'departed','3':'previousDeparted'} as Record<string,SubwayCopyKey>)[p.trainSttus]||'timeUnknown';
 return <article className="facility-card" key={`${p.trainNo}-${i}`}><div><strong>🚇 {p.trainNo} · {english(p.statnNm)}</strong><p>{t(status)} · {t('toward')} {english(p.statnTnm)}</p><p>{t('updated',{seconds:age===null?'—':Math.round(age)})}</p>{(age===null||age>120)&&<p>{t('delayed')}</p>}</div></article>;
 })}</div>}{kind==='position'&&relevant.length>shown&&<button type="button" onClick={()=>setShown(shown+6)}>{t('more')}</button>}</>}</section>;
}
export function RecentSubway({station}:{station:{id:string;name_ko:string;name_en:string|null}}){
 const {language}=useLanguage(),[recent,setRecent]=useState<typeof station[]>([]);
 useEffect(()=>{try{const old=JSON.parse(localStorage.getItem('recent-subway')||'[]');const next=[station,...(Array.isArray(old)?old.filter(s=>s&&/^\d{1,8}$/.test(s.id)&&s.id!==station.id&&typeof s.name_ko==='string'&&s.name_ko.length<100):[])].slice(0,5);localStorage.setItem('recent-subway',JSON.stringify(next));queueMicrotask(()=>setRecent(next));}catch{/* Browser storage is optional. */}},[station]);
 return <section><h2>{subwayText(language,'recent')}</h2><div className="chips">{recent.map(s=><a className="chip" key={s.id} href={`/subway/${s.id}`}>{language==='ko'?s.name_ko:s.name_en||s.name_ko}</a>)}</div></section>;
}

export function SubwayPreview({id}:{id:string}){
 const [station,setStation]=useState<{id:string;lines:{id:string;name_ko:string;name_en:string|null;realtime_line_id:string|null}[]}|null>(null);
 useEffect(()=>{const abort=new AbortController();fetch(`/api/subway/stations/${id}`,{signal:abort.signal}).then(async r=>r.ok?r.json():null).then(value=>{if(!abort.signal.aborted)setStation(value);}).catch(()=>{});return()=>abort.abort();},[id]);
 return station?<SubwayRealtime key={station.id} stationId={station.id} lines={station.lines} initialOpen/>:null;
}
