# 구현 및 검증 보고서

검증일: 2026-10-05. 프로젝트: 우리동네 생활지도. 시작 디렉터리는 비어 있었고 기존 앱/DB/테스트가 없었습니다. 따라서 요청된 핵심 서비스만 새로 구축했습니다. 사이드 브라우저의 로컬 미리보기는 유지했습니다. 공개 배포나 계정 가입은 하지 않았습니다.

## 작업 전 확인과 판정 기준

- 재현 상태: 빈 디렉터리여서 검색/지도/상세/ingestion이 없었습니다. 추가 요청은 어린이집·박물관·미술관·별도 전시 도메인과 공통 시설 Action입니다.
- 관련 범위: src/app, components, services, ingestion, lib, map, db, scripts, tests 및 실행 설정. 기존 기능과 무관한 회원/부동산/커뮤니티/결제/추천 기능은 추가하지 않았습니다.
- 원인/필요 작업: 앱·스키마가 없으며, 공공데이터별 형식·좌표·무료 근거가 달라 provider-specific 검증이 필요했습니다.
- 성공 기준: 실제 그늘막 검색 41건; 공식 fixture 없는 공개 DB; bbox 결과 최대 100개; 반경 500/1000/3000m 이내 서버 거리순 결과; 빈 요금 FREE 0건; 112/119 일반 전화 버튼 0개; 없는 예약 버튼 0개; 현재 전시 종료일 ≥ 서울 날짜; 모든 필수 검증 exit 0; 모바일 가로 overflow 0px.
- 실패 기준: 브라우저 공공 API 호출/실제 키 노출, 허구 시설 표시, 유료·빈요금 무료 오판, 같은 원본 재적재 시 신규 중복, 수집 실패로 기존 자료 삭제, 실제 마커 클릭 불가, 날짜에 맞지 않는 현재 전시, 검증 실패.
- 검증 명령: test, lint, typecheck, build, verify:http, audit --omit=dev, git diff/--check. 명령 전체는 README에 있습니다.

## 요청된 보고 항목 16개

