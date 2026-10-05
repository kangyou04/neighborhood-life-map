# 여러 시설·날씨·서울 범죄 통계 적용 기록

2026-10-05 무료시설 후속 수정: 아래 초기 검증의 '서울 무료시설 원본 미확보' 설명은 PUBLIC_FACILITY만 조회하던 필터 때문에 발생한 오판이었다. 서울 무료 문화시설은 이미 수집돼 있었다. src/services/facilities.ts의 무료 필터를 PUBLIC_FACILITY/MUSEUM/ART_MUSEUM/CULTURAL_FACILITY 중 fee_status=FREE인 자료로 확장했다. 단일·다중 필터에 같은 조건을 적용하며 다른 레이어에는 무료 조건을 적용하지 않는다. 유료·부분무료·요금 미확인은 제외한다.

후속 검증: 사용자 viewport=127.06735610961914,37.508227953662114,127.22545623779298,37.626468564368615 에서 수정 전 0건 → 수정 후 무료 마커 63개. 무료+경찰은 73건이며 두 종류 유지. scripts/verify-free-filter.ts로 단일/다중 결과 일치와 유료 배제 확인. npm.cmd run test(27개), build, lint, typecheck 모두 통과. 실제 같은 URL에서 마커 클릭 후 공간유보 팝업의 무료·길찾기·홈페이지·상세정보 확인, 업로드 없음. screenshots/free-filter-fixed.png 저장. 새 의존성/DB 변경 없음. 남은 한계는 원본에 명시된 기본 이용요금 기준이며 특별 프로그램 요금은 별도일 수 있다. 사용자 확인은 기존 화면 새로고침 후 무료시설 선택이다.

2026-10-05 로컬 서비스 검증. 새 패키지 설치와 lockfile 변경 없음.

## 수정 전 문제와 범위

기존 category 하나만 선택 가능했고 소방/119가 나뉘었다. 그늘막은 이름순 최대 100개가 일부 지역에 몰렸다. 경찰 원본 2,047건에는 좌표가 없었다. 지도에 날씨와 범죄 통계가 없었다.

관련 파일은 src/lib/categories.ts, validation.ts, services/facilities.ts, map/leaflet-provider.ts, provider.ts, components/category-chips.tsx, map-explorer.tsx, map-view.tsx, search-form.tsx, nearby-button.tsx, extra-filters.tsx, facility-facts.tsx, app/map/page.tsx, app/page.tsx, app/api/facilities/route.ts, globals.css다. 추가 파일은 lib/weather.ts, lib/crime.ts, components/map-weather.tsx, app/api/weather/route.ts, app/api/crime/route.ts, db/004_crime_statistics.sql, scripts/ingest-crime.ts, scripts/geocode-police.ts, scripts/verify-map-features.ts, tests/map-filters.test.ts, tests/weather.test.ts, tests/crime.test.ts다.

성공 기준: 2개 이상 시설을 독립 선택/해제, 소방·119 버튼 1개, 해당 필터에서 두 시설 종류 반환, 서울 전체 그늘막 표본에 20개 이상 구, 경찰 실제 마커 1개 이상, 범죄 통계 25개 구와 상세 표, 실제 날씨 응답 표시. 실패 기준: 필터가 다른 선택을 지움, 한 시설 종류가 다른 종류를 가림, 비 확률만으로 눈 안내, 결측값을 0으로 표시, 범죄 통계를 사건 위치로 오인하게 표시.

## 결과와 자료 범위

