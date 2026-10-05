import {siteUrl} from "@/lib/site-url";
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
  openGraph: { locale: "ko_KR", type: "website", siteName: "우리동네 생활지도" },
  verification: {google:"OAI5oNYKDYCyvRvcsb4hCs3R5dY5WeVKtn978ACxkic",other:{"naver-site-verification":"bf925cbc0efd24c1994c4f40a7a7c6d9a405578c"}},
};
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection(); // Every HTML response must receive its own CSP nonce.
  const nonce=(await headers()).get("x-nonce")||undefined;
  return <html lang="ko"><body><a className="skip-link" href="#main"><Text>{"본문 바로가기"}</Text></a>
    <header className="site-header"><div className="header-inner"><Link href="/" className="brand"><span className="brand-icon"><Icon name="pin" size={24}/></span><Text>{"우리동네"}</Text><span className="brand-light"><Text>{"생활지도"}</Text></span></Link><nav aria-label="주 메뉴"><Link href="/map"><Text>{"지도 둘러보기"}</Text></Link><Link href="/board"><Text>{"게시판"}</Text><Icon name="arrow" size={14}/></Link><LanguagePicker/></nav></div></header>
    <main id="main">{children}</main>
    <footer className="site-footer"><div><Link href="/" className="footer-brand"><Text>{"우리동네 생활지도"}</Text></Link><p><Text>{"가까운 곳에서 발견하는, 더 편한 일상."}</Text></p></div><div><Link href="/board"><Text>{"건의사항 · 오류 신고"}</Text></Link><p><Text>{"공개 공공데이터 기반 · 위치는 동의한 경우에만 사용합니다."}</Text></p></div></footer>
    <Analytics measurementId={process.env.GOOGLE_ANALYTICS_ID||""} nonce={nonce}/>
  </body></html>;
}