1. 조사 저장소: nextjs-leaflet-starter, citistanbul, seoul-opendata-mcp, schools-to-119centers. 실제 metadata/tree/README/관련 구현을 확인했습니다. 상세 URL은 THIRD_PARTY_NOTICES.md에 있습니다.
2. 라이선스: 네 저장소 모두 실제 tree의 LICENSE 파일을 찾지 못했고 GitHub license=null이었습니다. starter/MCP README의 MIT 언급과 실제 LICENSE 부재를 구분했습니다.
3. 실제 재사용: 외부 저장소 코드 재사용 0개. 공식 Leaflet npm 패키지를 사용했습니다. package dependency license를 확인하고 production inventory와 LICENSE/NOTICE 본문을 저장했습니다.
4. 직접 구현: 지도 provider/viewport/선택 패널/모바일 배치, 위치 권한 버튼, server bbox·반경 검색, adapter·정규화·원본 보존·upsert·중복 후보, 지오코딩 큐, 시설 Action, SSR 상세·지역 SEO, 전시 별도 도메인.
5. 미사용: localStorage POI·외부 저장소 코드·Elasticsearch·DuckDB·Python backend·production MCP 실시간 조회. 데이터 정확성/라이선스/운영 구조에 맞지 않아 제외했습니다. Python은 개발 중 공식 문서/공식 포털 자료를 점검하는 일회 도구로만 사용했습니다. 앱·worker는 TypeScript입니다.
6. 추가 의존성: Next 16.3.8, React/React DOM 19.3.0, pg 8.23.1, drizzle-orm 0.45.3, zod 4.6.5, ExcelJS 4.4.0, Leaflet 1.9.4, fast-xml-parser 5.11.2, server-only. 개발용 TS 6.0.3, Tailwind 4.3.3, ESLint 9.39.5, eslint-config-next 16.3.8, tsx 4.23.15, 타입 정의 및 PGlite 세 패키지. 필요 이유는 새 앱 실행·서버 DB/파일/XML·지도·검증이며 lockfile에 고정했습니다. ExcelJS uuid override 11.1.1은 해당 사용 경로와 실제 XLSX 적재를 확인한 한정 보안 수정입니다. 전역 설치·외부 셸 스크립트 실행·외부 저장소 코드 복사는 없습니다.
7. 파일: 전체 목록은 CHANGED_FILES.txt. 주요 파일군은 db/*.sql, src/ingestion/*, services/facilities.ts/events.ts/sitemap.ts, lib/actions.ts/fees.ts/event-dates.ts, components/facility-actions.tsx/map-view.tsx/map-explorer.tsx 및 app 라우트, scripts/*, tests/*입니다. 빈 프로젝트에서 모두 신규 파일입니다. Next dev가 AGENTS.md/CLAUDE.md 안내 파일을 자동 생성했습니다.
8. DB: facilities/regions/sources/source_records/ingestion_runs/duplicate_candidates/geocoding_jobs, fee_status·attributes 확장, 별도 events와 근거를 남기는 event_facility_links. geography generated column과 GiST, source identity unique, 기간·시설·지역 index를 적용했습니다. 원본은 JSONB/해시별 이력으로 보존합니다.
9. 지도: 실제 OSM tile/Leaflet 마커, 시설 선택 정보/Action, 검색 지역으로 이동, bbox/category/free/subtype/기간/반경 조회, 400ms debounce·요청 취소·최대 100개. 모바일은 검색/필터 → 지도 → 목록 순서입니다. 마커도 버튼 aria-label과 키보드 Enter/Space를 제공합니다. 지도 초기화 취소 처리를 수정해 개발 모드 중복 초기화 실패를 해결했습니다.
10. PostGIS: ST_DWithin/ST_Distance 미터 단위 실DB 테스트와 HTTP 세 반경 검증 통과. 실제 지도 좌표(37.54,127.05)에서 500m 6곳 → 1km 22곳 → 3km 302곳을 브라우저에서 확인했습니다. 사용자의 실제 GPS 좌표나 권한 승인을 대신 사용하지 않았습니다.
11. Tests: npm.cmd run test — 19개 통과, 실패 0, skip 0. 별도 스키마 DB 검증과 XML pagination/단일 item/원본, CSV, 어린이집 subtype/필드, 박물관 구분/요금, 전시 기간/연결 미확인, Action 안전성, 투영좌표, geocoder ambiguity, 그늘막 관리번호 재사용을 확인했습니다. 어린이집/전시/제설함의 실제 인증 요청은 미실행이며 mock fixture로 계약/parser를 검증했습니다.
12. Lint: npm.cmd run lint — 오류 0, 경고 0.
13. Typecheck: npm.cmd run typecheck — 통과.
14. Build: npm.cmd run build — Next production build 통과. 검색/지도/시설 상세/전시 상세/지역/API/sitemap 라우트가 생성됩니다. npm.cmd run verify:http — 실제 로컬 HTTP 21개 검증 통과. npm.cmd audit --omit=dev — 취약점 0개. git diff --check — 통과; 공식 원본·LICENSE 본문은 원본 공백/인코딩을 보존하도록 attribute에 명시했습니다.
15. 필요한 환경변수: 운영 DATABASE_URL/SITE_URL, DATA_GO_KR_API_KEY(공공시설·박물관 전국 pagination), CHILDCARE_API_KEY/CHILDCARE_API_URL/CHILDCARE_AREA_CODES, SEOUL_OPEN_DATA_API_KEY/SEOUL_API_BASE_URL, CULTURE_API_KEY, KAKAO_REST_API_KEY. 아직 실제 키를 받지 않았습니다. 전시 API는 공식 API_CCA_145, 어린이집 최신 상세는 cpmsapi030, 서울 제설함 서비스는 viAdvBase입니다. 확인되지 않은 HTTPS 지원은 가정하지 않았습니다.
16. 다음 우선순위: 어린이집·서울 제설함의 HTTPS 공식 연결/공식 파일 확보 → 인증 키를 서버 환경에 설정 → 실제 integration과 전국 표준 API 전체 수집 → 지오코딩으로 현재 주소만 있는 경찰/소방/119 지도 제공 범위 확대 → 정식 운영 PostgreSQL/PostGIS·공개 도메인·tile 공급자 설정 → 수집 주기와 운영 모니터링. 아직 제공받지 못한 인증정보가 있어 이 단계들을 완료로 표시하지 않았습니다.

## 데이터/추가 기능 적용 상태

| 요청 | 구현·검증 | 실제 수집 상태 |
|---|---|---|
| 무료 공공시설 | N/Y 근거·원본·서비스·지도·상세·검색·SEO | 공식 포털 일부 498곳 |
| 경찰 | API 계약 미확인 시 공식 CSV 대체·상세·주소 길찾기 | 지구대/파출소 2,047곳; 일반 전화/좌표는 원본 미제공 |
| 소방서/119 | CSV adapter·전화/주소 길찾기·상세·검색 | 242/1,147곳; 좌표 미제공 |
| 서울 그늘막 | XLSX 다중 헤더·정확한 식별·지도/검색 | 받은 5,208행, 5,207곳, 원본 이력 5,208행 |
| 서울 제설함 | viAdvBase pagination·투영좌표 보존/위경도 오인 금지 | 인증·HTTPS/공식 파일 필요; 가짜 자료 없음 |
| 어린이집 | 최신 상세 schema·원본 유형·7종 subtype·정원/현원/교직원/보육실/면적/놀이터/CCTV/차량/인가/팩스/상태·Action·지역 SEO | 실제 인증 미실행; 없는 subtype 필터는 표시하지 않음 |
| 박물관/미술관 | 표준 schema·ownership 보존·구분 확인 불가 시 문화시설·연령별 요금·운영/소개/교통·Action·SEO | 일부 493곳; 무료 박물관 164곳 |
| 전시 | 별도 events·XML API/pagination·기간/4종 요금 상태·현재/주/주말/달·상세/검색/지도·근거 있는 시설 연결·지역 SEO | 실제 인증 미실행; 테스트 전시는 공개 DB에 없음 |
| 공통 Action | 전화/tel/복사, provider 길찾기, 안전한 홈페이지, 실제 예약 URL만, 상세, 실제 현재 전시 수만 | 전화·길찾기·복사·마커 실제 확인; 예약 parser 조건 검증 |
| SEO | SSR 텍스트·metadata/canonical/OG·Breadcrumb·데이터가 있을 때만 지역/카테고리·분할 sitemap | 실제 HTML/sitemap/빈 조합 404 검증 |

## 실제 화면 기록

업로드 파일: 브라우저 업로드 없음. 공식 CSV/XLSX/JSON은 CLI에서 서버 적재했습니다. 화면에 실제 데이터가 없는 fixture를 넣지 않았습니다.

| 접속 URL/조작 | 기대 결과 | 실제 결과 | 판정 |
|---|---|---|---|
| / — 검색창에 성수동 그늘막 입력, 검색 클릭 | SHADE/지역 검색 결과 | 41곳, 원본 주소·2026-09-10 기준일 | 성공 |
| /map?q=성수동+그늘막 — 지도에서 보기, SD웨딩센터 앞 마커 클릭 | 실제 지도/시설 popup/해당 Action만 | OSM tile·주소·기준일·길찾기·상세, 전화 없음 | 성공 |
| 위 지도 — 390×844 viewport | 검색/필터→지도→목록, popup 사용 | 모바일 배치/선택 패널 표시 | 성공 |
| /search?category=museum&free=1 | 확실한 무료 박물관만 | 164곳, 연령별 0원 근거 표시 | 성공 |
| 가천박물관 번호 복사 클릭 | 읽기 쉬운 번호 복사 상태 | 복사됨 표시; tel:0328334747와 032-833-4747 분리 | 성공 |
| /place/place-museum-2728a71b-239d-5612-a1a8-43b2dfe3902b — 상세 링크 클릭 | 운영/휴관/요금/주소/출처/주변 시설 | 실제 정보와 지도, 주변 박물관 463m | 성공 |
| /search?category=shade&lat=37.54&lng=127.05&radius=500 — 1km/3km 클릭 | 반경별 거리순 결과 | 6 → 22 → 302곳, 반경 변경 URL/거리 표시 | 성공 |
| /search?q=이번+주+무료+전시 | 전시 전용/주간/무료, 허구 전시 없음 | 주간 무료 조건, 전시 0건/미수집 안내 | 성공 |
| /search?category=childcare | 수집 전 상태/없는 subtype 숨김 | 0곳, 전체 어린이집만 표시 | 성공 |
| / — 모바일 390px 설정 | 홈 카테고리 8개/가로 overflow 0 | cards=8, clientWidth=scrollWidth=375(스크롤바 제외) | 성공 |

화면 증거: screenshots/home-desktop.png, home-mobile.png, map-desktop.png, map-mobile.png. viewport 임시 설정은 원래대로 복구했고 홈 미리보기 탭을 유지했습니다.

## 발견·수정한 문제

- 개발 Strict Mode의 비동기 import 이후 취소된 지도 초기화가 컨테이너를 먼저 만들고 두 번째 초기화가 실패했습니다. 실제 브라우저 로그의 `Map container is already initialized`로 확인하고 AbortSignal 체크를 추가했습니다. 이후 실제 마커 클릭/타일 렌더링을 검증했습니다.
- 그늘막 원본 31개 관리번호 그룹에 서로 다른 장소가 있었습니다. 관리번호만 사용했던 식별을 주소·좌표를 포함한 키로 확장하고 기존 5,150개 UUID를 유지하는 트랜잭션 upgrade 뒤 57개 장소를 추가했습니다. 같은 관리번호/주소/좌표의 1개 반복 행은 갱신되며 서로 다른 설치일/표기 등 원본은 5,208개 이력에 보존됩니다.
- 로컬 DB socket이 startup search_path option을 적용하지 않아 첫 DB 테스트가 공개 개발 스키마를 참조했습니다. 시험 행을 즉시 제거하고 모든 테스트 SQL의 테이블을 test_UUID 스키마로 한정했습니다. 이후 공개 시험 시설 0건과 반복 테스트를 확인했습니다. 이 환경은 운영 DB가 아닙니다.
- 파일 재적재가 이미 확인한 지오코딩 좌표를 지우지 않도록 같은 주소의 geocoded 값을 보존했습니다. 주소가 바뀌면 큐 상태를 다시 pending으로 설정합니다. 실DB 회귀 테스트가 있습니다.

## 남은 위험 및 사용자 확인

- 실제 인증 integration은 완료되지 않았습니다. 키를 채팅에 붙이지 말고 서버 .env.local에 설정해야 합니다. API별 이용 승인/범위, 어린이집·서울 HTTPS 지원 또는 공식 파일이 필요합니다. HTTP로 인증키를 전송하는 우회는 없습니다.
- 공공시설/박물관 표준의 전국 전체 수집, 어린이집/전시/제설함 실제 데이터, 현재 좌표 없는 시설의 지오코딩은 남았습니다. 현재 자료 범위를 Sources 화면에 표시합니다.
- 박물관 표준 원본의 소유 구분을 종류 구분으로 잘못 사용하지 않습니다. 명시된 이름으로도 확정할 수 없는 종류는 CULTURAL_FACILITY로 유지합니다. 더 정확한 공식 종류 필드가 확보되면 mapping을 보완할 수 있습니다.
- 전시 공식 schema에는 주소/위경도/시설ID가 없어 자동 강제 연결하지 않았습니다. 실제 공식 근거를 검토한 연결 파일을 사용해야 전시 지도를 그릴 수 있습니다.
- 일부 source의 별도 이용조건은 공식 상세 문서에서 확정하지 못했으며 null입니다. 공개 배포 전 해당 source의 이용 승인/표시 조건을 확인해야 합니다. 지도 공급자는 [OSM tile 정책](https://operations.osmfoundation.org/policies/tiles/)에 맞는 공개 운영 설정이 필요합니다.
- 개발 의존성 전체 audit에는 ESLint glob 경로 high 5개가 남습니다. 실행 의존성 audit는 0입니다. 자동 major downgrade는 적용하지 않았습니다.
- 로컬 PGlite/PostGIS 확장은 개발용 실험적 환경입니다. 사용자에게 넘기는 운영 배포는 정식 PostgreSQL/PostGIS와 실제 SITE_URL을 확인해야 합니다. 검색엔진 실제 등록/순위·실제 전화 연결·외부 예약 완료·사용자 GPS 권한 승인까지 검증한 것은 아닙니다.

## 자체 리뷰

git diff에서 요청과 관계없는 제품 기능/외부 저장소 코드/테스트 삭제/토큰 출력/대량 파일 이동이 없음을 확인했습니다. 새 의존성은 새 앱과 지정된 데이터 처리를 위한 것만 사용합니다. 공식 원본은 해시와 원래 인코딩을 보존하고, .env.local·work DB·node_modules·.next는 Git diff에 포함되지 않습니다. 전체 파일 목록을 함께 제공합니다.
