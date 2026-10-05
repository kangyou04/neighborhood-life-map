import {siteUrl} from "@/lib/site-url";
import {sitemapCount} from "@/services/sitemap";
import {sitemapLimit,xmlEscape} from "@/lib/sitemap-xml";
export const dynamic="force-dynamic";
export async function GET(){try{const count=await sitemapCount(),base=siteUrl();const body=Array.from({length:Math.ceil(count/sitemapLimit)},(_,i)=>`<sitemap><loc>${xmlEscape(new URL(`/sitemaps/${i}.xml`,base).href)}</loc></sitemap>`).join("");return new Response(`<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</sitemapindex>`,{headers:{"Content-Type":"application/xml; charset=utf-8","Cache-Control":"public,max-age=300,s-maxage=300"}});}catch{return new Response("Sitemap temporarily unavailable",{status:503,headers:{"Retry-After":"60"}});}}
