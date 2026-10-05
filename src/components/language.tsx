"use client";
import {trackAnalytics} from "@/lib/analytics";
import {usePathname} from "next/navigation";
import { useEffect,useSyncExternalStore } from "react";
import { languages,validLanguage,translate,type Language } from "@/lib/i18n";
const listeners=new Set<()=>void>();let selected:Language="ko";
function snapshot(){if(typeof window!=="undefined")try{selected=validLanguage(localStorage.getItem("map-language"));}catch{}return selected;}
function subscribe(fn:()=>void){listeners.add(fn);function storage(){fn();}window.addEventListener("storage",storage);return()=>{listeners.delete(fn);window.removeEventListener("storage",storage);};}
export function useLanguage(){const language=useSyncExternalStore(subscribe,snapshot,()=>"ko" as Language);return {language,t:(text:string,variables?:Record<string,string|number>)=>translate(text,language,variables)};}
export function Text({children}:{children:string}){const {t}=useLanguage();return <>{t(children)}</>;}
export function LanguagePicker(){const {language,t}=useLanguage(),pathname=usePathname();useEffect(()=>{document.documentElement.lang=pathname.startsWith("/en/")?"en":language;},[language,pathname]);return <label className="language-picker">{t("언어 / Language")}<select aria-label="Language / 언어 / 语言 / 言語" value={language} onChange={e=>{selected=validLanguage(e.target.value);trackAnalytics("language_switch",{language:selected,source_component:"language_picker"});try{localStorage.setItem("map-language",selected);}catch{}document.documentElement.lang=selected;for(const listener of listeners)listener();}}>{languages.map(value=><option key={value} value={value}>{({ko:"한국어",en:"English","zh-CN":"简体中文",ja:"日本語"})[value]}</option>)}</select></label>;}
