# 공식 근거 · 확인일 2026-12-04

이 연결기는 자기 Mac의 개인 개발용 localhost 워크플로입니다. 공급자 구독을 SaaS의 모델 API로 재판매·공유하거나 구독 OAuth 토큰을 추출·복사하는 구현이 아닙니다. 도구는 공식 배포본을 사용자가 직접 설치·인증합니다. Claude Code·Codex 바이너리는 이 폴더에 재배포하지 않습니다.

## Claude

- [Claude Code 인증](https://code.claude.com/docs/en/authentication): 본인의 Claude 구독으로 공식 CLI에 직접 로그인할 수 있습니다. API 키가 있으면 인증 경로가 달라질 수 있어 연결기는 자식 환경에 API 키·OAuth 토큰 변수를 전달하지 않고 구독 인증 방식을 확인합니다.
- [Agent SDK와 Claude 구독](https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-claude-plan): 본인 구독으로 로그인한 SDK와 `claude -p`는 구독 사용 한도에서 차감합니다. 본인의 Console 조직 API 키로 실행하는 API 크레딧 경로는 별도입니다.
- [Claude Code 실행 옵션](https://code.claude.com/docs/en/cli-reference): `--tools ''`, JSON 출력·스키마, strict MCP 설정, no-session-persistence 등. 설치된 CLI의 실제 `--help`에서도 옵션을 확인합니다.
- [CLI 실행 옵션](https://code.claude.com/docs/en/cli-reference)과 [설정](https://code.claude.com/docs/en/settings): safe/restricted 실행은 사용자 커스터마이징을 줄입니다. 관리 정책을 우회하거나 회사 관리 환경의 모든 훅이 사라진다고 보장하지 않습니다.
- [인증 정보 사용·호스팅 조건](https://code.claude.com/docs/en/legal-and-compliance): SaaS 자체 로그인에 소비자 구독 토큰을 수집·중계하는 방식과, 수정하지 않은 공식 Code 바이너리에서 사용자가 직접 인증하는 조건부 호스팅은 다릅니다. 상업 배포는 별도 검토 대상이며 이 개인 로컬 프로토타입이 일반 상용 연결의 허가를 뜻하지 않습니다.

## Codex

- [Codex 인증](https://developers.openai.com/codex/auth/): 공식 클라이언트의 ChatGPT 로그인과 API 키 인증을 구분합니다.
- [Non-interactive mode](https://developers.openai.com/codex/noninteractive/): `codex exec`, stdin, 구조화 결과, ephemeral, ignore-user-config와 ignore-rules를 설명합니다. Read-only sandbox가 모든 도구 호출이나 개인 파일 읽기를 금지하는 것은 아닙니다.
- [설정 참조](https://developers.openai.com/codex/config-file/config-reference/)와 [Sandbox·승인](https://developers.openai.com/codex/agent-approvals-security): `shell_tool`, hooks, apps 등 개별 설정을 끄더라도 관리 설정과 모든 도구를 제거한다는 보장은 별도입니다. 따라서 이 버전의 Codex 자동 계획 실행은 꺼져 있습니다.
- [App Server](https://developers.openai.com/codex/app-server/)와 [다른 앱에서의 플랜 사용](https://help.openai.com/en/articles/20001542): 개인 로컬 클라이언트와 공개·상업 서비스의 구독 연결은 구분해야 합니다. 승인된 외부 앱 경로가 있다고 해서 임의 SaaS 토큰 프록시가 허용되는 것은 아닙니다.
- [공식 Codex 소스 라이선스](https://github.com/openai/codex/blob/main/LICENSE): 소스/바이너리 라이선스는 모델·구독 서비스 이용 권한과 다릅니다. 여기서는 바이너리를 배포하지 않습니다.

## 이번 확인

- 설치된 `claude --help`, `claude auth status --json`, `codex exec --help`, `codex login status`의 무료 상태 확인만 수행했습니다. 계정 이메일·조직·개인 경로는 출력·보관하지 않았습니다.
- 실제 로그인·로그아웃, 인증 토큰 조회, 계정 선택 변경, API 키 조회, 실제 모델 실행, 유료 생성, 배포는 수행하지 않았습니다.
- localhost 웹과 승인 UI의 연결은 합성 공급자로 검증합니다. 공급자 실제 추론과 실물 Mac의 설치 UX는 검수 범위를 구분해 보고해야 합니다.
