# Third-party notices

## 조사한 저장소

2026-10-05 실제 GitHub metadata/tree/README/관련 파일을 확인했습니다. 아래 저장소의 코드는 복사하거나 프로젝트의 기반 코드로 사용하지 않았습니다.

| 저장소 | 확인한 라이선스 | 사용 방식 |
|---|---|---|
| https://github.com/wellywahyudi/nextjs-leaflet-starter | tree에 LICENSE 없음; API license=null; README의 MIT 언급만 존재 | vanilla Leaflet/provider·선택 패널·viewport 설계 아이디어 참고, 직접 구현 |
| https://github.com/farukkamcici/citistanbul | LICENSE 없음; API license=null | source→정규화→PostGIS→API 흐름 참고, 직접 구현 |
| https://github.com/youjin8812-hub/seoul-opendata-mcp | LICENSE 없음; API license=null; README MIT 언급 | 서울 원본 발견/서비스명 조사 참고, runtime dependency로 사용하지 않음 |
| https://github.com/JedBeom/schools-to-119centers | LICENSE 없음; API license=null | 서버 지오코딩 작업 큐 개념 참고, 직접 구현 |

README의 라이선스 언급을 코드 재사용 허가로 확대 해석하지 않았습니다. 외부 저장소의 파일·스타일·로컬 POI 데이터는 이 프로젝트에 포함하지 않았습니다. MCP의 실시간 조회는 SSR/production data source로 사용하지 않습니다. Elasticsearch/DuckDB/Python backend도 추가하지 않았습니다.

## 직접 의존성

Next.js, React, React DOM, pg, drizzle-orm, zod, ExcelJS, fast-xml-parser, server-only: MIT. Leaflet: BSD-2-Clause. TypeScript: Apache-2.0. Tailwind CSS·ESLint·tsx·타입 정의 패키지: 각 설치 package.json의 MIT 표시를 확인했습니다. 개발용 PGlite, pglite-socket, pglite-postgis wrapper는 Apache-2.0입니다. 그 안의 PostgreSQL/PostGIS 등 DB 구성 요소의 별도 라이선스는 해당 upstream에 따릅니다. 운영 환경에서 사용하는 PostGIS는 GPL-2.0-or-later, PostgreSQL은 PostgreSQL License입니다.

모든 production package/version/license 목록은 `docs/production-dependency-licenses.json`, 설치된 의존성의 LICENSE/NOTICE 본문 모음은 `docs/licenses/production-notices.txt`에 있습니다. 잠금 파일에 포함됐지만 현재 플랫폼에 설치되지 않은 optional binary package는 inventory에만 기록될 수 있습니다. 배포하는 플랫폼의 binary package license도 함께 유지하세요.

## 지도 및 공공데이터

지도 배경은 © OpenStreetMap contributors이며 화면에 https://www.openstreetmap.org/copyright attribution을 표시합니다. 실제 공개 운영에서는 OSM tile 사용 정책(https://operations.osmfoundation.org/policies/tiles/)과 트래픽에 맞는 tile 공급자를 적용해야 합니다. 지도 URL은 provider에 분리되어 있습니다.

공공데이터의 공식 URL·제공기관·확인된 이용조건은 각 source와 상세 화면에 있습니다. 서울 데이터·어린이집은 공공누리 제1유형 출처표시를 기록했습니다. 공공시설·박물관 표준·문화 API에서 별도 허락 조건을 확정하지 못한 값은 null로 유지하고 임의 라이선스를 생성하지 않았습니다. 공개 배포 범위의 추가 조건 확인 항목은 구현 보고서에 남겼습니다.

## Leaflet license

추가 데이터: Open-Meteo 날씨 모델 예보는 CC BY 4.0 출처를 날씨 배너에 표시한다. 공개 무료 API는 비상업 이용 조건이므로 상용 운영 시 https://open-meteo.com/en/terms 의 서비스 플랜을 확인한다. 경찰 주소 좌표 대조는 OpenStreetMap contributors (ODbL), https://www.openstreetmap.org/copyright 에 따른 출처와 원본 URL을 시설에 기록한다. Nominatim 공개 서비스의 단일 프로세스·초당 최대 1회·응답 캐시 정책을 적용한다. 서울 구별 5대 범죄 통계는 서울특별시경찰청/서울 열린데이터광장 공공누리 제1유형이며 지도 상세에 출처를 표시한다.

BSD 2-Clause License

Copyright (c) 2010-2023, Volodymyr Agafonkin
Copyright (c) 2010-2011, CloudMade
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.


## 지역안전지수 범죄 등급
행정안전부 2025년 지역안전지수(2024년 통계 기반)의 서울 자치구 범죄 분야 공표 등급을 사용합니다. 원본 자료 및 기준: https://www.ndmi.go.kr/home/sub.do?menukey=6011&mode=view&no=2239255 . 범죄 발생 건수와 산출 기준연도가 다릅니다.
