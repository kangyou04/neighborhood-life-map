# 보안 보완 및 Production 최종 품질검사

검사일: 2026-10-05. 범위: 기존 서비스의 보안·빌드·회귀 검증. 신규 카테고리, 제품 기능, UI 리디자인, 의존성 추가 또는 버전 업데이트는 하지 않았다.

## Production Readiness

수정 완료 후 실제로 아래 순서를 처음부터 다시 실행했다. 중간 실패 없이 모두 exit code 0이다.

| 실행한 명령 | 결과 | 근거 |
|---|---|---|
| `npm.cmd ci` | PASS | lockfile 그대로 500개 설치; force/legacy-peer-deps 미사용 |
| `npm.cmd run test` | PASS | 54개 성공, 실패 0, skip 0 |
| `npm.cmd run lint` | PASS | 오류·경고 출력 없음 |
| `npm.cmd run typecheck` | PASS | TypeScript 오류 0 |
| `npm.cmd run build` | PASS | 로컬 DB 중단 상태에서 Next.js Production 빌드 성공 |

추가 검증: `npm.cmd audit --omit=dev` 취약점 0; `npm.cmd run verify:http` 21항목 PASS; `node_modules/.bin/tsx.cmd scripts/verify-production.ts --with-board-mutations` 14항목 PASS, 검사 불가 0. 인증키 누락 운영 인스턴스 및 실제 DB 중단 검사도 통과했다.

환경: Node 24.15.0, npm 11.12.1, Next.js 16.3.8, React 19.3.0, TypeScript 6.0.3. 테스트는 tsx + Node test runner, 린트는 ESLint 9 및 Next 설정이다. `.nvmrc`는 24.15.0, package/lock engines는 24.x이다. Vercel의 Node 24.x 지원은 [공식 문서](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)에서 확인했다. Vercel은 같은 major의 패치 버전을 플랫폼에서 관리한다.

## 수정 전 확인 및 성공·실패 기준

실제 package/lock/config, API routes, 게시판·관리자 인증, ingestion, SQL migration, 지도·지하철 서비스 및 테스트를 명령으로 먼저 읽었다. 수정 전 발견한 문제는 요청 본문 전체를 읽은 뒤 크기를 검사하는 구조, 관리자 세션의 추가 구분자 허용, 공유 관리자 시도 제한 부재, 작성자 해시 비용·쿠키 교체 공격 대비 부족, DB 공개 역할 권한과 RLS 부재, 외부 응답의 읽기 제한·리디렉션 제어 부족, 반복된 localhost canonical fallback이었다.

수정 범위는 아래 파일의 해당 보안·배포 경로와 검증 코드로 한정했다. 성공 조건은 5개 명령 모두 exit 0, 54개 테스트 skip 0, 운영 의존성 audit 0, 불법 게시판 요청 403/과대 본문 413, 없는 상세 404, 장애 API 503와 정상 페이지 유지, 화면 가로 넘침 없음이다. 어느 하나라도 실패하거나 정상 데이터가 테스트 자료로 대체되면 실패로 보았다. 검증 과정에서 보안 migration의 스키마 한정과 테스트의 readonly NODE_ENV 설정 오류를 수정하고 최종 순차 검사를 다시 실행했다.

## 수정한 문제

