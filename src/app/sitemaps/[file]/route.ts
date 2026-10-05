import {sitemapLimit,sitemapXml} from "@/lib/sitemap-xml";
import {siteUrl} from "@/lib/site-url";
import { sitemapUrls } from "@/services/sitemap";
export const dynamic="force-dynamic";
export async function GET(_:Request,{params}:{params:Promise<{file:string}>}){
  const file=(await params).file;if(!/^\d+\.xml$/.test(file))return new Response("Not found",{status:404});
  try{const i=Number(file.slice(0,-4));if(!Number.isSafeInteger(i)||i>100000)return new Response("Not found",{status:404});const urls=await sitemapUrls(i*sitemapLimit,sitemapLimit);if(!urls.length)return new Response("Not found",{status:404});const base=siteUrl();return new Response(sitemapXml(base,urls),{headers:{"Content-Type":"application/xml; charset=utf-8","Cache-Control":"public,max-age=300,s-maxage=300"}});}catch{return new Response("Unavailable",{status:503});}
}
