# 검색 등록 운영 체크리스트

기존 속성 `https://neighborhood-life-map.vercel.app/`를 사용한다. 새 사이트·계정·인증키를 만들지 않는다. 제출은 수집 요청이며 즉시 색인이나 순위를 보장하지 않는다.

## 배포 전후 자동 검사

- Production `SITE_URL=https://neighborhood-life-map.vercel.app`, `INDEXING_ENABLED=true`.
- 기존 Google/Naver verification와 GA4 Measurement ID를 유지한다.
- Preview/Development `INDEXING_ENABLED=false`와 noindex,nofollow를 유지한다.
- `npm.cmd ci`, `npm.cmd run test`, `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build`.
- 배포 후 `npm.cmd run verify:seo -- --base=https://neighborhood-life-map.vercel.app`.
- 실제 Preview가 있으면 `--preview=https://실제-preview-host/`를 추가한다. 인증보호된 Preview의 401을 noindex 검증 성공으로 간주하지 않는다.
- 결과: `work/seo-verification.json`. 지역·지역/category·시설·지하철·영문 지하철·전시를 각각 최소 5개 검사한다. 전체 sitemap XML/host/제외 경로는 검사하지만 모든 URL을 개별 HTTP 요청하는 검사는 아니다.

## Google Search Console

1. 기존 URL-prefix 속성을 선택한다.
2. Sitemaps에서 `sitemap.xml` 성공·최근 읽은 날짜·발견 URL 수를 확인한다. 실패/누락된 경우에만 제출한다.
3. `/` URL 검사 → 실제 URL 테스트 → 색인 허용·응답·canonical을 확인한다.
4. 사용자 선언 canonical과 Google 선택 canonical을 비교한다. 미색인 URL은 Google 선택 canonical이 없을 수 있다.
5. 홈페이지 색인 생성을 요청한다.
6. 자동 검사 결과의 대표 지역 2~3개, 시설 2~3개, 지하철 1개를 검사하고 필요한 경우 한 번만 요청한다.
7. 수만 URL을 개별 제출하지 않는다. CAPTCHA 또는 요청 할당량은 우회하지 않고 운영자가 확인한다.

## Naver Search Advisor

1. 기존 등록 사이트를 선택한다.
2. 사이트 간단체크에서 title/description/robots/소유확인 상태를 확인한다.
3. robots.txt 수집·검증을 실행한다.
4. 사이트맵 제출 내역에 `https://neighborhood-life-map.vercel.app/sitemap.xml`이 있는지 확인한다. 누락된 경우만 제출한다.
5. 홈페이지, 대표 지역 2~3개, 시설 2~3개, 지하철 1개를 웹페이지 수집 요청한다.
6. URL 검사에서 수집/색인 가능/색인 여부 및 SEO 경고를 확인한다. 동일 URL을 반복 요청하지 않는다.

## 공식 기준

- [Google 사이트 이름](https://developers.google.com/search/docs/appearance/site-names): 홈페이지의 WebSite 한 노드와 일관된 사이트 이름.
- [Google robots meta](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag): noindex를 읽을 수 있도록 해당 URL의 crawl을 허용한다.
- [Naver 웹마스터 가이드](https://searchadvisor.naver.com/guide): 고유한 제목·설명 및 실제 내부 링크를 유지한다.

UI 제출 여부와 자동 HTTP 검사 결과는 구분해서 배포 보고서에 기록한다. 확인하지 않은 Google/Naver 관리 작업을 완료했다고 보고하지 않는다.
