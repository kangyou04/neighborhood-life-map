import {siteUrl} from "@/lib/site-url";
import { sitemapUrls,sitemapCount } from "@/services/sitemap";
export const dynamic="force-dynamic";
const escape=(v:string)=>v.replace(/[<>&"']/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;",'"':"&quot;","'":"&apos;"}[c]!));
export async function GET(){
  const base=siteUrl();
  try {
    const count=await sitemapCount();const chunk=40000;
    if(count>chunk){const body=Array.from({length:Math.ceil(count/chunk)},(_,i)=>`<sitemap><loc>${escape(new URL(`/sitemaps/${i}.xml`,base).href)}</loc></sitemap>`).join("");return new Response(`<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</sitemapindex>`,{headers:{"Content-Type":"application/xml","Cache-Control":"public,max-age=300"}});}
    const urls=await sitemapUrls();
    return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u=>`<url><loc>${escape(new URL(u.path,base).href)}</loc>${u.modified?`<lastmod>${u.modified}</lastmod>`:""}</url>`).join("")}</urlset>`,{headers:{"Content-Type":"application/xml","Cache-Control":"public,max-age=300"}});
  }catch{return new Response("Sitemap temporarily unavailable",{status:503,headers:{"Retry-After":"60"}});}
}