| 문제 / 원인 | 수정 | 검증 결과 |
|---|---|---|
| 게시판이 본문을 전부 할당한 뒤 제한함 | Content-Length 및 chunked stream에 16KB 제한, 잘못된 UTF-8·JSON 거부 | 스트림 조기 중단 테스트; 실제 17KB 요청 413 |
| CSRF Origin/Host 신뢰 범위 불명확 | Production의 설정된 SITE_URL Origin과 비교, 외부 Sec-Fetch-Site 거부; 관리자 Server Action에도 추가 검증 | POST/PATCH/DELETE 외부 Origin 모두 403; 위조 Host 단위검사 PASS |
| 관리자 쿠키 뒤에 임의 문자열을 붙일 수 있음 | 만료·난수·HMAC 정확히 3개 필드와 형태·수명 검증, constant-time 비교 | 유효 쿠키 200, 추가 필드 쿠키는 로그인 화면 |
| 관리자 로그인 무제한 시도 | DB 공유 5회/분 제한, DB 장애 시 인증 실패 처리 | 코드 및 보호된 실제 관리자 페이지 검사 PASS |
| 작성자 해시 강도와 계산량 제한 부족 | scrypt N=131072,r=8,p=1, salt, 버전 기록; 프로세스당 최대 2개 계산; 비싼 계산 전에 DB 제한 | 새 해시·기존 해시·잘못된 암호 검사 PASS; 실서버 생성/수정/삭제 PASS |
| 쿠키를 바꾸면 특정 글 암호를 반복 추측 가능 | 작성자 전체 100/분, 방문자 10/분, 글별 20/분 제한 | DB 테스트에서 쿠키 교체에도 21번째 글 대상 시도 429 |
| 기존 작성자 해시 유지 | 기존 암호는 검증 가능하게 유지하고 정상 수정 시 v2 해시로 갱신 | 암호를 바꾸지 않고 기존 글 수정·해시 승격 PASS |
| 오래된 시도 기록이 누적되거나 일괄 삭제 비용 증가 | 인덱스 및 요청당 만료된 카운터 최대 100개 정리 | 130개 만료 fixture를 100/30으로 정리; 사용자 글 미삭제 |
| 과도한 조회·외부 요청 | 공유 DB API 제한, DB query/statement timeout, 외부 timeout·응답 크기 제한 | 입력 validation, 제한 SQL 테스트, 실제 조회/장애 HTTP 검사 PASS |
| Supabase 직접 테이블 접근 대비 부재 | 23개 테이블 RLS, PUBLIC/anon/authenticated 권한 회수, NOLOGIN runtime 역할에 필요한 작업만 허용 | 격리 DB에 2회 migration 성공; 외부 직접 조회 0행·쓰기 42501, runtime 정상 조회·게시판 쓰기 성공 |
| 외부 API 키가 다른 호스트/리디렉션에 전송될 가능성 | 공식 host/protocol/port/사용자정보 검증, `redirect:error`, ingestion 10MB·지하철 2MB·날씨 1MB stream 제한 | 부적합 URL은 네트워크 요청 전에 거부; parser/stream 테스트 PASS |
| 실행 가능한 임의 스크립트·프레임 방어 부족 | 요청별 random nonce CSP, Next.js 스크립트 및 JSON-LD nonce; Production unsafe script 제외; frame DENY/nosniff/permissions/HSTS | 실제 두 HTML의 nonce 상이, scripts nonce 일치; 지도 정상; 콘솔 오류 0 |
| localhost 또는 preview가 검색에 노출될 수 있음 | site URL 검증·단일 utility·VERCEL_URL fallback; preview/local robots 및 X-Robots noindex | 인증정보 포함 URL 거부, 실제 canonical/robots/sitemap/404 검사 PASS |
| DB 장애가 일부 API에서 500으로 전파됨 | 시설 상세·지하철 역 조회·검색을 generic 503으로 처리; 기존 화면 fallback 유지 | 실제 DB 중단 7개 경로 검사 PASS |

전화번호와 112/119 분리, 홈페이지와 예약 URL 분리, 좌표·검색 길이·category·bbox/zoom/limit validation, parameterized SQL, XML entity/DTD 거부, JSON-LD `<` escaping 등 정상인 기존 방어도 유지했다. CSP의 inline style 허용은 Leaflet 위치 지정에 필요하며 script에는 허용하지 않았다. 기존 관리자 세션은 새 형식으로 인해 다시 로그인해야 한다.

### 실제 제한

