# 게시판 / 주민센터 / 구청 적용 결과

## 수정 범위

- 게시판: `db/005_board.sql`, `src/lib/board.ts`, `src/services/board.ts`, `src/app/api/board/route.ts`, `src/app/board/page.tsx`, `src/components/board.tsx`.
- 기존 데이터 안내 메뉴 교체: `src/app/layout.tsx`, `src/app/sources/page.tsx`, `src/app/page.tsx`, `src/components/event-results.tsx`.
- 시설 분류와 공식 데이터 연결: `src/lib/categories.ts`, `src/lib/validation.ts`, `src/ingestion/sources.ts`, `src/ingestion/adapters.ts`, `src/components/map-explorer.tsx`, `data/official/manifest.json`, 신규 공식 CSV/JSON/ZIP.
- 관련 화면 스타일/다국어 문구: `src/app/globals.css`, `src/lib/i18n.ts`.
- 검증: `tests/board.test.ts`, `tests/administrative.test.ts`, `scripts/verify-map-features.ts`.
- 새 패키지 설치, package.json/lockfile 변경, 기존 테스트 삭제 없음. 기존 작업 트리에는 앞선 작업의 변경 사항이 함께 존재함.

## 게시판

상단 ‘데이터 안내’ 대신 ‘게시판’을 표시. `/sources`는 `/board`로 307 이동. 건의사항/오류 신고, 선택 닉네임, 제목, 내용, 등록 일시를 표시한다. 글은 기존 PostgreSQL에 저장하며 20개씩 페이지를 제공한다. 시설 상세의 데이터 출처는 유지했다.

제목 3–100자, 내용 10–3000자. 빈 글, 미지원 종류, 추가 필드는 거부한다. SQL 매개변수 사용, React의 텍스트 출력, 다른 Origin 거부, 요청 크기 제한을 적용했다. DB의 원자적 카운터로 방문 쿠키별 분당 3건, 전체 분당 20건을 제한한다. IP 주소를 저장하지 않는다. 날짜는 서버/브라우저가 동일한 숫자형 KST로 표시한다. 전송 실패 시 입력을 유지한다.

게시글은 공개되며 개인정보를 적지 않도록 안내한다. 로그인, 운영자 삭제/답변, 스팸 신고는 이번 요청에 포함되지 않았으며 아직 없다. 쿠키별 제한은 쿠키 변경으로 우회할 수 있고, 전체 제한은 다른 이용자의 등록에도 영향을 줄 수 있다. 실제 공개 운영에는 운영 정책과 관리 기능이 필요하다.

## 주민센터와 구청

현재 정확히 **주민센터 53곳, 구청 25곳, 좌표 확인 78곳**을 수록했다. 두 시설은 다른 종류와 동시에 선택 가능하며 공통 전화/길찾기/상세정보 기능을 사용한다. 확인되지 않은 전화번호·홈페이지·예약 주소는 만들지 않았다.

| 자료 | 수 | 기준일 | 공식 출처 |
|---|---:|---|---|
| 마포구 동주민센터 | 16 | 2026-07-01 | https://www.data.go.kr/data/15116534/fileData.do |
| 금천구 주민센터 | 10 | 2026-07-03 | https://www.data.go.kr/data/15116643/fileData.do |
| 송파구 동주민센터 | 27 | 2023-06-30 | https://www.data.go.kr/data/15116616/fileData.do |
| 서울 25개 구청 | 25 | 2022-12-07 | https://data.seoul.go.kr/dataList/OA-21698/A/1/datasetView.do |

마포 CSV는 빈 마지막 열을 제외한 JSON도 보관한다. 송파 CSV는 실제 값이 위도 열에 경도, 경도 열에 위도로 들어 있어 **이 자료에만** 축 보정을 적용했다. 원본 행과 CSV를 보존하며 값 범위가 달라지면 수집을 실패시킨다.

