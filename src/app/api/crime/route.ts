import { NextResponse } from "next/server";
import { getPool } from "@/db/connection";
import official from "../../../../data/official/seoul-crime-safety-grades.json";
import { crimeGrade } from "@/lib/crime";
export async function GET(){try{const result=await getPool().query("SELECT year,district,counts,source_url,source_license,label_latitude,label_longitude FROM crime_statistics WHERE year=(SELECT max(year) FROM crime_statistics) ORDER BY district");const statistics=result.rows.map(row=>{const grade=crimeGrade((official.grades as Record<string,number>)[row.district]);return {...row,safety:grade===null?null:{grade,publication_year:official.publication_year,statistics_year:official.statistics_year,source_url:official.source_url}};});return NextResponse.json({statistics},{headers:{"Cache-Control":"public, max-age=3600"}});}catch{return NextResponse.json({error:"범죄 통계를 불러오지 못했습니다."},{status:503});}}
