"use client";
import {sanitizeAnalyticsUrl,trackAnalytics} from "@/lib/analytics";
import Script from "next/script";
import Link from "next/link";
import {useEffect,useState,useSyncExternalStore,useRef} from "react";
import {usePathname,useSearchParams} from "next/navigation";
import {useLanguage} from "./language";
const key="map-analytics-consent",event="map-analytics-consent-change";
type AnalyticsWindow=Window&{dataLayer?:unknown[];gtag?:(...args:unknown[])=>void;[key:`ga-disable-${string}`]:boolean|undefined};
function snapshot(){try{return localStorage.getItem(key)||"unset";}catch{return "unset";}}
function subscribe(fn:()=>void){window.addEventListener(event,fn);window.addEventListener("storage",fn);return()=>{window.removeEventListener(event,fn);window.removeEventListener("storage",fn);};}
const copy={
 ko:{notice:"방문 통계 분석에 동의하시나요? Google Analytics는 동의한 경우에만 사용하며, 검색어·정확한 위치·게시글 내용은 보내지 않습니다.",allow:"분석 허용",deny:"분석 거부",privacy:"개인정보·분석 안내",settings:"방문 통계 설정",on:"분석 허용 중",off:"분석 꺼짐"},
 en:{notice:"Allow visitor analytics? Google Analytics runs only with your consent. Search terms, precise location and post content are excluded.",allow:"Allow analytics",deny:"Reject analytics",privacy:"Privacy and analytics",settings:"Analytics settings",on:"Analytics enabled",off:"Analytics disabled"},
 "zh-CN":{notice:"是否允许访问统计？仅在您同意后使用 Google Analytics，不发送搜索词、精确位置或帖子内容。",allow:"允许统计",deny:"拒绝统计",privacy:"隐私与统计说明",settings:"统计设置",on:"统计已开启",off:"统计已关闭"},
 ja:{notice:"アクセス解析を許可しますか？同意した場合のみ Google Analytics を使用し、検索語・正確な位置・投稿内容は送信しません。",allow:"解析を許可",deny:"解析を拒否",privacy:"プライバシー・解析案内",settings:"解析設定",on:"解析は有効",off:"解析は無効"}
};
export function Analytics({measurementId,nonce}:{measurementId:string;nonce?:string}){
 const consent=useSyncExternalStore(subscribe,snapshot,()=>"unset"),pathname=usePathname(),{language}=useLanguage();
 const searchParams=useSearchParams(),pageKey=sanitizeAnalyticsUrl(`${pathname}?${searchParams}`,"https://analytics.invalid");
 const lastView=useRef<string|null>(null);
 const [ready,setReady]=useState(false),[editing,setEditing]=useState(false),text=copy[pathname.startsWith("/en/")?"en":language];
 const valid=/^G-[A-Z0-9]+$/.test(measurementId),allowed=consent==="granted";
 const excluded=pathname.startsWith("/board")||pathname.startsWith("/admin")||pathname.startsWith("/api");
 function choose(value:string){const w=window as unknown as AnalyticsWindow;w[`ga-disable-${measurementId}`]=value!=="granted";w.gtag?.("consent","update",{analytics_storage:value==="granted"?"granted":"denied"});if(value!=="granted")for(const part of document.cookie.split(";")){const name=part.trim().split("=")[0];if(/^_ga(?:_|$)/.test(name))for(const domain of ["",`;domain=${location.hostname}`])document.cookie=`${name}=;Max-Age=0;path=/${domain}`;}try{localStorage.setItem(key,value);}catch{}window.dispatchEvent(new Event(event));setEditing(false);}
 useEffect(()=>{const browser=window as unknown as AnalyticsWindow;browser[`ga-disable-${measurementId}`]=!allowed||excluded;if(!allowed){lastView.current=null;return;}if(!valid||!ready||excluded||lastView.current===pageKey)return;lastView.current=pageKey;const w=window as unknown as AnalyticsWindow;let referrer="";try{const url=new URL(document.referrer);referrer=sanitizeAnalyticsUrl(url.href,location.origin);}catch{}w.gtag?.("event","page_view",{page_location:sanitizeAnalyticsUrl(location.href,location.origin),page_referrer:referrer,page_title:pathname,debug_mode:["localhost","127.0.0.1"].includes(location.hostname)});window.dispatchEvent(new Event("map-analytics-ready"));if(pathname.startsWith("/place/"))trackAnalytics("facility_view",{page_type:"facility",source_component:"page"});if(pathname.includes("/subway/"))trackAnalytics("subway_station_view",{page_type:"subway",source_component:"page"});if(pathname.startsWith("/exhibition/"))trackAnalytics("exhibition_view",{page_type:"exhibition",source_component:"page"});},[valid,allowed,ready,excluded,pathname,measurementId,pageKey]);
 if(!valid)return null;
 return <section className="page-shell" aria-label={text.settings} style={{paddingTop:0,paddingBottom:24}}>
  {pathname==="/privacy"&&<><Link href="/privacy">{text.privacy}</Link>{" · "}<button type="button" onClick={()=>setEditing(!editing)}>{text.settings}</button>{" · "}<span>{allowed?text.on:text.off}</span></>}
  {(consent==="unset"||editing)&&<div><p>{text.notice}</p><button type="button" onClick={()=>choose("granted")}>{text.allow}</button>{" "}<button type="button" onClick={()=>choose("denied")}>{text.deny}</button></div>}
  {allowed&&!excluded&&<Script id="google-analytics" nonce={nonce} src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`} strategy="afterInteractive" onLoad={()=>{const w=window as unknown as AnalyticsWindow;w.dataLayer=w.dataLayer||[];w.gtag=function(){
    // Google tag distinguishes its Arguments command queue from array messages.
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments);
  };w.gtag("consent","default",{analytics_storage:"granted",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});w.gtag("js",new Date());w.gtag("config",measurementId,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:sanitizeAnalyticsUrl(location.href,location.origin),page_referrer:""});setReady(true);window.dispatchEvent(new Event("map-analytics-ready"));}}/>}
 </section>;
}
