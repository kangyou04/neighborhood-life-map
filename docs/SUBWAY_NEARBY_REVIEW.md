# 역 카드 및 같은 지도 주변 시설 표시

수정 파일: src/components/facility-actions.tsx, facility-card.tsx, map-explorer.tsx, map-view.tsx, src/lib/i18n.ts, src/app/actions.css.

실시간 도착/열차 위치 상세 링크를 시설 Action에서 제거했다. 지도 팝업의 실시간 위젯은 유지했다. 지도 안에서 역 주변 보기 버튼은 현재 지도 중심과 반경 500m 검색 조건을 바꾸고 같은 지도/목록의 시설을 갱신한다. 기존 역명 검색 및 지하철 카테고리는 해제하여 주변의 다른 시설도 표시한다. URL은 새 페이지 요청 없이 공유/새로고침 가능한 반경 검색으로 교체한다. 범죄 레이어 설정은 유지한다. 지도 밖에서는 같은 탭의 지도 링크를 제공한다. 새로운 의존성이나 테스트 삭제는 없다.

검증 명령: npm.cmd run typecheck, npm.cmd run lint, npm.cmd run build 모두 최종 성공. npm.cmd run test는 46개 중 44개 성공, 로컬 DB 통신 테스트 2개 실패(board: Connection terminated unexpectedly; PostGIS: Received unexpected rowDescription message from backend). 관련 파일 git diff 검토 및 diff --check 공백 오류 없음. 프로젝트는 HEAD 없는 신규 파일 상태여서 diff가 신규 파일 전체로 보이는 제한이 있다.

실제 화면 URL: http://127.0.0.1:3000/map?q=강남&categories=subway (서울 강남역 검색/현재 지도 조건 포함).
클릭: 강남역 카드 역 주변 보기. 업로드: 없음.
기대: 실시간 상세 링크 없음, 새 탭 없이 현재 지도에서 500m 주변 시설 갱신.
실제: 카드의 두 링크 제거, 같은 탭/지도에 57곳과 주변 500m 안내 표시. URL /map?lat=37.49799&lng=127.027912&radius=500. 성공.
화면 증거: screenshots/subway-nearby-inline.png.

남은 위험: 로컬 DB 검증 실패 2건은 미해결이며 전체 테스트 통과로 보고하지 않는다. 사용자 추가 확인: 모바일 실제 기기에서 같은 지도 주변 시설 동작 확인 가능. 이번 기능에는 별도 설정이 필요하지 않다.

2026-10-05 후속 상태: 로컬 DB 프로토콜 혼선/오류 완료 응답 보정 후 전체 47개 테스트 통과. 기존에 기록한 DB 오류는 해결됨. 게시판 비밀번호 기반 작성자 수정·삭제까지 실제 브라우저 검증 완료. DB_BOARD_AUTHOR_REVIEW.md 참조.