시설 검색·상세 각 600/분, 역 상세 300/분, 지하철 실시간 300/분, 날씨 120/분, 게시판 목록 300/분. 고정 scope의 공유 DB 카운터이며 원문 검색어·IP·GPS를 기록하지 않는다. 기존 게시판 등록은 전체 20/분·방문자 3/분이다. API 제한은 운영 DB를 포함한 여러 인스턴스에 공유된다. edge 트래픽 자체를 막는 WAF를 대신하지 않으며 공격자가 전역 예산을 소진해 서비스 이용을 방해할 위험은 남는다.

DB connection pool 5, statement timeout 10초, query timeout 12초. Next Server Action 본문 32KB. 지하철은 기존 60초 캐시·동시 요청 결합·DB refresh lock·하루 950회 예산·최대 5분 stale fallback을 유지한다. stale 공급자 수신 시각과 미래 timestamp를 실제처럼 보이지 않게 처리하는 테스트가 모두 통과했다.

## 품질검사 상세

| 검사 영역 | 결과 / 확인 방법 |
|---|---|
| 구조·scripts·lock·Node | 모든 요구 script 존재; 패키지 버전 및 lock 의존성 동일, Node engines만 명시 |
| 무료 판단·전화·긴급번호·시설 action | null/빈 요금을 무료로 추정하지 않음; 위험 protocol·긴급번호 제외; 없는 버튼 숨김 테스트 PASS |
| 외부 API 테스트 | fixture/mock parser 테스트는 외부 API 호출과 분리; 실제 데이터 HTTP 검사는 별도 script |
| Leaflet SSR·server/client 경계 | 지도 boundary 유지; SEO 텍스트 SSR 유지; window/document 오류 없이 빌드 PASS |
| DB 없는 build | DB 서버를 Ctrl-C로 종료하고 build 실행; 결과 PASS. Runtime에는 진짜 DB 필요 |
| sitemap | 40,000 URL씩 bounded paging 유지; index/shard 200, 과대·없는 shard 404 |
| metadata | 지도·시설·박물관·지역·공식 전시·강남역 title/description/canonical 검사 PASS; 홈은 /map으로 redirect |
| 지하철 | 영문 Gangnam Station 검색 실제 강남 2개 역 반환; 실제 도착 정보 표시; 없는 역 404 |
| 지하철 인증키 누락 | 환경변수 값을 빈 값으로 준 별도 3001 운영 서버, 실제 캐시 없는 역 사용: realtime 503, 역 페이지 200 |
| API 장애 | 실패/잘못된 parser 응답·stale 처리 단위검사 및 DB 중단 실제 HTTP 확인. 모든 원격 공급자를 인위적으로 중단하는 검사는 하지 않음 |
| 지도 조회 범위 | invalid category/bbox/zoom/limit/q 400; 13개 필터 별칭 실제 데이터 조회 성공, 요청한 5개 이하, raw_data 미노출 |
| 지역·거리 | 그늘막 성수 결과 41개, 무료 박물관 276개; 500/1000/3000m 실제 거리 검사 PASS |
| 404 | facility/exhibition/subway/region 및 없는 지역 조합이 실제 404 |
| 비밀정보 | 설정된 키·관리자 secret을 값 출력 없이 소스/자료/문서/client JS 등 268개 파일과 비교: 일치 파일 0. 인증 신청 스크린샷 2개는 검사·배포에서 제외 |
| Public env | src에는 NEXT_PUBLIC_* credential 없음. 모든 공급자 요청 서버에서 처리 |
| localhost | category link 생성의 임시 URL은 path/query만 반환; 실제 canonical은 환경 설정 utility 사용. 로컬은 noindex |
| fixture/console | Production src에서 test fixture import·console.log 없음; 서버 필요한 오류 처리는 유지 |
| client bundle | 최대 JS chunk 391,187 bytes / gzip 89,479 bytes. 시설 원본 전체 JSON을 client로 import하지 않으며 Leaflet 기존 lazy boundary 유지 |
| Git/배포 제외 | git diff 검토; .env.local/node_modules/.next/work 및 인증 스크린샷 ignore 확인. 새 npm 의존성·버전 업데이트·테스트 삭제·lint/typecheck 비활성화 없음 |