동작구청은 ‘장승배기로 70’, 광진구청은 ‘아차산로 400’으로 이전한 주소를 각 구청 공식 홈페이지에서 확인했다. 두 청사의 좌표는 OpenStreetMap Nominatim 결과 중 자치구·도로명·건물번호·정부청사 유형을 모두 만족한 결과로 보정했으며 출처/ODbL을 함께 보관했다. 2022년 원본 기준일을 새 자료처럼 바꾸지 않고 주소 확인일을 별도로 기록했다. 동작구청 대표전화는 공식 홈페이지에서 확인했다.

주민센터는 서울 전체나 전국 전체를 수록한 것이 아니다. 마포·금천·송파 범위를 지도에 명시했다. 다른 구·지역은 추가 공식 자료가 필요하다. 송파와 구청 원본은 오래된 자료라 두 이전 청사를 제외한 변동 여부를 모두 최신으로 보증하지 않는다. ‘구청역’ 등 이름이 비슷한 다른 장소는 구청으로 분류하지 않는다.

## 검증 명령과 결과

- `npm.cmd run db:migrate`: 성공.
- 4개 신규 source의 `npm.cmd run ingest -- --source … --file …`: 25+16+10+27건 등록, 실패 0건.
- `npm.cmd run test`: 36개 성공, 실패/건너뜀 0개. 별도 DB 스키마에서 동시 등록 제한, 저장, 제한 초기화, 실패 시 전역 카운터 rollback을 검증했다.
- `npm.cmd run build`, `npm.cmd run lint`, `npm.cmd run typecheck`: 성공.
- `npm.cmd audit --omit=dev`: 취약점 0개.
- `npm.cmd run verify:http`: 기존 HTTP 검증 21개 성공.
- `node --import tsx scripts/verify-map-features.ts`: 11개 시설 분류 모두 좌표 있는 결과 확인. 주민센터 53, 구청 25, 동시 선택 78, 기존 소방/119 통합과 범죄/날씨 확인. `/api/board` 정상, `/sources`의 `/board` 이동 확인.
- `git diff`, `git diff --check`: 관련 변경 검토, 공백 오류 없음. 기존 작업의 줄바꿈 안내는 존재한다.

## 실제 브라우저 검증

| URL / 조작 | 기대 | 실제 / 결과 |
|---|---|---|
| `/board`, 빈 상태에서 등록 클릭 | 저장 차단 | 필수 항목 2개 invalid, 글 0개 / 성공 |
| `/board`, 오류 신고·제목·내용·닉네임 작성 후 등록 | 글 저장 | 성공 문구와 글 1개 / 성공 |
| `/board`, 새로고침 | 등록 글 유지 | 제목·내용·작성자·KST 일시 유지 / 성공 |
| 본문에 `<script>` 문구 입력 | 글자로 표시 | 게시글 내부 script 요소 0개, 원문 텍스트 표시 / 성공 |
| 언어를 English로 선택 | 입력 UI 번역 | Community board / Post type / Title / Content / Post 표시 / 성공 |
| 폭 390px에서 `/sources` 접속 | 게시판 이동, 가로 넘침 없음 | `/board`, documentWidth 375 < viewport 390 / 성공; 화면 크기 원복 |
| `/map?categories=community-center,district-office&viewport=126.7,37.4,127.3,37.7` | 두 종류의 시설 표시 | 78곳과 두 선택 상태, 지도 원형 마커 표시 / 성공 |
| 동작구청 마커 클릭 | 신청사 주소와 행동 | 장승배기로 70, 전화/길찾기/홈페이지/상세 표시 / 성공 |
| 가산동 주민센터 마커 클릭 | 주소와 전화 링크 | 가산로 129, `tel:0226272501` / 성공 |

검증용 게시글은 증빙 촬영 후 그 글 1개만 제거했다. 복구용 사본은 `work/`에 보관했다. 실제 전화를 걸지는 않았다.

증빙: `screenshots/board-persistence.png`, `screenshots/administrative-map.png`.
