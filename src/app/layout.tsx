import {ShareControls} from "@/components/share-controls";
import {siteUrl,publicIndexing} from "@/lib/site-url";
import { Text,LanguagePicker } from "@/components/language";
import type { Metadata } from "next";
import Link from "next/link";
import {connection} from "next/server";
import {headers} from "next/headers";
import {Analytics} from "@/components/analytics";
import { Icon } from "@/components/icon";
import "./globals.css";
import "./actions.css";
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "우리동네 생활지도 | 가까운 공공시설을 한눈에", template: "%s | 우리동네 생활지도" },
  description: "무료 공공시설, 경찰시설, 소방서, 119안전센터, 서울시 그늘막과 제설함을 찾아보세요. 공공데이터 출처와 기준일을 함께 제공합니다.",
  openGraph: { locale: "ko_KR", type: "website", siteName: "우리동네 생활지도",title:"우리동네 생활지도",description:"공공데이터 기반 지역·시설·지하철·전시 안내",url:siteUrl() },
  verification: {google:process.env.GOOGLE_SITE_VERIFICATION||undefined,other:process.env.NAVER_SITE_VERIFICATION?{"naver-site-verification":process.env.NAVER_SITE_VERIFICATION}:{}},
  robots: {index:publicIndexing(),follow:publicIndexing()},
};
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection(); // Every HTML response must receive its own CSP nonce.
  const incoming=await headers(),english=incoming.get("x-page-language")==="en",nonce=incoming.get("x-nonce")||undefined;
  return <html lang={english?"en":"ko"}><body><a className="skip-link" href="#main">{english?"Skip to content":<Text>{"본문 바로가기"}</Text>}</a>
    <header className="site-header"><div className="header-inner"><Link href="/" className="brand"><span className="brand-icon"><Icon name="pin" size={24}/></span>{english?"Neighborhood ":<Text>{"우리동네"}</Text>}<span className="brand-light">{english?"Life Map":<Text>{"생활지도"}</Text>}</span></Link><nav aria-label="주 메뉴"><Link href="/map">{english?"Explore map":<Text>{"지도 둘러보기"}</Text>}</Link><Link href="/board">{english?"Feedback":<Text>{"게시판"}</Text>}<Icon name="arrow" size={14}/></Link><LanguagePicker/></nav></div></header>
    <main id="main">{children}</main>
    <footer className="site-footer" id="site-footer"><div><Link href="/" className="footer-brand">{english?"Neighborhood Life Map":<Text>{"우리동네 생활지도"}</Text>}</Link><p>{english?"Find useful places nearby.":<Text>{"가까운 곳에서 발견하는, 더 편한 일상."}</Text>}</p></div><div><a className="desktop-map-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a><Link href="/board">{english?"Suggestions and error reports":<Text>{"건의사항 · 오류 신고"}</Text>}</Link><p>{english?"Based on public data. Location is used only with permission.":<Text>{"공개 공공데이터 기반 · 위치는 동의한 경우에만 사용합니다."}</Text>}</p><p><a href="mailto:kangyou04@naver.com">kangyou04@naver.com</a></p><ShareControls baseUrl={siteUrl()}/></div></footer>
    <Analytics measurementId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID||process.env.GOOGLE_ANALYTICS_ID||""} nonce={nonce}/>
  </body></html>;
}
