"use client";
import {trackAnalytics} from "@/lib/analytics";
import { Text } from "@/components/language";
import Link from "next/link";
import type { SearchInput } from "@/lib/validation";
import { visibleCategories,parseSearch,selectedCategories,toggleCategory } from "@/lib/categories";
import { Icon } from "./icon";
export function CategoryChips({selected,query="",path="/search",input}: {selected?:string;query?:string;path?:string;input?:SearchInput}) {
  const multi=path==="/map",active=selectedCategories(input||{category:selected});
  const link=(category?:string)=>{const qs=new URLSearchParams(Object.entries(input||{}).filter(([,v])=>v!==undefined).map(([k,v])=>[k,String(v)]));qs.delete("page");qs.delete("category");qs.delete("subtype");if(!["culture","museum","art-museum","free-museum"].includes(category||""))qs.delete("free");const terms=parseSearch(query).terms.join(" ");if(terms)qs.set("q",terms);else qs.delete("q"); if(category)qs.set("category",category); return `${path}?${qs}`;};
  const mapLink=(key?:string)=>{const url=new URL(link(),"http://localhost");url.searchParams.delete("categories");const next=key?toggleCategory(input||{category:selected},key):[];if(next.length)url.searchParams.set("categories",next.join(","));return `${path}?${url.searchParams}`;};
  return <nav className="chips" aria-label="시설 종류 필터"><Link className={`chip ${multi?!active.length?"active":"":!selected?"active":""}`} href={multi?mapLink():link()}><Text>{"전체"}</Text></Link>{visibleCategories.map(c=><Link onClick={()=>trackAnalytics("category_click",{category:c.key,source_component:"category_filter"})} key={c.key} aria-current={(multi?active.includes(c.key):selected===c.key)?"true":undefined} className={`chip ${(multi?active.includes(c.key):selected===c.key)?"active":""}`} href={multi?mapLink(c.key):link(c.key)}><Icon name={c.icon} size={15}/><Text>{c.label}</Text></Link>)}</nav>;
}
