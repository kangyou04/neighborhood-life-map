# 우리동네 생활지도

한국의 공식 공공데이터를 서버에서 적재하고, PostgreSQL/PostGIS에서 검색한 결과를 Next.js로 제공합니다. 미리보기: http://127.0.0.1:3000/

최신 보안·배포 전 검사 결과와 운영 환경변수/남은 위험은 [SECURITY_PRODUCTION_REVIEW.md](docs/SECURITY_PRODUCTION_REVIEW.md)를 확인하세요. 아래 최초 구현 데이터 표는 이후 추가 수집 전 기록입니다.

## 실행

Node.js 24.x를 사용합니다. `.nvmrc`의 검증 버전은 24.15.0이며 Vercel도 24.x로 설정합니다. 의존성은 package-lock.json으로 고정했습니다.

```powershell
npm.cmd ci
Copy-Item .env.example .env.local
npm.cmd run db:local
```

DB 터미널을 켜 둔 상태에서 다른 터미널을 엽니다.

```powershell
npm.cmd run db:migrate
npm.cmd run seed:official
npm.cmd run dev
```

`seed:official`은 포함된 공식 원본의 SHA-256을 확인한 뒤 순차 적재합니다. `data/official/manifest.json`에 출처, 기준일, 수집 범위가 있습니다. 반복 실행은 같은 원본 식별자의 시설을 갱신합니다. 공개 화면에 테스트 시설을 넣지 않습니다.

로컬 DB는 PGlite의 PostgreSQL wire protocol과 실험적 PostGIS 확장을 사용하는 개발용 환경입니다. 데이터는 `work/local-postgres`에 유지됩니다. 운영 환경은 정식 PostgreSQL/PostGIS DB의 DATABASE_URL로 교체하고 migration을 실행하세요. 운영 DB에는 이 개발용 DB 서버를 사용하지 않습니다. SITE_URL도 실제 공개 도메인으로 설정해야 canonical·sitemap이 해당 도메인을 사용합니다.

## 구현 구조

공식 CSV/XLSX/JSON/XML → source adapter → validation/normalization → 원본 JSONB·시설/전시 → PostgreSQL/PostGIS → server service → Next.js SSR·지도.

- facilities: 공공시설, 경찰, 소방서, 119안전센터, 그늘막, 제설함, 어린이집, 박물관, 미술관, 구분 미확인 문화시설.
- events: 기간이 있는 전시. 시설과 별도 테이블이며 불확실한 facility_id는 null입니다.
- source_records: 처리 전 원본을 해시별 보존합니다. 잘못된 행도 정규화 실패로 원본이 사라지지 않습니다.
- ingestion_runs: 받은 행/신규/갱신/실패와 수집 상태. 실패·0건 응답은 기존 정보를 지우지 않습니다.
- geocoding_jobs: 좌표 없는 시설의 서버 작업 큐. 동시에 실행할 때 SKIP LOCKED를 사용하고, 최대 3회 시도합니다.
- duplicate_candidates: 서로 다른 출처 간 이름·주소·카테고리가 같은 후보를 기록하고 강제 병합하지 않습니다.

지도는 Leaflet/OpenStreetMap입니다. provider interface가 UI와 지도 SDK를 분리합니다. 지도 이동 요청은 400ms debounce, 이전 요청 취소, bbox/category/limit 서버 검색을 사용합니다. 한 번에 최대 100개 마커만 받습니다. 지도 API 실패 시 기존 목록을 유지합니다. 전화·길찾기·홈페이지·예약 URL 생성과 유효성 검사도 공통 utility에 있습니다. 카카오 길찾기를 기본으로 사용하고, 새 DirectionsProvider로 교체할 수 있습니다.

