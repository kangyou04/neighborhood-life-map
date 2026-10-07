import {ShareControls} from "@/components/share-controls";
import {siteUrl,publicIndexing} from "@/lib/site-url";
import { Text,LanguagePicker } from "@/components/language";
import type { Metadata } from "next";
import Link from "next/link";
import {connection} from "next/server";
import {headers} from "next/headers";
import {Analytics} from "@/components/analytics";
import Image from "next/image";
import "./globals.css";
import "./actions.css";
export const metadata: Metadata = {
  icons:{icon:"/mascot.png",apple:"/mascot.png"},
  metadataBase: new URL(siteUrl()),
  title: { default: "우생지 | 우리동네 생활지도", template: "%s | 우생지" },
  description: "무료 공공시설, 경찰시설, 소방서, 119안전센터, 서울시 그늘막과 제설함을 찾아보세요. 공공데이터 출처와 기준일을 함께 제공합니다.",
  openGraph: { locale: "ko_KR", type: "website", siteName: "우생지",title:"우생지",description:"공공데이터 기반 지역·시설·지하철·전시 안내",url:siteUrl() },
  verification: {google:process.env.GOOGLE_SITE_VERIFICATION||undefined,other:process.env.NAVER_SITE_VERIFICATION?{"naver-site-verification":process.env.NAVER_SITE_VERIFICATION}:{}},
  robots: {index:publicIndexing(),follow:publicIndexing()},
};
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection(); // Every HTML response must receive its own CSP nonce.
  const incoming=await headers(),english=incoming.get("x-page-language")==="en",nonce=incoming.get("x-nonce")||undefined;
  return <html lang={english?"en":"ko"}><body><a className="skip-link" href="#main">{english?"Skip to content":<Text>{"본문 바로가기"}</Text>}</a>
    <header className="site-header"><div className="header-inner"><Link href="/" className="brand"><Image className="brand-mascot" src="/mascot.png" alt="" width={52} height={52}/>{english?"Usaengji":<Text>{"우생지"}</Text>}<span className="brand-light">{english?"| Neighborhood Life Map":<>| <Text>{"우리동네 생활지도"}</Text></>}</span></Link><nav aria-label="주 메뉴"><Link href="/map">{english?"Explore map":<Text>{"지도 둘러보기"}</Text>}</Link><Link href="/board">{english?"Errors / Suggestions":<Text>{"오류/건의"}</Text>}</Link><LanguagePicker/></nav></div></header>
    <main id="main">{children}</main>
    <footer className="site-footer" id="site-footer"><div><Link href="/" className="footer-brand"><Image className="brand-mascot" src="/mascot.png" alt="" width={32} height={32}/>{english?"Usaengji | Neighborhood Life Map":<>우생지 | <Text>{"우리동네 생활지도"}</Text></>}</Link><p>{english?"Find useful places nearby.":<Text>{"가까운 곳에서 발견하는, 더 편한 일상."}</Text>}</p></div><div><a className="desktop-map-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a><p><a href="mailto:kangyou04@naver.com">kangyou04@naver.com</a></p><ShareControls baseUrl={siteUrl()}/></div></footer>
    <Analytics measurementId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID||process.env.GOOGLE_ANALYTICS_ID||""} nonce={nonce}/>
  </body></html>;
}
