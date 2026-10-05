# 1~8 개선 작업 보고 (2026-10-05)

## 수정한 파일
- src/lib/search-language.ts, categories.ts, i18n.ts: 수동 다국어 검색 별칭 및 안내 번역.
- src/map/clusters.ts, leaflet-provider.ts, src/app/globals.css: 가까운 마커 묶음, 숫자 버튼, 확대 및 같은 위치 시설 선택.
- src/components/map-explorer.tsx, data-coverage.tsx, map-weather.tsx, facility-facts.tsx: 안내 접기, 수집/좌표/갱신 상태, 제설함 연결, 관리기관 및 운영정보.
- src/services/facilities.ts: 공식 운영상태가 '폐지'인 어린이집 지도·검색 제외. 원본 및 상세정보 보존.
- src/ingestion/adapters.ts, data/official/mapo-contacts.json: 마포 주민센터 16곳 공식 홈페이지 전화·운영시간·휴무·홈페이지 보강. 기존 원본 그대로 보존.
- db/006_board_management.sql, src/lib/board.ts, src/services/board.ts, src/components/board.tsx, scripts/board-manage.ts: 접수→확인중→해결, 운영자 답변, 복구 가능한 삭제.
- scripts/refresh-data.ts, src/app/api/data-status/route.ts, package.json: 공식 HTTPS 파일 확인/갱신, 기록, 실패 후 재시도 중지. 기존 의존성만 사용.
- scripts/geocode-police.ts: 캐시만 확인하는 옵션 추가. 애매한 위치는 계속 보류하며 추가 좌표를 만들지 않음.
- tests/improvements.test.ts, tests/board.test.ts, tests/administrative.test.ts, scripts/verify-improvements.ts: 검색·묶음·게시판·공식 연락처 및 실제 HTTP 회귀 검증.
- data/official/manifest.json 및 금천·송파 스냅샷: 공식 다운로드 형식 정규화 및 해시 갱신.

## 항목별 결과와 범위
1. 정확성: 폐지 어린이집 5,504건 제외, 현재 검색 대상 3,991건. 데이터 없음과 시설 없음을 구분. 미확인 좌표 건수 표시. 주민센터 지역 확대 및 경찰 미확인 좌표 해소는 미완료이며 수집 범위를 그대로 안내함.
2. 자동 갱신: 경찰 2,047건·소방 242건·금천 10건·송파 27건 공식 다운로드 확인. 매일 한국시간 03:15 이 대화의 Codex 자동 실행 등록(automation-2). 로컬 앱과 DB 실행 필요. 모든 원본의 자동 갱신을 보장하지 않음.
3. 안내: 데이터 범위·현황·지도 표시 설명을 접어 첫 화면 안내량 축소.
4. 지도: 현재 불러온 최대 100개 시설을 가까운 화면 위치별로 묶음. 숫자는 전체 지역 시설 수가 아닌 불러온 시설 수. 확대 시 새 지도 영역을 재조회. 정확히 같은 위치는 확대 후 시설 선택 목록 제공.
5. 연락처: 마포 주민센터 16개 공식 대표전화·운영시간·휴무·홈페이지 신규 보강. 전화 URL 정규화. 미제공 정보는 명확히 안내. 전체 시설 직통번호 보강은 미완료.
6. 게시판: 공개 처리 상태와 답변, 서버 운영자 명령으로 상태 변경·답변·삭제·복구. 웹 운영자 로그인/관리 화면은 없음. 일반 방문자에게 관리 API를 노출하지 않음.
7. 날씨: 눈 예보 시 기존 안내 유지, 일반 날씨에도 지도 지역 제설함 버튼 제공. 시설명/무료/하위유형 필터가 제설함을 숨기지 않게 제거. 현재 지도 영역 기준이며 기기 위치에서 가장 가까운 제설함 계산은 미구현. 강수 확률을 눈 확률로 표시하지 않음.
8. 다국어: 영·중·일 시설 종류 및 서울 구 이름 검색. 공식 고유명칭·주소는 원문 유지. 별칭 기반이며 모든 자유 문장/다른 지역 지명을 번역하는 기능은 아님.

