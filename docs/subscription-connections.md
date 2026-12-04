# 내 에이전트로 캔버스 편집하기

## Codex 앱에서 열려 있는 캔버스 수정

1. ChatGPT 데스크톱 앱에서 Codex 브라우저로 BOTTOPIA에 로그인한다.
2. 창작도구 → 캔버스 → 에이전트 → 내 에이전트에서 `사이트 도구 켜기`를 선택한다.
3. Codex에 열려 있는 캔버스를 읽고 노드를 편집해 달라고 요청한다. 편집은 캔버스에 바로 보이고 실행 취소할 수 있다.
4. `사이트 도구 끄기`를 누르거나 다른 작업으로 이동하면 해당 탭에서 권한이 종료된다.

Codex 브라우저에 사이트 도구 권한이 있어야 한다. 사용 중인 Codex 계정의 기능과 한도가 적용된다. [OpenAI 사이트 도구](https://learn.chatgpt.com/docs/webmcp)

## Claude Code·Codex의 Boto Studio MCP

`내 에이전트 → Boto Studio MCP`에서 현재 캔버스를 공유하고, 앱에 붙일 연결을 발급한다. 이 연결의 쓰기 권한은 공유를 허용한 캔버스 하나에만 적용된다. 서버가 바뀐 내용을 읽어 현재 기기의 캔버스에 동기화한다. 동시에 같은 작업이 변경되면 사이트에서 어느 쪽을 적용할지 선택한다. 원본 미디어나 생성 결과는 기기에 보관한다. 연결은 사이트에서 해제할 수 있다. [앱 설정](MCP.md)

두 경로의 노드 편집은 유료 이미지·영상 생성을 시작하지 않는다. 실제 생성은 캔버스에서 사용자가 비용과 입력을 검토한 뒤 실행한다.

## 내 Mac의 공식 계정 연결

개인 개발 환경에서는 [Mac 연결 도구](../desktop/canvas-companion/)를 실행하고 로컬 BOTTOPIA를 연다. `내 에이전트`에서 연결을 시작한 뒤 Mac 승인 화면의 코드를 확인한다. Claude Code는 사용자가 Anthropic 공식 CLI에서 직접 로그인하고, 웹 패널에서 받은 계획을 적용한다. 이 도구는 루프백에서만 받으며 사이트 서버에 구독 토큰을 보내지 않는다. Codex의 내장 도구 격리가 확인되기 전까지 Mac 연결에서는 인증 상태만 확인할 수 있다. Codex로 편집하려면 위의 사이트 도구 또는 Boto Studio MCP를 사용한다.

## 공개 웹사이트의 구독 로그인

- OpenAI는 유료·원격 호스팅 앱의 ChatGPT 플랜 사용을 별도 신청 대상으로 정한다. 공식 앱 서버로 대화를 제어하는 기능과 상용 웹사이트가 플랜 사용 권한을 받는 기능은 별개다. [OpenAI 플랜 사용 범위](https://developers.openai.com/siwc/token-sharing-open-source), [Codex 앱 서버 인증](https://learn.chatgpt.com/docs/app-server#auth-endpoints)
- Anthropic은 상용 제품에서 수정하지 않은 공식 Claude Code 바이너리를 사용자별로 운영하고, 사용자가 Anthropic 인증 흐름으로 직접 로그인하는 조건을 공개한다. BOTTOPIA가 회원의 Claude 로그인 토큰을 받아 대신 호출하는 방식은 제공하지 않는다. [Anthropic 인증·호스팅 조건](https://code.claude.com/docs/en/legal-and-compliance#can-customers-offer-claude-code-in-their-products)

`Claude API`는 Console Developer API 키를 이용하는 별도 탭이다. `파일로 작업`에서는 기존처럼 요청을 내보내고 계획 파일을 가져올 수 있다.
