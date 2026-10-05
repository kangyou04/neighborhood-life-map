import { Text } from "@/components/language";
import Link from "next/link";
export default function NotFound(){return <div className="page-shell empty-state"><h1><Text>{"찾으시는 정보가 없습니다"}</Text></h1><p><Text>{"실제로 수집된 시설과 지역 정보만 제공합니다."}</Text></p><Link href="/"><Text>{"홈으로 돌아가기 →"}</Text></Link></div>;}
