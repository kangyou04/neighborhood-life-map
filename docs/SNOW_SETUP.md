# 제설함 설정 결과

서울시 일반 인증키를 서버 전용 .env.local에 저장했습니다. 키는 Git과 문서에 포함하지 않습니다.

HTTPS 8088은 ERR_SSL_PACKET_LENGTH_TOO_LONG, HTTPS 443은 10초 timeout으로 실패했습니다. SEOUL_API_BASE_URL은 검증되지 않아 설정하지 않았습니다. HTTP로 키를 전송하지 않았습니다.

공식 Sheet의 전체 CSV 10,435행을 내려받아 2026-10-04 기준으로 적재했습니다. 10,385개 시설, 중복 관리기관/번호 50행은 upsert되었습니다. 원본은 data/official/snow.csv, SHA256은 manifest.json에 보존합니다.

CSV 관리기관명도 API MGC_NM과 동일한 시설 식별자에 사용하도록 adapters.ts 한 줄을 수정했습니다. 새 패키지 없음.

2026-10-05 공식 JSON 원본을 추가 수집하고 제설함 10,385곳에 좌표를 보완했습니다. 원본 좌표 /1000 및 EPSG:5186 변환은 주소 교차 검증으로 추정했습니다(40개 대조 중 39개가 500m 이내, 1개 약940m). 제공기관이 현재 데이터의 좌표계·배율을 명시한 상태는 아니므로 정확도 한계가 있습니다. 실제 API 자동 동기화는 아직 미연결입니다.

좌표 보완 재실행: node --import tsx scripts/restore-map-coordinates.ts. 원본 재적재 후에도 필요하면 재실행합니다.

재적재: npm.cmd run ingest -- --source snow --file data/official/snow.csv --reference-date 2026-10-04

검증: npm.cmd run test 19개 통과; npm.cmd run lint, typecheck, build 통과. git diff --check 통과. .env.local은 Git ignore 확인. 브라우저 http://127.0.0.1:3000/search?category=snow-box 에서 시설 10,385곳, 실제 위치상세 및 기준일 표시 확인. screenshot: docs/screenshots/snow-search.png. 남은 작업은 HTTPS 자동수집과 제공기관의 좌표 변환 기준 확인이며 사용자가 지금 추가 입력할 것은 없습니다.
