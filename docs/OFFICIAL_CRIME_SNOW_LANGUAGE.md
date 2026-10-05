# 공식 범죄 등급·제설함 연락처·언어 설정 적용 기록

## 수정한 파일
- 언어: src/lib/i18n.ts, src/components/language.tsx, src/app/layout.tsx, src/app/globals.css 및 지도·시설·검색·전시·지역·출처 화면의 안내 문구. tests/i18n.test.ts.
- 범죄: src/app/api/crime/route.ts, src/lib/crime.ts, src/components/crime-legend.tsx, src/components/map-view.tsx, src/map/provider.ts, src/map/leaflet-provider.ts, tests/crime.test.ts, data/official/seoul-crime-safety-grades.json 및 원본 PDF.
- 제설함: src/lib/snow-contact.ts, src/components/snow-contact.tsx, src/components/facility-actions.tsx, tests/snow-contact.test.ts.
- 기존 의존성 사용. 이번 작업에서 package.json/package-lock.json 변경 또는 패키지 설치 없음. 기존 테스트 삭제 없음.

## 성공·실패 기준
- 한국어/영어/중국어 간체/일본어 4개 선택. 선택 직후 공통 메뉴, 검색·필터, 시설 Action, 날씨와 범죄 안내가 변경되고 새로고침과 상세페이지 이동 후 유지되어야 성공.
- 언어 전환으로 URL의 시설 종류 또는 지도 범위가 초기화되거나 공식 명칭·주소가 자동 변형되면 실패.
- 공식 등급 25개 구 표시, 1~5 숫자와 색상을 함께 제공. 자료가 없을 때 임의 등급을 만들면 실패.
- 제설함 관리기관 원문 및 연락처 출처 제공. 직통번호 미확인 시 도시 안내번호임을 명시. 전화 링크는 tel: 숫자로 정규화. 긴급전화 112/119를 일반 시설 연락처로 사용하면 실패.

## 범죄 기준·출처
행정안전부 2025년 지역안전지수 범죄 분야 공표 등급을 그대로 사용했다. 2026-01-12 발표, 2024년 통계 기반. 전국 자치구 비교의 공식 등급이며 서울 25개 구의 자체 순위나 범죄 건수 구간으로 재계산하지 않았다. 1등급에 가까울수록 상대적 안전 수준이 높다. 색상은 서비스의 표시용 팔레트이며 공식 색상 기준이라고 주장하지 않는다.
원본: https://www.ndmi.go.kr/home/sub.do?menukey=6011&mode=view&no=2239255
원본 PDF 6페이지의 서울 자치구 범죄 열을 추출하고 렌더링 화면과 25개 값을 대조했다. 원본은 data/official/safety-grades-2025.pdf에 보관했다.
지도에 표시하는 2025년 5대 범죄 건수와 등급 산출 기준연도 2024년은 다르므로 범례와 팝업에 구분했다. 경찰관서 주소지 기준 집계이며 사건 발생 지점/실시간 위험도라고 표시하지 않는다.
브라우저에 이전 API 결과가 남아 등급이 누락되는 현상을 실제 재현했고 no-cache 요청으로 최신 응답을 재확인하도록 수정했다.

## 제설함 연락처
서울시 원본에는 관리기관이 있지만 전화번호 필드가 없다. 관리기관이 정확히 일치하고 공식 출처가 확보된 경우만 별도 연락처를 연결했다.
- 강동구 17개 동 주민센터 및 도로과 공식 조직도: https://www.gangdong.go.kr/web/newportal/contents/gdp_004_001_001_001
- 강남구 도로관리과 도로관리팀: https://www.law.go.kr/LSW/ordinInfoP.do?ordinSeq=1542865
- 기타 서울 제설함은 원본 관리기관을 유지하고 서울시 120 다산콜센터의 공식 전체번호 02-731-2120 안내를 별도로 제공: https://www.seoul.go.kr/seoul/seoul.do
‘도로과’ 같은 모호한 명칭만으로 특정 구의 담당부서를 추정하지 않는다. 담당부서 직통번호가 없는 경우 명확한 안내 문구로 fallback을 구분한다. 연락처 버튼은 실제 신고/통화를 자동으로 실행하지 않는다.

