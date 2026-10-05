# Google · Naver 운영 절차

운영 URL은 https://neighborhood-life-map.vercel.app 이다. Search Console URL-prefix 속성과 Naver 사이트 소유확인은 이미 완료했다. 확인 태그를 삭제하지 않는다.

## 환경변수
|변수|Production|Preview / Development|
|---|---|---|
|SITE_URL|https://neighborhood-life-map.vercel.app|명시한 테스트 origin|
|GOOGLE_SITE_VERIFICATION|현재 소유확인 값|비워도 됨|
|NAVER_SITE_VERIFICATION|현재 소유확인 값|비워도 됨|
|NEXT_PUBLIC_GA_MEASUREMENT_ID|공개 측정 ID|원칙적으로 비움|
|INDEXING_ENABLED|true|false|

Vercel Preview/Development는 변수 오설정에도 X-Robots-Tag noindex,nofollow를 적용한다. Production SITE_URL 누락 시 실패한다. 로컬 production build는 .env.local에 명시한 localhost origin을 사용하며 색인을 허용하지 않는다. 서버 API 키·DB 비밀번호를 NEXT_PUBLIC 변수에 넣지 않는다.

## Google Search Console
1. 현재 속성 https://neighborhood-life-map.vercel.app/에 접속한다.
2. HTML 소유확인 태그가 서버 head에 있는지 확인한다.
3. sitemap.xml을 제출한다. 이는 하위 10,000 URL 이하 sitemap의 인덱스다.
4. 홈, 데이터 품질이 좋은 지역, 시설, 지하철역, 유효한 전시 각 1개를 URL 검사한다.
5. 실제 URL 테스트의 렌더링·HTML·HTTP 상태를 본다.
6. Google 선택 canonical과 사용자 canonical을 비교한다.
7. 색인 상태를 확인한다. 수천 URL의 수집 요청을 자동화하지 않는다.
8. 검색 실적에서 노출·클릭·CTR을 확인하고 품질이 좋은 URL부터 개선한다.

## Naver Search Advisor
1. 이미 소유확인한 운영 사이트에 접속한다.
2. 사이트 간단체크로 title/description/robots를 확인한다.
3. robots.txt의 공개 콘텐츠 Allow와 Sitemap을 확인한다.
4. sitemap.xml과 필요한 하위 sitemap을 제출한다.
5. 대표 페이지 몇 개만 웹 페이지 수집 요청한다.
6. 리포트의 수집·색인 현황을 확인한다.

robots.txt는 보안 수단이 아니다. 관리자/API는 기존 실제 인증과 접근 제어를 유지한다. noindex 지도/검색 페이지는 robots로 동시에 차단하지 않는다.

## 영어 SEO
공식 영문 역명이 있는 /en/subway/{id}부터 제공한다. 서버 HTML lang, 제목, 설명, 본문과 자기 canonical을 영어로 반환하며 한국어 /subway/{id}와 양방향 hreflang을 제공한다. 시설명·주소는 원본 고유명사를 보존한다. 지역·문화 전체 영어 SEO는 아직 구현되지 않았고 hreflang을 미리 생성하지 않는다.

## 한계
자동 검증은 sitemap 전체의 URL host·분할·크기를 검사하고 대표 페이지의 HTTP/SSR을 확인한다. 수만 페이지의 모든 응답을 개별 검사했다고 간주하지 않는다. 색인·검색 순위·노출은 보장하지 않는다. 실사용 Core Web Vitals는 충분한 모바일 필드 데이터로 확인한다.

공식 참고: [Google sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [Naver 웹마스터 가이드](https://searchadvisor.naver.com/guide).
