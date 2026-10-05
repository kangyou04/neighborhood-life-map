# 서울 데이터 수집·연결 결과 (2026-10-05)

서울 열린데이터광장 로그인 세션에서 공식 내려받기 버튼으로 원본을 수집했다. 원본 파일의 SHA-256과 처리 상태는 `data/official/seoul-manifest.json`에 기록했다. API 인증키는 서버의 Git 제외 `.env.local`에만 보관하며 보고서와 브라우저 클라이언트에 노출하지 않는다.

| 자료 | 원본 건수 | 처리 |
|---|---:|---|
| 어린이집 OA-20300 | 9,495 | 내부 로컬 미리보기에 수집. 정상·휴지·폐지 상태 그대로 표시 |
| 문화공간 OA-15487 | 1,090 | 박물관/기념관 171, 미술관/갤러리 265, 기타 문화시설 654 |
| 문화행사 OA-15486 | 19,574 | 전시/미술 3,298건을 events에 수집. 다른 행사 원본은 보관 |
| 공공예약 종합 OA-20497 | 2,671 | 전체 원본 보관. 시설명 정확 일치·근접 좌표·현재 접수 중·단일 예약인 13개 시설 연결 |
| 119센터 OA-22887 | 119 | 2022-11-30 원본 보관. 기존 소방청 2026-07-01 자료 1,147건보다 오래돼 중복 추가하지 않음 |
| 소방서·센터·구조대 위치 OA-21072 | 180 | 공식 ITRF2000_MTM 설명 확인 후 EPSG:5186 변환. 기존 서울 소방서 25곳·119센터 118곳에 좌표 연결 |

기존 경찰 2,047, 소방서 242, 119센터 1,147, 그늘막 5,207, 제설함 10,385, 공공시설 498, 박물관 원본 493개 레코드는 유지한다. 시설 총 30,604개 레코드이며 전국·서울 출처 간 동일 시설이 일부 겹칠 수 있으므로 전국 고유 시설 수로 해석하지 않는다.

## API 상태

공식 문서에서 서비스명 `ChildCareInfo`, `culturalSpaceInfo`, `culturalEventInfo`, `tvYeyakCOllect`, `TbGiWardP`, `tbFirestationLoc`, `viAdvBase`를 확인했다. 어린이집·문화시설·전시·제설함은 파일과 API 수집 경로를 갖췄다. 공식 페이지의 API 주소는 HTTP 8088이며 HTTPS 8088은 TLS 오류, HTTPS 기본 포트는 연결 시간 초과가 발생했다. 따라서 `SEOUL_API_BASE_URL`은 비워 두고 HTTPS로 내려받은 공식 원본을 사용한다. **실시간 API 및 자동 갱신이 연결 완료된 상태는 아니다.** 인증키를 HTTP로 전송하거나 TLS 검증을 끄지 않았다.

`culturalSpaceInfo`의 X_COORD는 위도, Y_COORD는 경도다. 다른 자료의 X/Y와 혼용하지 않는다. 어린이집 CSV는 일부 문자 디코딩이 엄격 검증에서 실패해 손실 없는 공식 JSON 내보내기를 사용했다. DESCRIPTION/DATA 구조와 원본 레코드를 유지한다.

## 재수집 명령

```powershell
npm.cmd run ingest -- --source seoul-childcare --file data/official/seoul-childcare.json --reference-date 2026-10-05
npm.cmd run ingest -- --source seoul-culture --file data/official/seoul-culture-spaces.json --reference-date 2026-10-05
npm.cmd run ingest:events -- --source seoul-exhibition --file data/official/seoul-culture-events.json --reference-date 2026-10-05
node --import tsx scripts/link-seoul-reservations.ts --file data/official/seoul-reservations.json
```

예약 URL은 실제 공식 SVCURL만 사용한다. 25개 시설은 여러 예약이 있어 단일 버튼에 연결하지 않는다. 재실행 시 이 연결기가 만든 기존 URL만 재검토한다. 홈페이지와 예약 URL을 동일시하지 않으며, 외부 예약 제출은 수행하지 않는다.

## 이용조건 및 데이터 한계

어린이집은 공공누리4유형(출처표시·상업적 이용금지·변경금지), 서울 119 파일은 2유형(출처표시·상업적 이용금지)이다. 상업적 서비스 공개 전 해당 원본의 허용 범위를 제공기관에 확인하거나 별도 허용 데이터로 교체해야 한다. 어린이집 원본을 수정하지 않고 별도의 내부 검색 레코드로 보관했으며 상업적으로 공개 배포하지 않았다. 나머지 수집 자료는 1유형 출처표시다.

어린이집 일부 좌표는 기본값 또는 오래된 값일 수 있다. 운영상태·기준일을 함께 확인해야 한다. 서울 문화포털의 박물관/기념관·미술관/갤러리 분류를 사용하며 법적 등록 박물관 여부를 추가 추론하지 않는다. 그늘막 미확인 좌표는 검색 목록에서 확인한다. 제설함 10,385곳 좌표는 원본 /1000 및 EPSG:5186 변환으로 보완했으며, 좌표계는 주소 교차 검증에 따른 추정이다. 자세한 근거와 한계는 SNOW_SETUP.md를 참고한다.

## 실제 화면 검증

- `/map?category=childcare`: 9,495건 표시, 정상/폐지 상태 구분. 천사어린이집 상세정보 클릭 후 전화 `tel:024091406`, 길찾기, 홈페이지, 정원·현원·기준일·이용조건 확인. 전화 앱을 실행하거나 실제 통화하지 않음.
- `/place/place-museum-0810f752-391b-5112-ac06-31e7b2af1c2f`: 공평도시유적전시관 홈페이지와 별도 서울 공공예약 URL 표시 확인.
- `/search?category=exhibition&period=current`: 현재 진행 중인 전시 78건 표시, 기간·유무료·공식정보·길찾기 확인.
- 원본 수집: 어린이집 9,495/9,495, 문화시설 1,090/1,090, 전시 3,298/3,298 처리 성공, 실패 0건.
- `npm.cmd run test` 22/22, `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build` 통과. 새 의존성 및 기존 테스트 삭제 없음.

화면 증거: `docs/screenshots/seoul-childcare.png`, `seoul-reservation.png`, `seoul-exhibitions.png`.
