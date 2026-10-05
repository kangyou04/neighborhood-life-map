# SEO 최종 개선 — 배포 보류

2026-10-06. 최신 운영 배포는 e47bce2이며, 이번 SEO 변경은 로컬에 보존되어 있고 아직 commit/push/재배포하지 않았다. Google/Naver 관리 UI에는 접속했지만 sitemap 또는 대표 URL 제출은 실행하지 않았다.

## 이미 정상이라 유지한 것

- Production 홈페이지: Googlebot 및 Yeti HTTP 200, robots index,follow, X-Robots-Tag noindex 없음.
- SITE_URL canonical origin과 기존 인증 태그: Google/Naver 모두 존재. 인증값 변경 없음.
- Vercel INDEXING_ENABLED: Production true, All Pre-Production Environments false 확인. 실제 Preview 배포는 현재 없어 HTTP 검사는 미실행.
- robots.txt 및 4개 child sitemap: 정상 XML, 10,000 / 10,000 / 10,000 / 3,806 URL, 합계 33,806. sitemap host·query·제외 경로 검사 PASS.
- 시설/지역 canonical, sitemap 분할, map/search noindex, 지하철 hreflang, GA4 consent 및 SSR 상세 구조 유지.

## 로컬에서 수정한 파일

| 파일 | 문제와 수정 |
|---|---|
| src/app/page.tsx | 지도 유지. 보이는 H1 한 개, SSR 소개, 실제 DB 기반 지역/카테고리 링크, 홈페이지 WebSite 한 노드, title/description 추가 |
| src/app/map/page.tsx | 홈페이지에서 기존 숨겨진 H1이 중복되지 않도록 showHeading 전달 |
| src/components/map-explorer.tsx | showHeading 옵션으로 홈페이지 중복 H1만 제거 |
| src/services/sitemap.ts | 기존 sitemap 생성 유지. 유효 sitemap 경로와 실제 시설 수를 이용한 홈페이지 탐색 링크 조회 추가 |
| src/components/region-page.tsx | 기존 Breadcrumb 정의를 공유하고 전시 지역 페이지에도 출력 |
| src/app/layout.tsx | 항상 접근 가능한 지도·출처·개인정보·오류/건의 하단 링크 추가 |
| src/app/globals.css | 소개/하단 링크의 최소 배치 스타일 추가 |
| src/app/icon.svg | 기존 핀 브랜드를 이용한 favicon 추가 |
| scripts/verify-seo.ts | 홈페이지, bot별 색인, 모든 child sitemap, 유형별 5개 표본, 중복 metadata, search noindex, favicon 검사 강화. 삭제된 Facebook 공유 검사 수정 |
| docs/SEARCH_INDEXING_CHECKLIST.md | 기존 Google/Naver 속성의 제출·검사 순서와 실제 확인 기록 원칙 |
| docs/DOMAIN_MIGRATION.md | 자체 도메인 결정 후 이전 절차만 문서화 |

현재 진행 중인 무료 전시 지역 URL은 운영 sitemap에서 0개였다. 빈 카테고리 URL을 만들어 링크하지 않고 홈페이지에 실제 지역 선택 anchor를 제공하도록 구현했다. 전시 상세 URL은 기존 구조를 유지했다.

## 검증 결과

| 검증 | 결과 |
|---|---|
| npm.cmd ci | PASS. 최초 Windows 잠금 오류 후 로컬 dev/DB 서버 종료 및 재설치로 해결. lockfile 변경 없음 |
| npm.cmd run test | 최신 FAIL: 58 PASS / 1 FAIL. 이전 실행은 59 PASS였으나 반복 실행에서 PostGIS 연결 오류 재현 |
| npm.cmd run lint | PASS |
| npm.cmd run typecheck | PASS |
| npm.cmd run build | PASS |
| npm.cmd audit --omit=dev | 운영 의존성 취약점 0건 |
| git diff --check | PASS |
| 로컬 homepage HTTP/SSR | 200, H1 한 개, WebSite, 실제 지역 링크 확인 |
| 로컬 브라우저 | 지도와 하단 소개/10개 생활정보 링크/대표 지역/필수 하단 링크 확인 |
| Production verify:seo | 변경 배포 전 기존 스크립트 실행: 홈페이지 내부 링크 부족과 삭제된 Facebook 검사 FAIL. 새 스크립트 운영 검사는 배포 보류로 미실행 |
| Google/Naver 제출 | 미실행 |

## 반복 실패와 중단 사유

사용자 AGENTS 지침의 동일 문제 3회 제한에 따라 배포 작업을 중단했다.

재현: 로컬 PGlite/PostGIS 소켓 서버(127.0.0.1:54329) 실행 상태에서 테스트 실행.

실패 로그:

```
tests/database.test.ts:18:160
isolated PostGIS: idempotence, raw retention, partial/zero failure, meter distance, separate events
Error: Connection terminated unexpectedly
node_modules/pg-pool/index.js:45:11
```

시도: 전체 테스트 재실행, dev 서버 종료 후 재실행, test-concurrency=1 옵션으로 재실행. 동일 실패가 지속됐다. 테스트 삭제·skip·기능 단순화는 하지 않았다.

남은 원인 후보: PGlite 소켓의 다중 연결/extended protocol 처리, migration 실행 중 서버 측 연결 종료. 앱의 SEO 변경에서 DB schema를 수정하지 않았다. 정확한 원인은 소켓 서버 로그와 migration 단위 연결 추적으로 추가 진단해야 한다.

사용자가 지금 별도로 계정을 만들거나 재인증할 필요는 없다. 다음 작업은 로컬 DB 테스트 환경 진단이며, 최신 테스트가 통과하기 전에는 이번 변경을 운영에 반영하거나 검색엔진에 제출하지 않는다.

검색 색인과 순위는 완료되거나 보장된 것으로 보고하지 않는다. npm ci의 전체 audit은 개발 의존성 high 5건을 보고했지만 운영 의존성 audit은 0건이었다. 이번 SEO 범위에서 패키지 자동 업데이트는 수행하지 않았다.

## 2026-10-06 DB 오류 재점검
사용자 요청으로 재점검했다. PostGIS 테스트 단독 실행은 1/1 통과했고, 기존 DB 서버에서 전체 실행은 58/59로 연결 끊김을 재현했다. 로컬 DB 서버를 종료하고 재시작한 뒤 전체 테스트는 진단 로그 사용 시 59/59, 진단 로그 제거 후 두 차례 모두 59/59 통과했다. 이는 서버 재시작으로 복구된 결과이며, 장시간 동작 중 연결 끊김의 정확한 내부 원인은 아직 확정하지 않았다. 테스트 생략·동시성 축소·의존성 변경은 하지 않았다. 임시 debug 설정은 제거했다.

검증: npm.cmd run test (실패·누락 0, 59 통과), npm.cmd run build, npm.cmd run lint, npm.cmd run typecheck, git diff --check 모두 통과. 로컬 DB와 개발 웹 서버를 다시 실행했다.

실제 브라우저 http://127.0.0.1:3000/ 에서 홈페이지 H1 1개, 생활정보 링크 10개, DB 기반 대표 지역 링크 6개, 하단 안내 링크 4개가 표시됨을 확인했다. 파일 업로드 없음. 장시간 DB 안정성 및 운영 재배포·검색엔진 제출은 아직 검증/진행하지 않았다.