## 실행한 검증 명령·결과
- npm.cmd run test: 31개 통과, 실패 0.
- npm.cmd run build: 성공.
- npm.cmd run lint: 성공.
- npm.cmd run typecheck: 성공.
- npm.cmd audit --omit=dev: 취약점 0.
- npm.cmd run verify:http: 21개 통과.
- npx.cmd tsx scripts/verify-free-filter.ts: 무료시설 63곳, 무료시설+경찰 74곳 확인.
- npx.cmd tsx scripts/verify-map-features.ts: 9개 시설 종류 모두 0건 초과, 25개 구 범죄·날씨·다중 종류 확인.
- git diff 및 git diff --check: 관련 변경 검토. 초기 프로젝트가 아직 최초 커밋 전이라 diff에는 기존 파일도 신규 파일로 표시된다.

## 실제 화면 확인
접속: http://127.0.0.1:3000/map?crime=1&categories=snow-box&viewport=126.9738006591797%2C37.41407304054799%2C127.29000091552736%2C37.65066499381818
- 상단 Language 메뉴에서 English, 简体中文, 日本語, 한국어 각각 선택: 메뉴·시설 종류·검색·날씨·등급 범례 실제 변경, 성공.
- English 선택 후 새로고침: hydration 완료 후 html lang=en, select=en 유지, 성공. 상세페이지 이동 후에도 영어 유지.
- 강남구 범죄 마커 클릭: Grade 4, 2025 release/2024 statistics, 5대 범죄 발생·검거 6개 행 확인, 성공.
- 제설함 대치2-029 마커 및 상세정보 클릭: 관리기관 강남구, 도로관리과 도로관리팀, 전화 02-3423-6562와 tel:0234236562, 공식 출처, 길찾기·상세정보 확인, 성공.
- 직통번호 없는 중랑구 시설 카드에서 서울시 안내 전화와 직통번호 미확인 안내 확인, 성공.
- 모바일 390×844: 언어 메뉴 우측 배치, 가로 넘침 없음(문서 폭 375, viewport 390). 임시 viewport는 검증 후 해제.
- 언어 전환은 지도 인스턴스를 재생성하지 않아 기존 지도 위치·시설 선택 조건 유지. 창 크기 변경 시 범위 변경은 지도 크기 변화에 따른 정상 동작.
- 증거 화면: docs/screenshots/language-en-snow-crime.png.

## 남은 위험
- 공식 시설명·주소·기관명·원본 운영/요금 설명은 오역 방지를 위해 한국어 원문을 유지한다. UI 번역은 직접 작성한 사전이며 번역 API를 호출하지 않는다. 원어민 감수 완료라고 주장하지 않는다.
- 최초 HTML은 한국어이며 저장된 언어는 클라이언트 hydration 후 적용된다.
- 모바일 전화 앱/키패드 열림은 단말기의 tel 처리에 따른다. PC 브라우저에서는 정규화된 href와 표시번호를 확인했으며 실제 기관에 전화하지 않았다.
- 연락처 직통번호를 확보하지 못한 관리기관은 서울시 안내번호로 연결한다. 연락처 변경에 대한 후속 갱신이 필요하다.
- 시설 원본의 지역별 수집 범위와 위치 확인 여부에 따라 표시 가능한 시설 수가 달라진다. 전국 시설 전체 수집 완료를 주장하지 않는다.

## 사용자가 확인할 것
상단 언어 메뉴에서 원하는 언어를 선택하면 된다. 실제 휴대전화에서 제설함 연락처를 눌러 전화 앱에 번호가 전달되는지 확인할 수 있다.