이 저장소에는 이전 작업을 비교할 유효 HEAD commit이 없어서 git diff가 전체 신규 파일처럼 나온다. 실제 이번 수정 범위는 이전 `우리동네-생활지도-2026-10-05-최신.zip`과 줄바꿈을 정규화해 비교했다. Next가 생성한 next-env.d.ts의 dev/types → types 변경도 목록에 표시한다. 원격 Git history 및 이미 배포된 secret 노출 여부는 이 로컬 검사로 확정할 수 없다.

## 실제 화면 확인 결과

| URL / 동작 | 기대 결과 | 실제 결과 | 판정 |
|---|---|---|---|
| `/map?q=Gangnam%20Station&categories=subway`; 클러스터 2 → 확대 → 역 마커 | 실제 강남역·노선·도착 팝업 | 강남 Gangnam, 2호선 초록·신분당선 색상, 양방향 카드와 지연 안내 표시 | PASS |
| 같은 지도, 언어 picker KO/EN/简体中文/日本語 | UI·방향·버튼 번역, 공식 역명 보존 | 네 언어 전환 확인; 없는 공식 번역은 검증된 영문 fallback | PASS |
| 모바일 390×844 | 검색·필터·팝업에 가로 넘침 없음 | document width 375 ≤ viewport 390; overflow false | PASS |
| PC 1280×900 | 목록과 지도, 팝업 정상 | document width 1265 ≤ viewport 1280; overflow false | PASS |
| `/board` 정상 DB | 비밀번호 입력 포함 기존 게시판 | 글쓰기 폼·비밀번호·등록·최근 글 정상; console error/warn 없음 | PASS |
| `/board` 실제 DB 중단 후 reload | 전체 페이지 crash 대신 오류 안내 | 200, “게시글을 불러오지 못했습니다.” 표시 | PASS |
| DB 다시 시작 후 `/board` reload | 정상 조회 복구 | 기존 빈 게시판 안내로 복구 | PASS |
| 위치정보 미허용 상태 지도 | 검색과 지도 이용 가능 | GPS 승인 없이 강남 영문 검색·마커 정상. 명시적 거부/오래된 응답은 별도 단위검사 PASS | PASS |

업로드 파일 없음. 실제 HTTP 게시판 검사는 로컬 전용 disposable 글만 생성·수정·삭제하고 정확한 ID/제목/닉네임 조건으로 테스트 흔적을 정리했다. 사용자 글은 변경하지 않았다. 화면 증거는 `screenshots/security-production-desktop.png`, `security-production-mobile.png`, `security-production-board.png`, `security-db-outage.png`이다. 모바일 override는 검사 후 reset했고 지도 탭과 로컬 운영 미리보기 서버를 유지했다.

## Environment Variables

아래는 실제 src/scripts의 `process.env` 전체 목록이다. 값은 표시하지 않았다. Server 표시는 브라우저에 credential을 전달하지 않는다는 의미이며 SITE_URL/VERCEL_URL 도메인 자체는 canonical 등에 공개된다. Public 전용 환경변수는 없다.

