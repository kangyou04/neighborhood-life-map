# SEO 전수 점검

운영 URL: https://neighborhood-life-map.vercel.app
점검일: 2026-10-05 (Asia/Seoul)

코드 수정 전 운영 HTTP/SSR 점검 결과:

|URL|상태|canonical|H1|Breadcrumb|
|---|---|---|---|---|
|https://neighborhood-life-map.vercel.app/|307|없음|없음|False|
|https://neighborhood-life-map.vercel.app/map|200|https://neighborhood-life-map.vercel.app/map|있음|False|
|https://neighborhood-life-map.vercel.app/sources|307|없음|없음|False|
|https://neighborhood-life-map.vercel.app/robots.txt|200|없음|없음|False|
|https://neighborhood-life-map.vercel.app/sitemap.xml|200|없음|없음|False|
|https://neighborhood-life-map.vercel.app/region/r-0018099257856072|200|https://neighborhood-life-map.vercel.app/region/r-0018099257856072|있음|True|
|https://neighborhood-life-map.vercel.app/place/place-art-museum-0037d99e-1d39-5dcf-a5a7-94755d94630c|200|https://neighborhood-life-map.vercel.app/place/place-art-museum-0037d99e-1d39-5dcf-a5a7-94755d94630c|있음|True|
|https://neighborhood-life-map.vercel.app/subway/0150|200|https://neighborhood-life-map.vercel.app/subway/0150|있음|False|
|https://neighborhood-life-map.vercel.app/exhibition/exhibition-00b4e541-7786-559b-a7e8-219647539156|200|https://neighborhood-life-map.vercel.app/exhibition/exhibition-00b4e541-7786-559b-a7e8-219647539156|있음|True|
|https://neighborhood-life-map.vercel.app/region/r-00b2049f6a76de4c/museum|200|https://neighborhood-life-map.vercel.app/region/r-00b2049f6a76de4c/museum|있음|True|
|https://neighborhood-life-map.vercel.app/place/00000000-0000-0000-0000-000000000000|404|없음|없음|False|

## 확인한 코드 문제
- 홈 307 → 지도, 출처 307 → 게시판.
- 기본 지도 index. robots에서 검색/지도 query를 차단하여 noindex 읽기 방해.
- 지역 page=2 canonical은 1페이지.
- 시설 slug 중복 URL은 307.
- 상세 조회 일부가 DB 장애를 null로 숨겨 404 가능.
- 지하철 Breadcrumb JSON-LD 없음.
- 사이트맵 33,040 URL / 5,157,566 UTF-8 bytes 단일 파일.
- 검증 태그 하드코딩, GA 구 환경변수 사용.
- 수동 page_view 설치됨, Enhanced Measurement 꺼짐. 핵심 행동 이벤트 없음.
- localStorage UI 번역만 존재: 영어 SEO URL 없음.

## 유지할 정상 구조
지역·시설·전시 SSR 본문과 실제 링크, 출처 및 기준일, 전시/시설 Breadcrumb, 지도 viewport API, nonce CSP, 방문 통계 opt-in, 공개 데이터와 별도 게시판 인증.

## 검증 계획
기존 테스트, lint, typecheck, build, production SEO 스크립트, 실제 데스크톱/모바일 화면, GA 실시간 이벤트 및 SPA 중복 검사. 실사용 Core Web Vitals는 측정 데이터가 없으면 미확인으로 보고.
