# DB 연결 및 게시판 작성자 기능 검증

## 수정한 파일
- scripts/local-db.ts, scripts/local-db-protocol.ts: 로컬 PGlite 확장 프로토콜 요청을 Sync까지 묶고, 오류 뒤 중복 ReadyForQuery 응답 및 잘못 이어지는 결과를 제거한다. 연결별 transaction 소유권은 기존 큐가 유지한다. node_modules는 변경하지 않았다.
- db/011_board_author.sql: password_hash, updated_at 컬럼 추가. 기존 글 보존.
- src/lib/board.ts: 신규 글 비밀번호 8~128자 필수 검증, 수정/삭제 입력 검증, 공개 응답 타입에서 비밀번호 제외.
- src/services/board-password.ts: 랜덤 salt, 비동기 scrypt 64byte 해시, timingSafeEqual 검증.
- src/services/board.ts: 해시 저장, 공개 목록에 해시 미포함, 비밀번호 검증 후 수정/soft delete, 인증 시도 제한(방문자 분당10/전체100), 변경 시점 조건 재검증.
- src/app/api/board/route.ts: PATCH/DELETE, same-origin 검증 및 요청 크기 제한, no-store 응답.
- src/components/board.tsx: 작성 비밀번호, 수정/삭제 버튼과 인증 폼. 비밀번호 없는 기존 글은 작성자 인증 불가 안내.
- src/lib/i18n.ts: 신규 안내 4개 언어 적용.
- tests/board.test.ts: 기존 동시 등록/제한 테스트 유지, 틀린 비밀번호 차단, 수정/삭제, 해시 저장, 인증 횟수 제한 검증 추가.
- tests/local-db-protocol.test.ts: 여러 연결의 요청이 섞이지 않고 오류 후 완료 응답이 하나인지 회귀 검증.

## 원인 및 재현
기존 두 오류: 게시판 테스트 Connection terminated unexpectedly, PostGIS 테스트 Received unexpected rowDescription message from backend.
설치된 pglite-socket 0.2.11은 Parse/Bind/Describe/Execute/Sync를 각각 큐에 넣어 단일 PGlite 세션에 다른 연결의 요청이 끼어들 수 있다. PostgreSQL의 unnamed statement 상태가 섞이는 문제는 공식 저장소 issue1046에서도 보고되어 있다: https://github.com/electric-sql/pglite/issues/1046 .
첫 보정으로 메시지를 묶자 게시판은 통과했으나 PostGIS의 의도적 SQL 실패/롤백 뒤 다음 조회에서 중복 완료 응답 문제가 남았다. 오류 응답 뒤 정상 결과가 섞이지 않게 응답을 정리하는 두 번째 수정 후 전체 성공했다. 테스트를 직렬화하거나 기존 기대값을 완화하지 않았다.

## 실행한 검증 명령 / 결과
- npm.cmd run db:migrate: 성공. 기존 데이터 보존.
- npm.cmd run test: 최종 47/47 통과, 실패/스킵 0.
- npm.cmd run build: 성공.
- npm.cmd run lint: 성공.
- npm.cmd run typecheck: 성공.
- npm.cmd audit --omit=dev: 취약점 0.
- git diff 및 관련 파일 diff --check 검토: 공백 오류 없음, 기존 테스트 삭제 및 신규 패키지 설치 없음. 현재 저장소는 HEAD 없는 신규 파일 상태여서 Git diff는 파일 전체를 신규로 표시하는 제한이 있다.

## 실제 화면 확인 결과
URL: http://127.0.0.1:3000/board . 업로드 없음.
임시 테스트 글을 브라우저에서 등록 → 수정 버튼 → 틀린 비밀번호로 수정 저장(403, 원문 보존) → 올바른 비밀번호로 수정 저장(200, 제목 변경) → 삭제 버튼 → 틀린 비밀번호로 삭제(403, 글 유지) → 올바른 비밀번호로 삭제(200, 목록에서 제거) 확인. 성공.
시험용 글은 삭제해 공개 목록에 남기지 않았다. 삭제는 deleted_at 기반이므로 기존 관리자 관리 기능으로 복구 가능한 구조다.
4개 언어 선택 시 작성자 비밀번호와 안내가 한국어/영어/중국어/일본어로 표시되는 것을 확인했다.
증거: screenshots/board-author-edited.png (임시 글 수정 성공 후 저장).

## 남은 위험
- 로컬 호환 처리는 pglite-socket 0.2.11 내부 큐 구조를 사용한다. 라이브러리 변경 시 회귀 검증이 필요하며 큐 구조가 없으면 시작을 중단하도록 방어했다. 정식 PostgreSQL 서버 연결에는 이 로컬 호환 처리를 적용하지 않는다.
- 기존 비밀번호 없는 글에는 작성자 권한을 임의로 부여하지 않는다. 잃어버린 비밀번호의 복구 기능은 제공하지 않는다.
- 기존 V1 잔여 작업은 별도 로드맵대로 유지한다. 이 변경을 프로젝트 전체 완료로 간주하지 않는다.

## 추가로 사용자가 확인할 것
별도 설정 없이 새 글 작성 시 비밀번호를 지정하면 된다. 모바일 기기에서 입력/수정/삭제 화면을 추가 확인할 수 있다.
