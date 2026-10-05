import {siteUrl,publicIndexing} from "@/lib/site-url";
import type { MetadataRoute } from "next";
export default function robots():MetadataRoute.Robots{return {rules:{userAgent:"*",allow:publicIndexing()?"/":undefined,disallow:[...(!publicIndexing()?["/"]:[]),"/api/","/internal/","/admin/","/search","/map?"]},sitemap:new URL("/sitemap.xml",siteUrl()).href};}
