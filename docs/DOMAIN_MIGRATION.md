# 향후 자체 도메인 이전

현재 canonical origin은 `SITE_URL=https://neighborhood-life-map.vercel.app`이다. 사용자가 도메인을 결정하기 전에는 변경하지 않는다.

1. 결정한 도메인을 Vercel에 연결하고 DNS·HTTPS 인증서를 검증한다.
2. Production SITE_URL을 새 HTTPS origin으로 변경한다. verification·GA4의 기존 값을 임의 변경하지 않는다.
3. 기존 vercel.app URL에서 새 도메인의 동일 경로로 301 redirect를 설정한다. query/경로를 유지하고 redirect loop를 검사한다.
4. canonical, hreflang, 구조화 데이터와 sitemap이 새 도메인만 사용하는지 `verify:seo`로 검사한다.
5. Google Search Console에 새 Domain/URL-prefix 속성을 인증하고 이전 도메인 속성도 유지한다. 해당되는 경우 주소 변경 도구를 사용한다.
6. Naver에 새 도메인을 등록·인증하고 새 sitemap과 대표 URL을 제출한다.
7. 이전 상세 URL의 redirect, 새 URL의 200·self canonical·색인 허용을 표본 검증한다.
8. 검색엔진의 재수집과 색인 이전을 관찰한다. 기존 URL redirect를 성급하게 제거하지 않는다.

고유 브랜드 도메인을 사용할 수 있지만 이번 작업에서는 도메인 구매나 임의 변경을 수행하지 않는다.