| 변수 | 필요 여부 | 범위 | 목적 |
|---|---|---|---|
| DATABASE_URL | Required runtime | Server | 정식 PostgreSQL/PostGIS; 제한된 web login |
| SITE_URL | Required production 설정 권장; VERCEL_URL fallback 가능 | Server, 공개 도메인 | 최종 HTTPS origin, CSRF·canonical·sitemap |
| MIGRATION_DATABASE_URL | Optional; 분리 운영 시 Required CLI | Server/CLI only | migration owner URL, 웹 배포 설정에는 넣지 않음 |
| ADMIN_DATA_HEALTH_SECRET | Optional; 관리자 기능 시 Required | Server | 32자 이상 random 관리자 인증 |
| DATA_GO_KR_API_KEY | Optional; 해당 ingestion 시 Required | Server/CLI | 공공데이터 표준 API |
| PUBLIC_API_SCHEMA_FILE | Optional | Server/CLI | 표준 API schema, 기본 schemas/public.json |
| SEOUL_OPEN_DATA_API_KEY | Optional; 해당 ingestion 시 Required | Server/CLI | 서울 데이터 ingestion |
| SEOUL_API_BASE_URL | Optional; 인증 API ingestion 시 Required | Server/CLI | 확인된 공식 HTTPS base |
| CHILDCARE_API_KEY | Optional; 해당 ingestion 시 Required | Server/CLI | 어린이집 인증 |
| CHILDCARE_API_URL | Optional; 해당 ingestion 시 Required | Server/CLI | 확인된 공식 HTTPS URL |
| CHILDCARE_AREA_CODES | Optional; 해당 ingestion 시 Required | Server/CLI | 공식 지역 코드 |
| CULTURE_API_KEY | Optional; 해당 ingestion 시 Required | Server/CLI | 문화 전시 API |
| KAKAO_REST_API_KEY | Optional; geocoding 시 Required | Server/CLI | 공식 주소→좌표 처리 |
| SEOUL_SUBWAY_API_BASE_URL | Optional; 실시간 기능 시 Required | Server | 공식 realtime base |
| SEOUL_SUBWAY_API_KEY | Optional; 실시간 기능 시 Required | Server | 지하철 전용 인증키 |
| SEOUL_SUBWAY_ALLOW_HTTP | Optional, 기본 0 | Server | 제공기관 HTTP를 명시적으로 허용한 경우만 1 |
| VERIFY_BASE_URL | Optional tooling | Server/CLI | 검사 대상 origin; SITE_URL과 같아야 함 |
| NODE_ENV | 플랫폼 자동 / Required production | Server | Next 실행 모드 |
| VERCEL_URL | Optional, Vercel 자동 | Server, 공개 도메인 | SITE_URL 미설정 시 HTTPS fallback |
| VERCEL_ENV | Optional, Vercel 자동 | Server | preview/development noindex |

`.env.example`과 대조했으며 CLI owner URL 및 검사 변수를 보완했다. NODE_ENV/VERCEL_*는 플랫폼 관리 값이라 설명으로 기록했다. 예시 DB URL은 로컬 개발용 공개 default이며 운영 암호가 아니다.

## Remaining Risks