주변 검색 반경은 500/1000/3000m입니다. 서버 ST_DWithin, ST_Distance와 geography(Point,4326)/GiST를 사용합니다. 사용자의 GPS는 내 주변 찾기 버튼과 권한 승인 후 사용하며 시설 DB에 저장하지 않습니다. 운영시간 원본을 보여주며, 공휴일 정보를 확보하지 않은 상태에서 오늘 영업 중이라고 추정하지 않습니다.

## 최초 구현 시 공식 데이터 기록

| 원본 | 받은 행 | 시설로 저장 | 범위 |
|---|---:|---:|---|
| 전국 공공시설 개방 표준 | 499 | 498 | 공식 포털의 일부 공개 목록 |
| 경찰청 지구대·파출소 | 2,047 | 2,047 | 공식 CSV; 전화·좌표 미제공 |
| 소방서 | 242 | 242 | 공식 CSV; 좌표 미제공 |
| 119안전센터 | 1,147 | 1,147 | 공식 CSV; 좌표 미제공 |
| 서울 그늘막 | 5,208 | 5,207 | 공식 XLSX; 위치가 같은 1개 식별자 중복 |
| 박물관·미술관 표준 | 499 | 493 | 공식 포털의 일부 공개 목록 |

총 9,634개 시설입니다. 공공시설·박물관은 전국 전체 수집 완료를 의미하지 않습니다. 원본 자체의 반복 행은 upsert되며 원본 이력은 별도로 남습니다. 그늘막은 관리번호가 다른 장소에 재사용된 경우 주소·좌표로 구분합니다. 기존 개발 DB의 URL을 유지하는 1회 upgrade 스크립트도 포함했습니다.

어린이집·제설함·전시는 인증/추가 원본 없이 가짜 자료로 채우지 않습니다. 각각 모델·parser·adapter·검색·화면 경로를 구현하고 fixture로 검증했습니다. 실제 데이터 적재 전에는 화면에 수집 전/0건 상태가 보입니다.

## 추가 수집

모든 키는 `.env.local`에 서버 전용으로 설정합니다. 키를 NEXT_PUBLIC 변수에 넣지 마세요.

```powershell
# DATA_GO_KR_API_KEY 필요: 공공시설·박물관 표준 API pagination
npm.cmd run ingest -- --source public
npm.cmd run ingest -- --source museum
# CULTURE_API_KEY 필요: 공식 통합 전시 XML API
npm.cmd run ingest:events
# CHILDCARE_API_KEY + 검증된 HTTPS URL + 공식 시군구 arcode 목록 필요
npm.cmd run ingest -- --source childcare
# SEOUL_OPEN_DATA_API_KEY + 검증된 HTTPS 서울 API base URL 필요
npm.cmd run ingest -- --source snow
# KAKAO_REST_API_KEY 필요: 좌표 없는 시설 50곳까지 처리
npm.cmd run geocode -- --limit 50
```

서울 제설함 공식 서비스는 `viAdvBase`입니다. G2_XMIN/G2_YMIN은 투영 좌표이므로 위·경도로 임의 저장하지 않습니다. 확인된 공식 문서는 HTTP:8088 예시를 제공하지만 HTTPS:8088 검증은 실패했습니다. 인증키를 HTTP로 전송하는 우회를 넣지 않았습니다. 제공기관의 HTTPS 경로 확인 또는 공식 파일을 이용하세요.

어린이집 최신 상세 문서는 cpmsapi030과 arcode를 사용합니다. 원본 유형(국공립/민간/가정/직장/부모협동/사회복지법인/법인·단체등)을 보존하고 내부 subtype으로 정규화합니다. 공식 예시는 HTTP입니다. api.childcare.go.kr의 실제 HTTPS 지원을 확인한 뒤 CHILDCARE_API_URL을 설정해야 합니다. 허용되지 않은 호스트로 인증키를 전송하지 않습니다.

경찰 공통 POI LINK API의 직접 응답 계약을 확인하지 못했으므로, 공식 경찰청 CSV 대체 출처를 사용합니다. 해당 API 주소/필드를 추측한 구현은 없습니다.

