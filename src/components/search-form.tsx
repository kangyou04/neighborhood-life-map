"use client";
import {trackAnalytics} from "@/lib/analytics";
import { Text,useLanguage } from "@/components/language";
import type { SearchInput } from "@/lib/validation";
import { Icon } from "./icon";
export function SearchForm({ query = "", category, compact = false,input,path="/search" }: { query?: string; category?: string; compact?: boolean;input?:SearchInput;path?:string }) {
  const {t}=useLanguage();
  return <form onSubmit={()=>trackAnalytics("search",{category,source_component:"search_form"})} action={path} className={`search-form ${compact ? "compact" : ""}`} role="search">
    <Icon name="search" size={24}/><label className="sr-only" htmlFor={compact ? "search-compact" : "search-home"}><Text>{"동네·주소·시설 검색"}</Text></label>
    <input id={compact ? "search-compact" : "search-home"} name="q" defaultValue={query} placeholder={t("동네·주소·시설을 검색하세요")} maxLength={120}/>
    {input&&Object.entries(input).filter(([key,v])=>!["q","category","page","bbox","viewport"].includes(key)&&v!==undefined).map(([key,v])=><input key={key} type="hidden" name={key} value={String(v)}/>)}
    {category && <input type="hidden" name="category" value={category}/>}
    <button type="submit"><Text>{"검색"}</Text><Icon name="arrow" size={18}/></button>
  </form>;
}