1. **개발 도구 미패치 취약점:** 전체 audit high 5개는 braces → micromatch → fast-glob → Next ESLint 관련 체인이다. 실제 취약점은 [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm), 현재 패치 버전 없음. 운영 의존성 audit는 0이다. force 수정이 제안하는 Next 14 lint downgrade는 하지 않았다. 신뢰된 고정 glob만 쓰고, 운영 runtime artifact에 lint/test/dev 서버를 포함하지 않는다. 패치가 발표되면 승인된 최소 의존성 업데이트와 전체 검증이 필요하다.
2. **지하철 HTTP 전송:** 기존에 사용자가 승인한 HTTP opt-in을 유지했다. HTTPS 실제 연결 시도는 성공하지 않았고, 현재 HTTP는 인증키와 응답의 전송 암호화를 제공하지 않는다. 이는 코드의 allowlist·리디렉션 금지로 해결되지 않는다. 공개 운영 전 제공기관에 동작하는 HTTPS endpoint를 확인하거나 HTTP opt-in을 0으로 두고 실시간 unavailable 안내를 사용해야 한다.
3. **실제 Supabase/정식 PostGIS 운영 미검증:** 로컬 PGlite/PostGIS는 개발 전용이다. 운영 DB에서 migration/RLS/인덱스/연결/TLS와 제한된 LOGIN 역할로 실제 query를 재검증해야 한다. DB owner/service role은 RLS를 우회할 수 있다. runtime LOGIN은 테이블 owner·superuser·BYPASSRLS가 아니어야 한다. 이 작업은 원격 DB 설정을 임의로 바꾸지 않았다.
4. **최종 도메인·배포 설정:** Vercel 프로젝트 생성/배포는 아직 하지 않았다. Node 24.x, 실제 HTTPS SITE_URL, 환경변수, 로그 접근권한, preview noindex, quota/timeouts를 실제 배포에서 확인해야 한다. localhost SITE_URL 그대로 배포하지 않는다. HTTPS HSTS/Secure cookie는 설정 기반으로 동작하며 실제 도메인 TLS는 미검증이다.
5. **외부 공급자와 가용성:** 지도 tile/길찾기, API quota, 관리 연락처 정확성, 미수집 지역·좌표 결측·데이터 노후화는 공급자·운영 관리가 필요하다. 현재 자료를 전국 전체·항상 최신으로 주장하지 않는다. edge WAF/rate limiting과 alert/backups는 원격 운영 환경에서 설정해야 한다.
6. **오래된 압축본:** 이전 ZIP은 이 보안 보완을 포함하지 않고 인증 신청 화면 이미지가 포함될 수 있다. 외부 공유에는 새 보안 보완 압축본을 사용한다. 실제 인증키 노출이 확인되면 공급자에서 키를 재발급하고 서버 설정을 교체해야 한다. 이 검사에서는 키 값을 출력하지 않았다.

비밀번호 비용은 [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)의 scrypt 권고를 기준으로 설정했다. 서버리스 메모리와 동시성에 맞춘 관측이 운영에서 필요하다.

## 배포 시 확인해야 할 조치

정식 DB에서 owner 전용 CLI 환경으로 migration을 적용하고 ingestion을 실행한다. 별도 web LOGIN에 neighborhood_runtime 역할만 부여하고 해당 계정의 권한으로 시설 검색·게시판·지하철 캐시·관리자 조회를 확인한다. owner credential은 배포 웹 앱의 DATABASE_URL 또는 다른 환경변수에 두지 않는다. SQL 정책은 이 앱의 23개 테이블을 대상으로 하며 다른 Supabase 서비스 테이블은 변경하지 않는다.

Vercel의 Node 24.x 및 정식 HTTPS origin을 설정하고 server-only key만 등록한다. self-hosting은 신뢰된 빌드 이후 별도 runtime artifact에 production dependencies만 설치하고 dev DB 서버를 배포하지 않는다. 소스 압축본의 공식 snapshot은 DB dump가 아니며 migration/seed/추가 ingestion은 별도 필요하다. 실제 배포 후 위 HTTP 검사와 Supabase 직접 접근 거부 검사를 반복해야 최종 운영 환경 검증이 된다.

## 변경 파일

전체 파일 목록은 같은 폴더의 `SECURITY_CHANGED_FILES.txt`에 기록한다. 주요 범위: 공통 HTTP 보안·proxy·site URL, 관리자/게시판 인증 및 API 제한, 외부 ingestion, DB 권한 migration, SEO 생성 경로, 검증/tests, 환경 예시·Node 설정. Next가 생성한 타입 참조 및 검사 결과 문서·스크린샷을 포함한다. 핵심 기능·테스트·validation을 삭제하거나 mock으로 교체하지 않았다.

## 최종 판정

**PRODUCTION BUILD READY**

정의: 요청한 최종 5개 명령이 모두 성공하고 로컬 Production 모드에서 회귀·보안 검증이 통과했다. 실제 원격 배포가 완료됐거나 위 Remaining Risks가 모두 해소됐다는 뜻은 아니다.
