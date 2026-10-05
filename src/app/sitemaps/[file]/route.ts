import {siteUrl} from "@/lib/site-url";
import { sitemapUrls } from "@/services/sitemap";
export const dynamic="force-dynamic";
export async function GET(_:Request,{params}:{params:Promise<{file:string}>}){
  const file=(await params).file;if(!/^\d+\.xml$/.test(file))return new Response("Not found",{status:404});
  try{const i=Number(file.slice(0,-4));if(!Number.isSafeInteger(i)||i>100000)return new Response("Not found",{status:404});const urls=await sitemapUrls(i*40000,40000);if(!urls.length)return new Response("Not found",{status:404});const base=siteUrl();const body=urls.map(u=>`<url><loc>${new URL(u.path,base).href.replace(/&/g,"&amp;")}</loc>${u.modified?`<lastmod>${u.modified}</lastmod>`:""}</url>`).join("");return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`,{headers:{"Content-Type":"application/xml","Cache-Control":"public,max-age=300"}});}catch{return new Response("Unavailable",{status:503});}
}
