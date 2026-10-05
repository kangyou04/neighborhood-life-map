import { searchSchema } from "@/lib/validation";
import { RegionContent,regionMetadata } from "@/components/region-page";
export const dynamic="force-dynamic";
export async function generateMetadata({params,searchParams}:{params:Promise<{regionSlug:string}>;searchParams:Promise<{page?:string}>}){const parsed=searchSchema.safeParse(await searchParams);return regionMetadata((await params).regionSlug,undefined,undefined,parsed.success?parsed.data.page:1);}
export default async function Page({params,searchParams}:{params:Promise<{regionSlug:string}>;searchParams:Promise<{page?:string}>}){const parsed=searchSchema.safeParse(await searchParams);return <RegionContent slug={(await params).regionSlug} page={parsed.success?parsed.data.page:1}/>;}