- 시설 선택은 categories 쉼표 목록으로 유지한다. 기존 category=119 링크도 지도에서는 통합 소방·119 필터로 연결한다. 시설 API의 기존 단일 119 조회는 호환성을 유지한다.
- 지도 영역을 8×8 칸으로 나누고 시설 종류별로 번갈아 선택한다. 최대 표시 100개는 유지하며 확대 시 다시 조회한다. 필터 변경 전후 viewport 값이 같음을 실제 브라우저에서 확인했다.
- 서울 전체 범위 126.75,37.4,127.2,37.75에서 그늘막 5,183건 중 100개 표본에 25개 자치구가 포함된다. 전국 자료가 확보된 것은 아니다. 제설함도 현재 서울 자료다.
- 경찰은 도로명·건물번호·시군구가 정확히 일치하는 건물 수준 결과만 좌표로 채운다. 일반 도로/지역 중심점과 애매한 결과는 거부한다. 원본 시설 자료와 좌표 출처를 따로 기록한다. 조회 캐시는 data/official/police-geocoding.jsonl이고 Nominatim은 1.1초 이상 간격의 단일 프로세스로 사용한다. 전체 주소 처리 작업은 별도로 계속 실행 중이다. 아직 전국 경찰 좌표를 모두 확보한 상태는 아니다. 원본은 지구대·파출소 자료이므로 경찰서 전체 목록이라고 설명하지 않는다.
- Open-Meteo 현재 모델 날씨와 오늘 강수 확률·예상 적설량을 서버에서 조회하고 15분마다 갱신한다. 지도 중심을 0.1도 단위로 반올림해 외부에 전달한다. 기상청 관측 실시간 자료라고 표시하지 않는다. KMA 모델 지정 응답에 값이 없어 사용하지 않았으며 기본 모델 응답을 사용한다. 실제 확인값은 18.2°C, 강수 확률 96%, 적설 0cm였다. 강수 확률은 눈 확률이 아니다. 눈 코드/양의 적설량이면 제설함 추가 버튼을 표시하며 해당 판단 분기는 단위 테스트로 검증했다. 당일 실제 눈 예보가 없어 눈 안내 화면은 실예보로 확인하지 못했다.
- 서울특별시경찰청의 서울 열린데이터광장 5대 범죄 발생현황, 원본 표의 2025년 25개 자치구를 별도 crime_statistics 테이블에 저장했다. 원본 행과 공공누리 제1유형 출처를 보존한다. 25개 구 발생 합계는 원본 총계 75,878건과 일치해야 수집한다. 중복 수집은 year,district 키로 갱신하며 트랜잭션으로 처리한다.
- 범죄 지도 라벨 위치는 각 구의 유효한 그늘막 좌표 평균으로 배치한 표시용 위치다. 공식 구 중심/경계/개별 사건 좌표가 아니다. 구별 경찰관서 주소지 기준 연간 집계이며 검거는 다른 기간 사건을 포함할 수 있다. 결측값 '-'는 미제공으로 표시한다. 실시간 위험도나 치안 등급을 계산하지 않는다.

## 검증 명령과 화면

`npm.cmd run test` — 27개 통과. `npm.cmd run build`, `npm.cmd run lint`, `npm.cmd run typecheck` 통과. `npm.cmd audit --omit=dev` — 취약점 0개. `npm.cmd run verify:http` — 21개 통과. `node --import tsx scripts/verify-map-features.ts` 통과. `node --import tsx scripts/ingest-crime.ts` 재실행 시 25개 유지. `git diff --check` 통과. Git에 기존 HEAD 기준이 없어 전체 diff는 신규 파일로 나타나며, 이번 수정 전 work 복사본과도 비교했다.

접속: http://127.0.0.1:3000/map?categories=shade,police,fire,snow-box&crime=1

클릭: 경찰 선택 해제 후 재선택, 종로구 범죄 라벨, 각 시설 필터. 파일 업로드 없음. 기대: 선택된 시설과 구 통계 함께 표시, 종로구 6행 발생·검거 표. 실제: 시설 100개, 통계 라벨 25개, 종로구 합계 발생 2,695/검거 3,189. 네 시설 선택 유지와 날씨 배너 확인, 성공. 화면은 screenshots/multi-weather-crime.png에 저장했다.

경찰 단독 화면: 기본 서울 지도 영역 마커 29개, 망원 상세 주소·좌표 출처·길찾기·상세정보 확인. 다른 기본 서울 화면: 소방·119 100, 그늘막 100, 제설함 100, 어린이집 100, 박물관 100, 미술관 100, 문화 100 마커. 무료시설은 서울 원본 미확보로 서울 0건이며 전국 viewport=124,33,132,39.5에서 178건 중 100개 마커 확인. 이 한계는 표시 오류와 구분한다. 서울 전체 API 범위의 경찰 좌표 확인 건수는 39개였다(주소 처리 진행에 따라 증가 가능).

추가 확인: 장치 위치 허용/거부 자체는 기존 위치 단위 테스트로 검증했고 이번 실제 브라우저는 위치 확인 불가 안내를 표시했다. 실제 장치 위치로 이동하는 사용자 환경 확인은 필요하다. 공개 상용 운영 전 Open-Meteo 서비스 이용 플랜을 확인해야 한다. 무료 공개 API는 비상업 사용 조건이다. 별도의 기상청 키는 설정하지 않았다.

## 원본·이용조건

- 범죄: https://data.seoul.go.kr/dataList/DT201004L030001/S/2/datasetView.do
- 날씨 문서: https://open-meteo.com/en/docs
- 날씨 이용조건: https://open-meteo.com/en/terms
- 주소 조회 정책: https://operations.osmfoundation.org/policies/nominatim/
- 좌표 기여자·라이선스: https://www.openstreetmap.org/copyright

API 키/보안 토큰은 출력하거나 문서에 기록하지 않았다. 기존 데이터 구조와 시설 Action은 유지했다.