## 실행한 검증 명령
- npm.cmd run db:migrate
- npm.cmd run ingest -- --source mapo-community-center --file data/official/mapo-community-centers.json
- npm.cmd run test
- npm.cmd run build
- npm.cmd run lint
- npm.cmd run typecheck
- npm.cmd audit --omit=dev
- npm.cmd run verify:http
- node_modules/.bin/tsx.cmd scripts/verify-improvements.ts
- npm.cmd run data:refresh
- npm.cmd run board:manage -- --id <게시글 UUID> --status reviewing
- npm.cmd run board:manage -- --id <게시글 UUID> --status resolved --reply-file <UTF-8 답변 파일>
- npm.cmd run board:manage -- --id <게시글 UUID> --delete / --restore
- git diff 및 git diff --check

## 검증 결과
38개 테스트 통과, 건너뜀 0. 빌드·린트·타입 검사 통과. 운영 의존성 취약점 0. HTTP 21개 통과. 영·중·일 검색 각각 마포 16개 반환, 16개 모두 공식 대표전화·운영시간·홈페이지 있음. 폐지 어린이집 결과 0건, 현재 대상 3,991건. 소방·119 현황은 합쳐서 표시. 게시판 답변 및 복구 가능한 삭제 확인. 새 패키지/lockfile 변경/기존 테스트 삭제 없음.

## 실제 화면 확인 결과
- /map?q=Mapo%20community%20center: 검색 16개, 공덕동 tel:0231536500, 09:00-18:00, 공식 홈페이지. 영어·일본어 UI 전환 확인. 원문 이름·주소 유지.
- /map?categories=shade,snow-box&viewport=126.7,37.4,127.3,37.7: 그늘막·제설함 동시 표시, 27개 묶음. 묶음 내부 숫자 버튼 클릭 후 마포 주변으로 확대, 영역 총 15,569→175건 재조회 확인.
- 데이터 확보·갱신 현황 클릭: 원본 총수, 좌표 미확인 수, 자동 갱신 성공/실패/수동 확인 상태 표시.
- 날씨 패널: 19.4°C·오늘 강수 확률 96%·제설함 버튼 표시. 실제 눈 예보가 아니므로 눈 안내는 표시하지 않음.
- /board: 검증용 글 접수, 운영자 명령 확인중→해결, 새로고침 후 답변 표시. 삭제 후 목록 제외, 복구 후 다시 표시. 테스트 글은 마지막에 복구 가능한 삭제 처리했고 실제 사용자 글에는 영향 없음.
- 390×844 화면: 가로 넘침 없음, 전화 링크 제공. 확인 뒤 원래 화면 크기·한국어로 복원.
- 화면 기록: docs/screenshots/board-management.png, mapo-contact-english.png, map-improvements.png.

## 남은 위험 / 실패 기록
- 119와 마포 자동 다운로드는 3회 실행에서 실패해 재시도 중지. 로그: '갱신 실패 · 다운로드 형식/필드/건수 확인 필요 · 기존 시설 삭제 안 함'. 시도: 공식 contentUrl 확인, ZIP 다중 연도 파일 선택, 마포 구청 다운로드 링크 및 CSV 빈 마지막 열 처리. 남은 후보는 압축 해제 경로/파일명 처리와 구청 HTML 링크 추출 형식이며 실패 처리 단계의 상세 진단이 추가로 필요함. 기본 갱신 명령은 failed 원본을 건너뛰고, --retry-failed는 원인 확인 뒤 운영자가 사용할 수 있음.
- 무료시설·박물관 일부 원본, 서울 그늘막·제설함·구청은 현재 자동 다운로드 경로 미확보: 현황에서 수동 확인으로 표시.
- 새 자동 원본에 사라진 시설의 일괄 삭제는 하지 않음. 공식 폐지 상태는 어린이집에 한해 현재 확인된 값으로 제외함.
- 주민센터는 계속 3개 구 53곳이며 경찰 미확인 좌표는 남아 있음. 전 지역 데이터 확보 완료로 표시하지 않음.
- 자동 작업은 로컬 DB가 꺼져 있으면 수행할 수 없음. 게시판 운영자는 서버 터미널 접근이 필요함.

## 추가로 사용자가 확인할 것
- 지도에서 여러 종류 선택, 숫자 묶음 확대, 언어별 검색을 확인할 수 있음.
- 운영자 웹 관리 화면과 전 지역 데이터 확대는 남은 작업. 현재 공개 서비스에서는 명령 기반 운영 관리만 가능함.
- 연락처 출처 예: https://www.mapo.go.kr/site/gongdeok/home , https://www.mapo.go.kr/site/mangwon1/home (확인일 2026-10-05).
