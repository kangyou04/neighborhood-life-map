"use client";
import {trackAnalytics} from "@/lib/analytics";
import { Text } from "@/components/language";
import Link from "next/link";
import {useRef,type MouseEvent} from "react";
import type { SearchInput } from "@/lib/validation";
import { visibleCategories,parseSearch,selectedCategories,toggleCategory } from "@/lib/categories";
import { Icon } from "./icon";
export function CategoryChips({selected,query="",path="/search",input,onSelect}: {onSelect?:(url:string)=>void;selected?:string;query?:string;path?:string;input?:SearchInput}) {
  const drag=useRef<{x:number;scroll:number}|null>(null),dragged=useRef(false);
  const multi=path==="/map",active=selectedCategories(input||{category:selected});
  const link=(category?:string)=>{const qs=new URLSearchParams(Object.entries(input||{}).filter(([,v])=>v!==undefined).map(([k,v])=>[k,String(v)]));qs.delete("page");qs.delete("category");qs.delete("subtype");if(!["culture","museum","art-museum","free-museum"].includes(category||""))qs.delete("free");const terms=parseSearch(query).terms.join(" ");if(terms)qs.set("q",terms);else qs.delete("q"); if(category)qs.set("category",category); return `${path}?${qs}`;};
  const mapLink=(key?:string)=>{const url=new URL(link(),"http://localhost");url.searchParams.delete("categories");const next=key?toggleCategory(input||{category:selected},key):[];if(next.length)url.searchParams.set("categories",next.join(","));return `${path}?${url.searchParams}`;};
  const select=(event:MouseEvent<HTMLAnchorElement>,url:string)=>{if(onSelect&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&event.button===0){event.preventDefault();onSelect(url);}};
  return <nav className="chips" aria-label="시설 종류 필터" onPointerDown={e=>{if(multi&&e.currentTarget.scrollWidth>e.currentTarget.clientWidth&&e.pointerType==="mouse"&&e.button===0){drag.current={x:e.clientX,scroll:e.currentTarget.scrollLeft};dragged.current=false;}}} onPointerMove={e=>{if(!drag.current)return;const dx=e.clientX-drag.current.x;if(Math.abs(dx)>8){dragged.current=true;e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.scrollLeft=drag.current.scroll-dx;}}} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;dragged.current=false;}} onLostPointerCapture={()=>{drag.current=null;}} onClickCapture={e=>{if(dragged.current){e.preventDefault();e.stopPropagation();dragged.current=false;}}}><Link prefetch={onSelect?false:undefined} onClick={e=>select(e,multi?mapLink():link())} className={`chip ${multi?!active.length?"active":"":!selected?"active":""}`} href={multi?mapLink():link()}><Text>{"전체"}</Text></Link>{visibleCategories.map(c=><Link prefetch={onSelect?false:undefined} onClick={e=>{select(e,multi?mapLink(c.key):link(c.key));trackAnalytics("category_click",{category:c.key,source_component:"category_filter"});}} key={c.key} aria-current={(multi?active.includes(c.key):selected===c.key)?"true":undefined} className={`chip ${(multi?active.includes(c.key):selected===c.key)?"active":""}`} href={multi?mapLink(c.key):link(c.key)}><Icon name={c.icon} size={15}/><Text>{c.label}</Text></Link>)}</nav>;
}
