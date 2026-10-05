# GA4 운영 설정

기존 계정 410710080 / 속성 557379291 / Web Stream 우리동네 생활지도 웹을 사용한다. 측정 ID G-FFC119GEYG. 중복 속성·태그를 만들지 않는다.

1. Web Stream의 URL은 운영 origin으로 유지한다.
2. Vercel Production에 NEXT_PUBLIC_GA_MEASUREMENT_ID를 설정하고 재배포한다. 이전 GOOGLE_ANALYTICS_ID는 이전 설정 호환용 fallback만 사용하며 태그를 2개 만들지 않는다.
3. 방문자가 분석을 허용하기 전에는 태그를 로드하지 않는다. 거부·철회·게시판·관리자에서는 분석을 중단한다. 광고/Signals와 선택적 계정 데이터 공유는 꺼둔다.
4. Enhanced Measurement는 꺼둔다. 자동 send_page_view:false + Next pathname 변경의 수동 page_view만 사용한다. 지도 query/viewport 변화는 page_view로 보내지 않는다.
5. Realtime에서 페이지 경로와 핵심 이벤트를 확인한다.
6. localhost 검증에서는 debug_mode를 사용하며 DebugView의 해당 기기를 선택해 홈 → 지도 → 필터 변경 → 출처 순서를 확인한다. 필터/좌표 변경 때 page_view가 추가되지 않아야 한다.
7. DebugView에서 민감한 query/주소/좌표가 page_location·referrer·parameter에 없는지 확인한다.
8. Search Console 연결은 관리자 → 제품 연결 → Search Console에서 현재 인증한 속성을 선택하고 별도 연결 권한을 확인한다. 2026-10-05 사용자 승인 후 운영 Search Console URL-prefix 속성과 웹 스트림 연결 완료를 화면에서 확인했다.
9. 보고서에 필요한 category, subcategory, region_code, language, page_type, source_component를 이벤트 범위 custom dimension으로 등록한다. result_count는 수치 custom metric을 검토한다. 2026-10-05 위 6개 이벤트 범위 측정기준을 실제 GA4에 등록했다. 수치 측정항목은 아직 등록하지 않았다.

## 이벤트
search, zero_result_search, category_click, facility_view, map_marker_click, call_click, directions_click, website_click, reservation_click, exhibition_view, subway_station_view, subway_realtime_open, language_switch, share_click.

사용자에게 존재하는 동작만 기록한다. 없는 전화/예약 버튼은 이벤트도 만들지 않는다. call_click은 통화 성공이 아니고 reservation_click은 예약 완료가 아니다. purchase/generate_lead로 과장하지 않는다.

## 개인정보
공통 typed utility가 허용된 parameter만 보내고 자유 입력은 폐기한다. 검색어 원문, 사용자 좌표/viewport, 주소, 전화번호, 이메일, 게시판 내용, API 키를 전송하지 않는다. page_location은 origin+pathname이고 민감한 query/hash/credential은 제거한다. 공개 지역 목록의 검증된 page/period만 허용하며 지도 query는 전부 제거한다. 본문 자동 수집·광고 목적 분석은 사용하지 않는다.

태그 로딩 실패나 거부로 지도·검색·전화·길찾기·실시간 정보가 막히면 실패다. 개인정보 안내는 /privacy, 연락처는 kangyou04@naver.com. 코드 검증을 법적 준수 완료로 선언하지 않는다.

공식 참고: [GA pageviews](https://developers.google.com/analytics/devguides/collection/ga4/views), [GA SPA](https://developers.google.com/analytics/devguides/collection/ga4/single-page-applications).
