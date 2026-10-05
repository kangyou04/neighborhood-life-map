import Link from "next/link";
import { Board } from "@/components/board";
import { Text } from "@/components/language";
import { boardPage } from "@/lib/board";
import {getFacility} from "@/services/facilities";
import { listBoard } from "@/services/board";
export const dynamic="force-dynamic";
export const metadata={title:"게시판",robots:{index:false,follow:true}};
export default async function BoardPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const raw=await searchParams,page=boardPage(typeof raw.page==="string"?raw.page:null);
  const facility=typeof raw.facility==="string"?await getFacility(raw.facility):null;
  let result:Awaited<ReturnType<typeof listBoard>>={posts:[],hasNext:false},available=true;
  try{result=await listBoard(page);}catch{available=false;}
  return <div className="page-shell board-page"><span className="section-kicker"><Text>함께 만드는 생활지도</Text></span><h1><Text>게시판</Text></h1><p><Text>건의사항이나 잘못된 시설 정보, 이용 중 발생한 오류를 남겨주세요.</Text></p><Board key={page} initial={result.posts} available={available} facility={facility?{id:facility.id,name:facility.name}:undefined}/><nav className="pagination" aria-label="게시판 페이지">{page>1&&<Link href={`/board?page=${page-1}`}><Text>← 이전</Text></Link>}<span><Text>{`${page}페이지`}</Text></span>{result.hasNext&&<Link href={`/board?page=${page+1}`}><Text>다음 →</Text></Link>}</nav></div>;
}
