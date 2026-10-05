import Link from "next/link";
export const metadata={title:"개인정보 및 방문 통계 안내",robots:{index:false,follow:true}};
export default function Privacy(){return <article className="page-shell"><h1>개인정보 및 방문 통계 안내 / Privacy and analytics</h1>
 <p>우리동네 생활지도는 방문자가 분석 허용을 선택한 경우에만 Google Analytics를 불러옵니다. 거부해도 지도와 시설 검색을 사용할 수 있습니다. 페이지 아래의 방문 통계 설정에서 언제든 선택을 변경할 수 있습니다.</p>
 <p>동의하면 Google에 방문한 페이지 경로, 기기·브라우저 정보와 방문 통계가 전송되며 분석 쿠키가 사용됩니다. 정확한 위치 좌표, URL의 검색어와 기타 검색조건, 게시글·비밀번호는 분석 이벤트에 넣지 않습니다. 게시판과 관리자 화면에서는 페이지뷰를 보내지 않습니다. 광고 개인화와 Google Signals는 사용하지 않습니다.</p>
 <p>Google Analytics loads only after you choose Allow analytics. You can reject or withdraw consent using Analytics settings at the bottom of the page. Consented analytics uses cookies and sends page paths and device/browser information to Google, excluding precise coordinates, query strings and post contents. Board/admin pages and advertising personalization are excluded.</p>
 <p>仅在您允许后加载 Google Analytics。可在页面底部拒绝或撤回同意。统计使用 Cookie 并向 Google 发送页面路径及设备、浏览器信息，不发送精确坐标、查询参数或帖子内容。不统计留言板、管理页面，也不使用广告个性化。</p>
 <p>許可した場合のみ Google Analytics を読み込みます。ページ下部で拒否・撤回できます。Cookie を使用し、ページパスと端末・ブラウザー情報を Google に送信しますが、正確な座標、検索パラメーター、投稿内容は除外します。掲示板・管理画面と広告パーソナライズは対象外です。</p>
 <p><a href="https://policies.google.com/technologies/partner-sites" rel="noopener noreferrer" target="_blank">Google의 데이터 처리 안내 / How Google uses information</a></p>
 <p>운영자 문의 및 데이터 관련 요청은 <Link href="/board">게시판</Link>을 이용해 주세요. 게시판 글은 작성자가 비밀번호로 수정·삭제할 수 있습니다.</p>
 </article>;}