전시 API는 API_CCA_145이며 TITLE/LOCAL_ID/CNTC_INSTT_NM/PERIOD/CHARGE 등 공식 필드를 처리합니다. 이 API의 확인된 문서에는 시설 식별자·도로명주소·WGS84 좌표가 없습니다. 장소 이름만 비슷하다고 시설에 연결하지 않습니다. 공식 근거를 검토한 UUID 연결 JSON을 아래 명령으로 적용할 수 있습니다. 연결 이후 시설의 실제 주소·좌표를 이용합니다.

```powershell
npm.cmd run events:link -- --file work/reviewed-links.json
```

JSON 형식: `[{"event_id":"UUID","facility_id":"UUID","evidence_url":"https://공식-근거-URL"}]`. 전체 연결·근거 기록은 한 트랜잭션으로 처리합니다. 홈페이지와 예약 URL은 별도입니다. 실제 URL이 없는 예약 버튼은 숨깁니다.

공식 파일을 받았다면 `npm.cmd run ingest -- --source SOURCE --file FILE --reference-date YYYY-MM-DD`로 수집할 수 있습니다. CSV는 UTF-8/CP949, 그늘막은 공식 다중 헤더 XLSX를 처리합니다. ZIP 안 CSV는 먼저 추출합니다. 전시는 공식 필드명 배열 JSON을 `ingest:events -- --file FILE`로 입력합니다.

## 요금과 전시 기간

무료는 명확한 N/무료/0/0원 근거에만 적용합니다. null·빈값은 UNKNOWN입니다. 연령별 요금 차이와 일부 무료는 보존합니다. 추가 요금·조건부 할인 정보가 불명확하면 무료 전체 판정을 하지 않습니다.

전시 상태는 서울 시간 날짜로 계산합니다. 현재 전시는 시작일 ≤ 오늘 ≤ 종료일입니다. 이번 주·주말·달 검색은 오늘 이후 해당 기간과 겹치는 전시를 찾으며, 이미 종료된 전시를 제외합니다. 기간 미확인 전시는 현재 목록에 넣지 않습니다.

박물관 표준 데이터의 `박물관미술관구분` 실제 값은 소유 구분(국립/공립/사립/대학)입니다. 이 값은 raw_data/ownership에 보존합니다. 시설명에 한 종류가 명확히 적힌 경우에만 분류하고, 둘 다 적혔거나 명시되지 않으면 구분 미확인 문화시설로 유지합니다.

## SEO와 검증

실제 시설·전시 상세에는 canonical/OG/출처/기준일과 BreadcrumbList를 제공합니다. 데이터가 없는 지역·종류 조합은 404이며 sitemap에 넣지 않습니다. sitemap은 DB에서 URL을 생성하고 40,000개씩 읽습니다. 검색·지도는 noindex이며 API는 robots에서 제외합니다. 실제 시설·지역 텍스트는 지도 JavaScript 없이 SSR HTML에서 읽을 수 있습니다.

```powershell
npm.cmd run test
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npm.cmd run verify:http
npm.cmd audit --omit=dev
```

DB 테스트는 별도 test_UUID 스키마에 테이블을 명시적으로 한정하고 종료 후 해당 스키마만 정리합니다. DB 연결이 없으면 DB 테스트를 skip합니다. 현재 로컬 검증에서는 skip 없이 통과했습니다. verify:http은 실행 중인 서버의 실제 API·SSR·sitemap을 검사합니다.

개발 도구의 전체 audit에는 ESLint의 glob 의존성 관련 high 5개가 남습니다. 제안된 자동 수정은 Next 14용 lint 설정으로 major downgrade하기 때문에 적용하지 않았습니다. 실행 의존성의 audit는 0개입니다. 상세 검증 기록과 미완료 인증 연동은 `docs/IMPLEMENTATION_REPORT.md`를 참고하세요.
