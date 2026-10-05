import { searchSchema } from "@/lib/validation";
import { RegionContent,regionMetadata } from "@/components/region-page";
export const dynamic="force-dynamic";
export async function generateMetadata({params,searchParams}:{params:Promise<{regionSlug:string;category:string}>;searchParams:Promise<{period?:string;page?:string}>}){const p=await params;const parsed=searchSchema.safeParse(await searchParams);return regionMetadata(p.regionSlug,p.category,parsed.success?parsed.data.period:undefined,parsed.success?parsed.data.page:1);}
export default async function Page({params,searchParams}:{params:Promise<{regionSlug:string;category:string}>;searchParams:Promise<{page?:string;period?:string}>}){const p=await params;const parsed=searchSchema.safeParse(await searchParams);return <RegionContent slug={p.regionSlug} categoryKey={p.category} page={parsed.success?parsed.data.page:1} period={parsed.success?parsed.data.period:undefined}/>;}
