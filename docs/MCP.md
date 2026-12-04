# Boto Studio MCP

**회원 Canvas 연결**은 본 사이트의 `/api/mcp`를 사용한다. 로그인한 회원이 특정 프로젝트에 발급한 토큰으로 해당 그래프를 읽고 기존 노드를 직접 수정한다. 별도 `mcp-lemon-three.vercel.app` 소유자 전용 읽기 연결과 로컬 stdio MCP는 아래의 독립된 기존 방식이다.

## 회원 Canvas 직접 편집

서버 배포에는 `20261204023623_member_canvas_mcp.sql` 마이그레이션이 필요하다. 마이그레이션과 서버 DB 보호 기능을 사용할 수 있어야 연결과 저장을 진행할 수 있다.

1. BOTTOPIA 웹사이트에 **자기 회원 계정으로 로그인**한다. 창작도구 → 캔버스 → 에이전트 → 내 에이전트 → Boto Studio MCP에서 `현재 캔버스 공유`를 선택한다.
2. 같은 화면에서 `MCP 연결 만들기`를 누른다. 연결 키는 **발급한 화면에서 한 번 표시**되고 30일 동안 유효하다. 프로젝트당 활성 연결은 최대 10개다.
3. Claude 웹·데스크톱은 개인 맞춤 커넥터에 연결 키를 등록한다. Codex 또는 Claude Code는 안전한 환경변수 `BOTTOPIA_CANVAS_TOKEN`을 사용한다. 토큰을 채팅, 저장소, 공유 프로젝트 파일에 붙여 넣지 않는다.
4. `boto_canvas_read`로 서버의 최신 그래프와 `revision`을 읽고, 그 버전을 `boto_canvas_node_patch`에 전달한다. 수정 결과는 서버에 영구 저장된다. 브라우저는 회원 동기화로 반영하며, 동시에 수정한 경우 충돌을 해결해야 한다.

엔드포인트는 `https://bottopia.studio/api/mcp`, 방식은 Streamable HTTP, 인증은 `Authorization: Bearer <프로젝트 토큰>`이다. 토큰은 로그인 세션에서만 발급하며 DB에는 SHA-256 해시만 저장한다. 다른 회원이나 다른 프로젝트의 데이터를 조회하는 권한은 없다. 토큰 폐기, 프로젝트 연결 해제, 삭제 후 명시적 복원 시 이전 토큰은 사용할 수 없다. 서버 CAS 단계에서도 현재 토큰과 프로젝트의 연결 세대를 확인하므로 이미 진행 중인 이전 요청도 복원된 그래프를 덮어쓸 수 없다.

### Codex

프로세스 환경변수에 토큰이 준비된 상태에서 등록한다. 아래 명령은 변수 이름만 저장한다. GUI를 Dock에서 실행했다면 터미널의 환경변수가 자동으로 전달된다고 가정하지 말고 해당 클라이언트의 안전한 실행 환경을 설정한다.

```sh
codex mcp add boto-canvas \
  --url https://bottopia.studio/api/mcp \
  --bearer-token-env-var BOTTOPIA_CANVAS_TOKEN
```

기존 설정에 직접 병합할 경우:

```toml
[mcp_servers.boto-canvas]
url = "https://bottopia.studio/api/mcp"
bearer_token_env_var = "BOTTOPIA_CANVAS_TOKEN"
```

이 인수는 2026-12-04 설치된 `codex mcp add --help`에서 확인했다. 기존 MCP 항목을 보존하고, 회원 연결 이름은 기존 로컬 `boto-studio`와 구분한다.

### Claude 웹·데스크톱

1. Claude의 **맞춤 설정 → 커넥터 → 맞춤 커넥터 추가**를 연다.
2. 이름에 **Boto Studio**, 서버 URL에 `https://bottopia.studio/api/mcp`를 입력한다.
3. 화면에 표시되는 방식에 맞춰 연결 키를 입력한다.
   - **API key → Send as → Authorization: Bearer**를 선택하면 접두어가 자동으로 붙는다. 캔버스의 **연결 키 복사** 버튼으로 복사한 키를 넣는다.
   - **Request headers**를 사용하면 OAuth를 끄고 `Authorization`을 선택한다. 캔버스의 **Claude 연결 값 복사** 버튼으로 복사한 `Bearer …` 전체를 넣는다.
