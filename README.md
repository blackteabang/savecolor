# savecolor (다름색)

색각이상 인식 개선과 다름색 설립 지지를 위한 웹사이트입니다.

## 구성 (권장)

- **호스팅**: Cloudflare Pages (정적 + Functions)
- **DB**: Cloudflare D1 (`signatures`, `support_comments`, `faq`)
- **API**: `functions/api/[[path]].js` → `/api/*`

## Cloudflare 배포

### 1) 준비

```bash
npm install
npx wrangler login
```

### 2) D1 생성 · 마이그레이션 · FAQ 시드

```bash
npx wrangler d1 create savecolor
```

출력된 `database_id`를 `wrangler.toml`의 `[[d1_databases]].database_id`에 넣습니다.

```bash
npm run cf:migrate:remote
npm run cf:seed:remote
```

이미 시드된 D1의 FAQ에 출처를 넣고 4번(청황) 답변을 고치려면, 전체를 다시 시드하지 말고 아래만 적용합니다. 질문을 관리자에서 고친 행은 출처를 덮어쓰지 않고, 옛 문장 “후천성인 경우가 대부분”이 남은 답변만 바꿉니다. 서명 데이터는 건드리지 않습니다.

```bash
npx wrangler d1 execute savecolor --remote --file=./migrations/0004_faq_sources.sql
```

홈페이지는 API의 출처가 비어 있거나 4번 답변이 옛 문장이면 `faq.json`으로 보완해 보여 줍니다. 관리자 화면의 FAQ까지 맞추려면 위 SQL이 필요합니다.

### 3) 시크릿 / 환경변수

Pages 프로젝트에 아래를 설정합니다 (대시보드 또는 CLI).

```bash
npx wrangler pages secret put ADMIN_PW --project-name=savecolor
npx wrangler pages secret put ADMIN_TOKEN --project-name=savecolor
```

`ADMIN_ID`, `ADMIN_PW`, `ADMIN_TOKEN`, `BASE_SIGNATURES` 모두 secrets로 등록합니다.  
(`wrangler.toml`의 `[vars]`에 같은 이름을 두면 배포가 "Binding name already in use"로 실패합니다.)

### 4) 배포

GitHub 저장소 `blackteabang/savecolor` 가 Cloudflare Pages에 연결되어 있습니다.  
`main` 에 푸시하면 자동으로 `npm run build:pages` → `public` 배포됩니다.

수동 배포:

```bash
npm run cf:deploy
```

배포 후 `config.js`의 `window.API_BASE`는 빈 문자열(`''`)이라 **같은 도메인**의 `/api`를 사용합니다.

### 5) 커스텀 도메인 (`savecolor.org`)

Pages에 `savecolor.org` / `www.savecolor.org` 를 연결한 뒤, DNS(존 `savecolor.org`)에 proxied CNAME을 둡니다.

| Type | Name | Target | Proxy |
|------|------|--------|-------|
| CNAME | `@` | `savecolor.pages.dev` | Proxied |
| CNAME | `www` | `savecolor.pages.dev` | Proxied |

대시보드: [Pages domains](https://dash.cloudflare.com/7116b107cc1e5d0daaa486106e41bf75/pages/view/savecolor) · [DNS](https://dash.cloudflare.com/7116b107cc1e5d0daaa486106e41bf75/eba910ec1d25fd70bd4a19fdae8ee31b/dns/records)

API 토큰(`Zone:DNS:Edit`)이 있으면:

```bash
export CLOUDFLARE_API_TOKEN=...
node scripts/setup-savecolor-dns.js
```


## 검색 등록 (Google · Naver · Daum)

대표 주소는 `https://savecolor.org` 입니다. 페이지의 canonical 도 이 주소입니다.

`www.savecolor.org` 는 Pages `_redirects` 로 옮길 수 없습니다. 도메인 단위 규칙은 그 파일에서 무시됩니다. 존 `savecolor.org` 에 Redirect Rule 을 둡니다.

1. Cloudflare 대시보드 → 도메인 `savecolor.org` → Rules → Overview → Create rule → Redirect Rule.
2. 이름: `www to apex`.
3. 조건: Hostname equals `www.savecolor.org`.
4. 동작: Dynamic, 식은 `concat("https://savecolor.org", http.request.uri.path)`, 상태 코드 301, Preserve query string 켜기.
5. 배포 후 `curl -sI https://www.savecolor.org/media` 의 `location` 이 `https://savecolor.org/media` 인지 확인합니다.

www 의 DNS 는 지금처럼 Pages 로 프록시된 채 두어도 됩니다. 이 규칙은 오리진보다 앞에서 실행됩니다.

- 메타 태그 소유확인은 `index.html`의 `검색 소유확인` 주석 바로 다음 줄, `<head>` 안에 넣습니다. 배포는 `main` 푸시입니다.
- HTML 파일 소유확인은 저장소 루트에 받은 파일을 두고 `scripts/build-pages.js`의 `files` 배열에 그 파일명을 추가한 뒤 푸시합니다. 확인 주소는 `https://savecolor.org/파일명.html` 입니다.
- Daum 웹마스터도구 인증 코드는 `robots.txt` 맨 아래 한 줄로 붙입니다.
- 사이트맵: `https://savecolor.org/sitemap.xml`

관리자(`/admin`)와 API(`/api`)는 `robots.txt`와 `noindex`로 검색에서 빠져 있습니다. FAQ를 관리자에서 고치면 `faq.json`도 같이 고쳐야 홈의 FAQ 구조화 데이터가 맞습니다. `npm run build:pages`가 `faq.json`으로 그 부분을 다시 채웁니다. 관리자에서 FAQ를 새로 추가하면 출처는 비어 있습니다. 출처는 `faq.json`의 `sources`와 `migrations/0004_faq_sources.sql`에서 맞춥니다.

## 미디어(언론 보도) 추가

**관리자 페이지(`/admin`) → "미디어 관리"** 에서 추가·수정·삭제합니다. (Cloudflare D1 `media` 테이블에 저장)

- 원문 주소를 넣고 "주소로 자동 채우기"를 누르면 제목·매체·발행일·썸네일을 불러옵니다. 요약은 저작권을 고려해 직접 작성합니다.
- "메인 노출"을 켠 항목만 메인 화면 "언론 보도"에 표시됩니다. (0건이면 섹션 자체가 숨겨집니다)
- `/media` ("미디어 모아보기")에는 등록된 전체가 유형별(기사/영상/기타)로 모입니다.
- 배포 전 원격 D1에 `migrations/0003_media.sql` 적용이 필요합니다: `npm run cf:migrate:remote`
- API(`/api/media`) 실패 시에는 `media-data.js` 의 정적 목록이 대체로 표시됩니다. (Express/MySQL 모드에는 미디어 API가 없어 이 목록만 사용)

### 로컬 Pages + D1

```bash
npm run cf:migrate:local
npm run cf:seed:local
npm run cf:dev
```

## 로컬 Express + MySQL (대안)

PC + Cloudflare Tunnel 방식으로 돌릴 때:

```bash
cp .env.example .env
npm install
npm run setup
npm start
```

- 사이트: http://localhost:7749
- 터널: `%USERPROFILE%\.cloudflared\start-savecolor-tunnel.vbs`
- 이 모드에서는 `config.js`에 `window.API_BASE = 'https://savecolor.org'` 를 넣으세요.

## 관리자

- 경로: `/admin`
- 기본 계정: `.env` / Pages secrets의 `ADMIN_ID` / `ADMIN_PW`
