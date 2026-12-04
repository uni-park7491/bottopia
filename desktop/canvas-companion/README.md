# BOTTOPIA 개인 Mac 캔버스 연결기

자기 Mac에서 로그인한 공식 Claude Code를 개인 개발용 캔버스에 연결해 노드 계획을 받습니다. 웹사이트가 구독 로그인 토큰을 가져오거나 계정을 공유하는 방식이 아닙니다. 이 소스에는 Claude Code·Codex 바이너리, 모델, 계정 인증 정보가 포함되어 있지 않습니다.

현재 지원 범위는 **본인 Mac + 본인의 localhost 개발 사이트**입니다. `https://bottopia.studio`를 포함한 공개·상용 사이트, LAN, 모바일 원격 연결은 이 프로그램에 연결할 수 없습니다. 임의 URL을 허용하는 옵션도 없습니다. 일반 SaaS용 구독 인증은 공급자별 별도 조건을 확인하고 설계해야 합니다.

## 준비와 시작

1. [공식 Node.js](https://nodejs.org/) 24 이상을 설치합니다.
2. [공식 Claude Code](https://code.claude.com/docs/en/setup)를 직접 설치하고 터미널에서 `claude`를 실행해 **본인의 Claude 구독**에 로그인합니다. 홈페이지나 연결기에 비밀번호·API 키·OAuth 토큰을 입력하지 마세요. Console/API 로그인은 이 개인 구독 연결기의 계획 실행 대상이 아닙니다.
3. BOTTOPIA 개발 사이트를 `http://localhost:3000`에서 실행합니다.
4. 이 폴더의 `Start-Mac.command`를 실행하거나, 터미널에서 이 폴더로 이동한 후 `node server.mjs`를 실행합니다. 패키지 설치나 `npm install`은 필요 없습니다.
5. 터미널에 표시되는 **Mac 승인 화면** 주소를 이 Mac 브라우저에서 엽니다. 주소의 `#` 뒤 값은 이 실행의 로컬 승인 비밀값입니다. 공유하거나 프로젝트·메모에 저장하지 마세요.
6. 개발 캔버스의 개인 연결에서 도구를 선택하고 연결을 요청합니다. 사이트와 Mac 승인 화면의 **6자리 코드·사이트 주소·도구 이름**이 같은지 확인해 승인합니다. 대기 요청은 2분 뒤 만료되고, 승인 연결은 30분 뒤 만료됩니다.
7. 캔버스에서 요청을 보냅니다. Claude Code는 빈 임시 작업 폴더에서 도구 없이 JSON 계획만 작성합니다. 전달한 현재 캔버스 자료와 최근 대화만 문맥으로 사용합니다. 결과는 캔버스에서 검토하고 적용합니다. 이미지·영상 생성은 기존의 별도 생성 승인과 크레딧 절차를 거칩니다.

다른 로컬 개발 포트는 시작할 때 정확히 지정합니다.

```sh
node server.mjs --site-origin http://localhost:3026
```

허용값은 경로·쿼리·인증 정보가 없는 `http://localhost:<포트>` 또는 `http://127.0.0.1:<포트>` 한 개입니다. 둘은 다른 Origin입니다. 방화벽 해제·공유기 포트 개방·외부 터널은 필요하지 않습니다. 브라우저에서 로컬 네트워크 접근을 묻는 경우 본인이 시작한 개발 사이트와 이 연결인지 확인하세요. 브라우저별 실제 권한 동작은 별도 확인이 필요합니다.

## 작동 상태와 제한

- **Claude Code:** `claude auth status --json`의 로그인 여부와 인증 방식만 내부 확인합니다. 구독 로그인(`claude.ai`)과 필요한 공식 CLI 실행 옵션이 확인될 때만 준비 상태가 됩니다. 최신 CLI의 `--tools ''`, `--strict-mcp-config`, 빈 MCP 설정, `--safe-mode`, `--restricted`, `disableAllHooks`, `--no-session-persistence`를 함께 사용합니다. `--bare`는 구독 OAuth를 읽지 않으므로 사용하지 않습니다. 회사 관리 정책은 공식 CLI가 적용하는 정책을 따르며 이를 우회하지 않습니다.
- **Codex:** `codex login status`의 성공 여부만 확인합니다. 현재 `codex exec`의 모든 도구·관리 설정 격리를 확증하지 못해 **자동 계획 실행은 비활성**입니다. 로그인 표시만으로 실행 가능하다고 표시하지 않습니다. 공식 CLI/앱을 직접 사용하는 경로는 유지합니다.
- 연결기는 설치·업데이트·로그인·로그아웃을 웹 요청으로 수행하지 않습니다. 사용자가 공식 도구에서 직접 처리합니다. 기존 계정/설정/인증 파일을 읽어 복사하거나 변경하지 않습니다.
- 한 번에 계획 1개, 요청 4,000자, 현재 노드 최대16개, 최근 대화 최대8개(각4,000자), 요청128KB, 출력1MB, 작업120초입니다. 새 노드8개·수정8개·연결16개·생성 준비4개까지 반환할 수 있습니다.
- 프로세스 실행은 **추론 모델이 사용되는 작업**입니다. 구독 사용 한도에서 차감될 수 있습니다. 로컬 승인 자체가 무제한 무료 사용을 뜻하지 않습니다. 이 버전은 사용량·잔여량을 조회하지 않습니다.
- 도구·키·계정 자동 전환, 실패 요청 자동 재실행, CLI 대화 `resume`, 파일·URL·이미지 원본 전송, 미디어 생성은 하지 않습니다. 동일 작업 UUID의 재요청은 거부합니다. 실패했어도 공급자 한도가 일부 사용됐을 수 있으므로 결과를 확인한 뒤 새 작업을 직접 요청하세요.
- 연결·대화·승인 비밀값은 메모리에만 둡니다. 실행을 종료하면 폐기됩니다. 공식 CLI가 관리하는 인증 저장은 그대로 유지됩니다. 캔버스의 브라우저 연결 상태도 영구 저장하지 않습니다.
- 두 구독을 동시에 선택하는 계정 관리 기능은 없습니다. 현재 공식 CLI에서 로그인한 본인 계정을 사용합니다. 계정을 바꾸려면 공식 도구에서 직접 변경한 뒤 연결을 해제하고 다시 승인하세요.

## 연결 종료

사이트의 연결 해제, Mac 승인 화면의 **연결 해제 · 작업 중단**, 또는 터미널의 `Ctrl+C`로 종료합니다. 진행 중인 자식 프로세스에도 중단을 전달합니다. 승인 화면의 비밀값과 사이트의 연결 토큰은 서로 다릅니다. 사이트는 Mac 승인 비밀값을 받지 않습니다.

## 브라우저 연동 계약

모든 요청 대상은 `http://127.0.0.1:47841`입니다. `credentials: 'omit'`을 사용합니다. 서버는 Host와 Origin을 정확히 검사합니다. 승인에 필요한 secret을 쿼리나 URL에 넣지 마세요.

| 경로 | 요청 | 응답 |
| --- | --- | --- |
| POST `/v1/pairing` | JSON `{provider:'claude-code'\|'codex',clientNonce}` | 201 `{requestId,code,expiresAt}` |
| POST `/v1/pairing/status` | JSON `{requestId,clientNonce}` | 200 `{phase,expiresAt}`. 승인 시에만 `sessionToken` 추가 |
| GET `/v1/status` | `Authorization: Bearer <sessionToken>` | `{protocol,provider,installed,authenticated,ready,reason?,message?,expiresAt}` |
| POST `/v1/plan` | Bearer + JSON `{requestId,request,context,messages?}` | `{provider,message,plan}` |
| POST `/v1/disconnect` | Bearer + JSON `{}` | `{ok:true}` |

`clientNonce`는 클라이언트가 `crypto.getRandomValues`로 만든 32바이트 base64url(43자)입니다. 요청 `requestId`는 `crypto.randomUUID()`로 만든 새 UUID v4입니다. `phase`는 `pending`, `approved`, `denied`, `expired`이며 모든 `expiresAt`은 ISO8601 UTC 문자열입니다. 승인 전에는 요청 만료 시각, 승인 후에는 연결 만료 시각입니다. 승인된 pairing은 최초 요청의 2분 만료 전까지만 같은 nonce로 토큰을 다시 받을 수 있습니다.

`context`는 사이트 `buildCanvasAgentContext()`의 형식입니다. `messages`는 `{role:'user'|'assistant',text:string}` 배열입니다. 매 요청은 새 CLI 실행이며 UI가 보낸 최대8개 대화만 포함합니다. `plan`은 기존 `CanvasAgentPlan`으로 `projectId`, `updatedAt`, `summary`, `nodes`, `updates`, `edges`, `generate`를 포함합니다. **UI는 현재 프로젝트에 대해 기존 `parseCanvasAgentPlan`·`applyCanvasAgentPlan`으로 다시 검증해야 합니다.** 캔버스가 바뀌었으면 계획을 적용하지 마세요. 적용과 유료 생성 승인 흐름을 생략하면 안 됩니다.

오류는 HTTP4xx/5xx + `{error:{code,message}}`입니다. 내부 CLI 원문·stderr·계정 이메일·토큰·개인 경로는 반환하지 않습니다. `busy`/`duplicate`/`cancelled`는409, `rate-limit`은429, `codex-tools-not-isolated`/CLI 준비 실패는503입니다. 주기적 `/v1/status` 조회는 분당12회 이하로 하세요. pairing 조회는 2~3초 간격이면 충분합니다.

## 검증 범위

```sh
node --test tests/*.test.mjs
```

테스트는 가짜 공급자와 합성 Node 자식 프로세스만 사용합니다. 실제 인증·모델 요청·유료 생성은 테스트에 포함하지 않습니다. 저장소 안에서 실행할 때 사이트의 계획 스키마와 동일한지도 검사합니다. 이 구현의 승인·보안·오류 계약 통과와 실제 공급자의 추론 완료는 별개의 검증입니다. 현재 실제 유료 계획 요청은 수행하지 않았습니다.

공식 인증·정책 근거와 재배포 범위는 [SOURCES.md](SOURCES.md)를 확인하세요.