4. 개인 커넥터를 저장한 뒤 대화에서 켠다. “Boto Studio에서 현재 캔버스의 영상 노드를 찾아 프롬프트를 바꿔줘”처럼 요청할 수 있다.

이 값은 개인 캔버스 한 개에 연결된다. 조직 전체에 공유되는 커넥터에는 개인 프로젝트 키를 등록하지 않는다. [Claude 공식 요청 헤더 안내](https://claude.com/docs/connectors/custom/add-unlisted#authenticate-with-request-headers)

### Claude Code

[공식 MCP 문서의 환경변수 확장](https://code.claude.com/docs/en/mcp#environment-variable-expansion-in-mcp-json)은 HTTP URL과 `headers`의 `${VAR}` 참조를 지원한다. **작은따옴표를 유지**해 등록 시 셸이 실제 토큰으로 치환하지 않게 한다. `local`은 현재 프로젝트의 개인 설정이며, 여러 프로젝트에서 쓸 때는 `user` 범위를 선택할 수 있다. 프로젝트 공유 설정을 자동으로 바꾸지 않는다.

```sh
claude mcp add --transport http --scope local boto-canvas \
  https://bottopia.studio/api/mcp \
  --header 'Authorization: Bearer ${BOTTOPIA_CANVAS_TOKEN}'
```

이 회원 연결은 Bearer 요청 헤더로 인증한다. Claude Desktop에서 별도 로컬 stdio 서버가 필요한 경우 아래 기존 로컬 설정을 참고한다.

Claude Code와 Codex의 대화·모델 사용료는 각 클라이언트의 기존 계정 계약을 따른다. BOTTOPIA는 Claude/Codex의 계정 비밀번호, 구독 토큰이나 제공자 API 키를 받거나 재사용하지 않는다. 이 MCP 연결은 노드 편집 전용이며 유료 이미지·영상 생성 도구를 제공하지 않는다.

### 회원 도구와 저장 범위

|도구|입력과 동작|
|---|---|
|`boto_canvas_read`|선택적 `projectId`(생략 시 토큰의 프로젝트). 노드·텍스트·설정·그룹·연결과 `revision`을 읽는다. 전체 그래프는 `structuredContent.project`에 한 번만 반환한다.|
|`boto_canvas_node_patch`|`nodeId`, `expectedRevision`, `patch`, 선택적 `projectId`. 기존 노드의 `title`, `text`, `x`, `y`, `modelId`, `aspectRatio`, `resolution`, `durationSeconds`, `generateAudio`, `count`만 수정한다.|

노드 ID/종류, 자산 ID, 미디어 URL, 생성 영수증/작업, 클립보드, 브라우저의 로컬 파일은 수정하거나 업로드하지 않는다. 그래프는 기존 캔버스 검증기를 거쳐 순환·중복 연결, 잘못된 종류·범위·모델 설정을 차단한다. 서버 revision은 로컬 IndexedDB 저장 버전과 별개다. 브라우저 뷰포트와 로컬 자산/작업 상태는 동기화 대상에서 제외한다.

`version_conflict`는 최신 그래프를 다시 읽고 변경 의도를 대조한 뒤 처리한다. 이전 요청을 자동 재시도하지 않는다. 삭제·연결 해제는 서버에 tombstone을 남기며 일반 저장으로 복원할 수 없다. 다시 켤 때는 회원 쿠키 인증으로 정확한 tombstone revision과 `restore:true`를 명시해야 한다. 복원은 이전 토큰을 재활성화하지 않는다.

### 회원 REST 계약과 운영 검증

- `GET /api/canvas/projects`: 활성 프로젝트의 `id`, `title`, `revision`, `updatedAt`. 자동 생성·복원 없음.
- `GET /api/canvas/projects/:id`: `{project,revision,updatedAt}`. 삭제된 프로젝트는 410과 tombstone revision.
- `PUT /api/canvas/projects/:id`: `{project,expectedRevision:null|UUID,restore?:true}`. null은 최초 연결에만 사용한다. 버전 충돌은 409.
- `DELETE /api/canvas/projects/:id`: `{expectedRevision:UUID}`. 그래프 본문 삭제 + tombstone + 기존 토큰 폐기.
- `POST /api/canvas/mcp-connections`: `{projectId,label}` → 201 `{connection,token,endpoint}`. token은 한 번만 반환.
- `GET /api/canvas/mcp-connections?projectId=<UUID>`: 활성·유효 연결의 메타데이터만 최신순 최대 200개. 선택적 프로젝트 필터는 본인 소유 범위에서 적용한다. 해시/토큰은 반환하지 않는다.
- `DELETE /api/canvas/mcp-connections/:id`: 본인 연결 폐기.

회원 REST는 검증된 로그인 쿠키를 사용하고, 변경 요청은 동일 출처와 지속형 속도 제한을 확인한다. MCP는 요청마다 프로젝트 토큰을 확인한다. DB 테이블/RPC는 RLS와 명시적 service-role 권한을 사용하며 일반 `anon`/`authenticated`의 직접 접근은 허용하지 않는다. 서버에서만 검증된 회원 ID를 전달한다. RPC는 `SECURITY INVOKER`이고 버전·토큰 발급/폐기·연결 세대 변경은 같은 프로젝트 잠금 아래 처리한다.

`npm test`에는 실제 외부 API 호출 없는 SDK HTTP 통합 테스트와 임시 PGlite PostgreSQL에서 마이그레이션 DDL·권한·CAS·tombstone·토큰 만료/폐기/복원 검증이 포함된다. 개발용 exact 의존성 PGlite는 이 반복 가능한 SQL 보안 회귀 테스트에서만 사용한다. 실제 운영 Supabase 적용·회원 로그인·클라이언트 연결 점검은 별도다.

## 기존 로컬 / 소유자 연결

표시 이름은 **Boto Studio**, 기존 MCP 설정 ID는 `boto-studio`다. 로컬 stdio 연결은 기존 10개 도구를 제공한다. 별도 Vercel Node 배포는 소유자 Bearer 인증을 요구하는 **읽기 전용 Streamable HTTP 3개 도구**를 제공한다. 이 두 기존 방식은 웹사이트 계정이나 브라우저 Canvas의 IndexedDB에 직접 접속하지 않는다.

## 설치와 실행

Node **22.13 이상**이 필요하다. 공유 Canvas TypeScript 모듈을 `--experimental-strip-types`로 직접 읽으며 별도 Next 서버나 TypeScript 빌드가 필요 없다. `mcp/package.json`과 lock은 앱 패키지에서 격리돼 있다.

```sh
npm ci --prefix /ABSOLUTE/PATH/TO/bottopia/mcp --ignore-scripts
npm start --prefix /ABSOLUTE/PATH/TO/bottopia/mcp
```

터미널에서 시작하면 MCP 입력을 기다린다. stdout은 JSON-RPC 전용이며 일반 로그를 쓰지 않는다. 실제 사용은 아래 클라이언트가 프로세스를 시작하도록 구성한다. 앱의 package.json/lock이나 기존 클라이언트 설정을 이 패키지가 수정하지 않는다.

2026-11-30 공식 npm `latest`를 확인하여 **`@modelcontextprotocol/sdk` 1.32.2**, **Zod 4.6.7**을 exact pin했다. SDK 기본 브랜치 문서가 별도 v2 패키지를 설명할 수 있으므로 이 패키지의 v1 경로(`@modelcontextprotocol/sdk/server/mcp.js`, `/server/stdio.js`)를 유지한다.

## Claude Desktop / Codex 등록 예시

실제 설치 병합·백업은 관리자가 수행한다. 경로 placeholder를 저장소의 실제 절대 경로로 바꾼다. `/opt/homebrew/bin/node`도 해당 컴퓨터의 Node22+ 절대 경로로 맞춘다. API키를 설정 JSON/TOML에 복사하지 않는다.

- Claude Desktop: [예시](../mcp/examples/claude-desktop.json)를 `~/Library/Application Support/Claude/claude_desktop_config.json`의 `mcpServers`에 **기존 항목을 보존하여 병합**하고 앱을 완전히 재시작한다.
- Codex: [예시](../mcp/examples/codex.toml)를 `~/.codex/config.toml`의 별도 `mcp_servers.boto-studio` 항목으로 병합한다. 기존 서버 설정을 덮어쓰지 않는다.

공통 실행 명령은 `node --experimental-strip-types /ABSOLUTE/PATH/TO/bottopia/mcp/src/server.mjs`다. cwd에 의존하지 않는다. 두 예시는 `BOTTOPIA_MCP_ALLOW_GENERATION=false`를 명시한다.

## 자격 증명과 기본 차단

키는 **실행 중 필요한 도구를 호출할 때만** 다음 순서로 읽는다.

1. 서버 프로세스의 `SUME_API_KEY` 환경변수.
2. `~/.config/bottopia/sume-key.json`의 정확한 `SUME_API_KEY` 필드. 이 로컬 파일은 Unix에서0600이어야 하며 symlink는 거부한다.

키값·`.env.local`·클립보드·계정의 키 화면을 테스트에서 읽지 않는다. `.env.local` 자동 로더도 없다. 공개 도구 인수로 키를 받지 않는다. 원문 제공자 오류, 계정ID, API키는 도구 결과/로그에 내보내지 않는다.

`BOTTOPIA_MCP_ALLOW_GENERATION`이 정확히 문자열 `true`인 경우에만 유료 제출을 허용한다. 기본은 **OFF**다. 연결된 키, 잔액, 도구의 존재는 생성 승인과 다르다. `bottopia_generate`에는 별도로 `confirm:true`가 필요하다. 금액은 공유 Sume 카탈로그의 잠정 견적이며 실제 청구 상한이 아니다. 5.5 이미지 참조·입력 영상처럼 현재 가산액 미확정으로 견적이 `null`이면 유료 제출은 계속 차단한다.

## 로컬 stdio 제공 도구 10개

|도구|동작과 외부 호출|
|---|---|
|`bottopia_models`|Sume의 정확한4개 모델 ID·해상도·참조 제한·가격 근거. 키 읽기/네트워크 없음.|
|`bottopia_estimate`|1출력 오프라인 견적·파라미터 검증. 키 읽기/네트워크 없음.|
|`bottopia_connection_status`|기본은 로컬 생성 허용 플래그만 확인. `checkRemote:true`를 명시하면 인증된 무료 GET `/v1/open/balance`, `/v1/open/concurrency` 두 개로 숫자 잔액·월사용량·자동충전 유무·동시성만 반환.|
|`bottopia_prepare_generation`|입력/견적을 확인해 현재 키 소유자에 바인딩한 로컬 준비 기록 작성. Sume 호출 없음.|
|`bottopia_generate`|준비 ID를 한 번만 유료 제출. OFF/미확인견적/확인 누락이면 차단. 같은 준비 ID를 재호출하면 기존 영수증을 반환하며 POST하지 않음.|
|`bottopia_job_status`|로컬 opaque 영수증으로 기존 작업 GET 상태/결과 조회. 새 생성 없음. 완료된 작업도 다시 GET하여 만료되는 결과URL을 갱신한다. 현재 설정 키의 소유자 fingerprint가 달라지면 거부.|
|`bottopia_project_create`|텍스트·스크립트·미디어 노드와 연결로 로컬 portable 그래프 파일 생성. 미디어 생성 없음.|
|`bottopia_project_list`|이 MCP 저장소의 프로젝트 파일 목록. 브라우저 IndexedDB 조회 없음.|
|`bottopia_project_read`|프로젝트 UUID로 portable 그래프 읽기. 임의 경로 읽기 없음.|
|`bottopia_project_export`|로컬 파일 경로와 정규화된 JSON·브라우저 가져오기 안내 반환.|

모델 ID는 `seedream-5-pro`, `seedream-5-5`, `nano-banana-2-1`, `seedance-2-5`다. 기본 Seedream 이미지2K, 영상720p/5초다. Nano4K는 `resolution:"4K"`로 명시한다. 영상은4–30초 정수, 영상/음성 참조는 각 파일2–30초·각 종류 합계30초다. 음성 참조는 MP3/WAV MIME과 이미지 또는 영상 참조가 함께 필요하다. 더 정확한 모델별 지원값은 `bottopia_models` 결과를 따른다.

참조는 접근 가능한 공개 HTTPS URL이어야 한다. 로컬 파일 경로·비공개 IP·localhost는 업스트림 참조로 보내지 않는다. 현재 MCP는 로컬 파일을 Sume/웹스토리지에 업로드하는 도구가 없다.

## 사용 순서

1. `bottopia_models` → `bottopia_estimate`로 모델/비용을 확인한다.
2. 관리자가 허용한 경우에만 `bottopia_connection_status {"checkRemote":true}`로 무료 인증 상태를 확인한다. 이 작업은 생성 플래그를 바꾸지 않는다.
3. 실제 생성이 승인된 경우 입력을 `bottopia_prepare_generation`으로 준비한다. 반환된 `operationId`를 같은 의도에 재사용한다. 준비는24시간 유효하다.
4. 운영자가 생성 플래그를 명시적으로 켠 경우에만 `bottopia_generate {"preparationId":"prep_…","confirm":true}`를 호출한다. 반환된 `job_…`는 Sume 원본 task ID가 아닌 로컬 영수증이다.
5. `bottopia_job_status`로 결과 URL을 확인한다. 접수 결과가 불명확하면 **자동 POST 재시도나 새 작업 ID 대체를 하지 않는다**. Sume 작업 내역을 확인한다.

작업 기록은 기본 `~/.local/share/bottopia-mcp/operations/`, 프로젝트는 `/projects/`에 저장한다. `BOTTOPIA_MCP_DATA_DIR`로 별도 **개인 전용** 디렉터리를 지정할 수 있다. 디렉터리는0700, 기록은0600이다. API키값은 저장하지 않는다. 새 POST 전에 제출 의도를 디스크에 기록하고 작업별 배타 파일 lock으로 두 프로세스의 중복 제출을 막는다. 접수 타임아웃·오류·프로세스 중단 뒤에는 같은 작업을 새로 보내지 않는다. 중단된 lock은 자동으로 풀지 않으며 확인 후 수동 복구가 필요하다. 키를 교체하면 이전 키 fingerprint에 바인딩된 영수증은 새 키로 조회되지 않는다.

## Canvas 프로젝트 파일 작업 흐름

예: 텍스트→이미지 그래프를 만들려면 `bottopia_project_create`에 아래와 같이 요청한다.

```json
{
  "title": "제품 소개 초안",
  "nodes": [
    {"kind":"text","title":"장면","text":"밝은 작업실에서 제품을 보여주는 장면"},
    {"kind":"image","title":"이미지","modelId":"seedream-5-5","resolution":"2K"}
  ],
  "connections": [{"source":0,"target":1}]
}
```

`projectId`를 `bottopia_project_export`에 전달한 뒤 반환된 `.bottopia.json`을 웹 Canvas의 **작업 메뉴 → 작업 파일 가져오기**에서 선택한다. 기존 `bottopia-canvas-v1` parser/graph 검증을 재사용하며 가져오면 브라우저에 **별도 새 프로젝트**가 생긴다. 이 파일은 그래프 전용이다. 미디어 bytes·브라우저 작업 영수증·브라우저 IndexedDB와의 실시간 동기화는 포함하지 않는다. 이 로컬 파일 작업을 원격 웹커넥터나 실시간 공유 Canvas라고 부르지 않는다.

## Vercel 원격 HTTP 연결

Vercel Node 프로젝트의 Root Directory는 `mcp`이며 **Include files outside the root directory**가 켜져 있어야 공유 `lib/canvas` 모듈을 포함한다. `src/server.mjs`는 Vercel이 가져올 때 Node HTTP 기본 함수를 내보내며, 일반 CLI로 실행할 때는 기존 stdio를 시작한다. `VERCEL=1`에서는 stdio 자동 시작을 막는다. 별도 Next.js 라우트나 웹사이트 배포 설정은 바꾸지 않는다.

|서버 환경변수|설정|
|---|---|
|`BOTTOPIA_MCP_HTTP_TOKEN`|필수 Secret. 독립된 256비트 랜덤 hex/base64url 토큰, 32–256자. Sume 키와 구분한다.|
|`SUME_API_KEY`|Secret. 명시적인 무료 연결 확인에만 사용한다. 원격 서버는 로컬 키 파일을 읽지 않는다.|
|`BOTTOPIA_MCP_ALLOW_GENERATION`|`false`를 명시한다. 원격 HTTP는 이 값이 실수로 `true`여도 강제로 OFF이며 유료 도구를 등록하지 않는다.|
|`BOTTOPIA_MCP_HTTP_ALLOWED_ORIGINS`|선택 Config. 필요한 정확한 HTTPS Origin만 쉼표로 나열한다. 기본은 Origin 헤더가 있는 요청을 모두 거부한다. 네이티브 MCP 클라이언트의 Origin 없는 요청은 허용한다.|

- `GET /`는 계정·키·도구 결과가 없는 공개 상태 안내다. HTTP 200은 실제 MCP 연결 성공을 의미하지 않는다.
- 실제 MCP URL은 **`https://<배포 도메인>/mcp`**다. 클라이언트가 `Authorization: Bearer <별도 소유자 토큰>` 헤더를 서버로 보내야 한다. URL query에 토큰을 넣지 않는다. 토큰 미설정/잘못된 설정은503, 인증 누락·불일치는401, 허용하지 않은 Origin은403이다.
- 인증 뒤에도 `bottopia_models`, `bottopia_estimate`, `bottopia_connection_status`만 노출된다. `checkRemote:true`만 Sume 무료 GET 두 개를 실행한다. 생성·준비·프로젝트·영수증 도구는 원격에 등록하지 않는다.
- 요청마다 새 SDK stateless transport를 사용한다. JSON 응답을 반환하며 SSE GET·세션 삭제는405다. 요청 본문은 Vercel이 파싱했더라도1MiB로 제한한다. 에러에 키·헤더·업스트림 원문을 포함하지 않는다.

이 연결은 Bearer 헤더를 지원하는 MCP 클라이언트용이다. OAuth를 요구하는 Claude 웹/모바일의 커넥터 추가 화면에 URL만 입력해 연결할 수 있다고 안내하지 않는다. 기존 Mac의 `boto-studio` stdio 설정은 그대로 사용한다.

Vercel 임시 파일 시스템에 로컬 준비/제출 기록을 저장하면 재시작·서버 분산 시 제출 중복 방지와 프로젝트 보존을 보장할 수 없다. 원격 유료 생성과 프로젝트 저장을 추가하려면 영구 저장소, 소유자 격리, 원자적인 제출 기록/잠금이 먼저 필요하다.

## 검증

```sh
npm test --prefix /ABSOLUTE/PATH/TO/bottopia/mcp
```

테스트는 가짜 키·임시 디렉터리·주입한 가짜 fetch만 쓴다. 실제 stdio client로 initialize → tools/list → models/estimate/project call 및 기본 유료 차단까지 확인한다. 실제 HTTP SDK client로 초기화·3개 도구·동시 읽기 호출·유료/파일 도구 미노출을 확인하고, 인증·Origin·본문 크기·기본 함수 실행도 검증한다. 실제 Sume 인증·생성·결제 호출은 테스트에 없다. 기존 앱 테스트/빌드는 이 격리 패키지 검증과 별개다.

## 공식 근거 (2026-11-30 확인)

- [SDK exact package latest/Node engines](https://registry.npmjs.org/@modelcontextprotocol/sdk/latest)
- [버전에 맞는 SDK stdio 문서](https://github.com/modelcontextprotocol/typescript-sdk/blob/3b73021a0a2272c0c04c3917bcdb03398b3ec63f/docs/server.md#stdio)
- [MCP 로컬 서버 연결](https://modelcontextprotocol.io/docs/develop/connect-local-servers)
- [Claude Desktop와 웹 커넥터의 차이](https://support.claude.com/en/articles/11725091-when-to-use-desktop-and-web-connectors)
- [Codex STDIO MCP 설정](https://developers.openai.com/codex/mcp#stdio-servers)
- [Sume 공개 카탈로그](https://api.sume.com/v1/open/catalog) · [Sume API 문서](https://www.sume.com/docs/reference)
- [MCP Streamable HTTP·Origin 검증](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)
- [Vercel Node.js 함수와 기본 함수 export](https://vercel.com/docs/functions/runtimes/node-js/advanced-node-configuration)
