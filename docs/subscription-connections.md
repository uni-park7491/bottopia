# 본인 Claude·Codex 구독을 사용하는 범위

공식 문서 확인일: 2026-12-01. 계정 로그인·OAuth 토큰·개인 인증 파일을 조회하거나 유료 추론을 실행하지 않았다.

## 지금 제공하는 방식

캔버스 오른쪽 에이전트에서 `내 Claude·Codex로 작업`을 선택한다. 필요한 텍스트·설정과 계획 형식을 복사하거나 파일로 내려받아 본인 앱에 전달하고, 받은 계획 JSON을 다시 불러온다. 프로젝트와 수정 시각, 노드·연결 제한을 검사한 후 적용 여부를 선택한다. 본인 앱의 구독·사용 한도와 모델 설정이 적용된다. BOTTOPIA가 구독 로그인 토큰을 받거나 계정의 추론 권한을 대리 사용하는 기능은 아니다.

사이트에서 이미지·영상을 생성하면 Sume API 비용과 BOTTOPIA 크레딧 규칙은 별도로 적용된다. 본인 앱이 텍스트 계획을 만들었다는 이유로 이미지·영상 API가 무료가 되지는 않는다.

## 연결 방식의 차이

| 방식 | 누가 추론을 실행하는가 | 비용·지원 범위 |
| --- | --- | --- |
| 현재 파일·텍스트 전달 | 본인이 쓰는 Claude·Codex 앱 | 그 앱의 구독·사용 한도. 사이트가 토큰을 수집하지 않음 |
| 공식 클라이언트에서 MCP 사용 | 본인의 공식 AI 클라이언트 | 클라이언트가 로그인과 추론을 담당. MCP는 BOTTOPIA 도구 접근을 제공하며 사이트에 추론 구독을 넘기는 기능이 아님 |
| 사이트의 Claude API 채팅 | BOTTOPIA 서버와 Anthropic API | 별도 Console API 키·사이트 월 예산. 현재 키 미등록·기능 OFF. 모델은 Opus 5.5 고정 |
| 제휴형 구독 인증 프로그램 | 제공사의 별도 승인·동의 범위 | 앱 적격성과 별도 심사·권한 검토가 필요. 현재 BOTTOPIA에 구현하거나 승인받은 기능이 아님 |

## Codex / OpenAI 공식 근거

- 공식 Codex CLI는 본인 ChatGPT 계정으로 로그인할 수 있다. SDK와 app-server의 로컬 클라이언트 기능을, 상용 호스팅 서비스가 구독 인증을 대리하는 방식과 구분해야 한다. 로컬 helper를 상용 웹 서비스의 인증 제한을 우회하는 수단으로 사용하지 않는다. [App-server 인증](https://developers.openai.com/codex/app-server#auth-endpoints), [SDK](https://developers.openai.com/codex/sdk)
- MCP는 본인 Codex가 외부 도구를 사용하는 연결이다. BOTTOPIA가 Codex의 구독 추론을 가져오는 역방향 연결이 아니다. 고객용 쓰기 도구를 공개하려면 BOTTOPIA 자체의 회원 인증·작업 권한·크레딧 연결이 필요하다. 기존 공유 HTTP MCP는 읽기 전용을 유지하고, 로컬 생성도 계속 OFF다. [Codex MCP](https://developers.openai.com/codex/extend/mcp)
- 일반 ChatGPT 구독, 별도 API 크레딧 혜택과 제휴 인증은 서로 다른 제도다. API 크레딧 혜택의 적격성과 연결 조직은 계정별로 확인해야 한다. `Sign in with ChatGPT`의 신원 확인만으로 임의의 홈페이지 API 비용이 구독에 청구되는 것은 아니며, 계획 기반 추론을 지원하는 앱에는 별도 적격성과 사용자 동의가 필요하다. [API 크레딧 혜택](https://help.openai.com/en/articles/20001626-api-credits-benefit-for-eligible-chatgpt-subscriptions), [Sign in with ChatGPT](https://developers.openai.com/siwc/quickstart)

## Claude / Anthropic 공식 근거

Claude Pro/Max 로그인 자격 증명이나 OAuth·세션 토큰을 사이트 서버가 수집·공유·프록시하는 방식을 구현하지 않는다. 본인이 Claude Code나 허용된 개인 Agent SDK에서 구독을 사용하는 것과 사이트 서버의 별도 API 호출을 구분한다. [인증·자격 증명 사용](https://code.claude.com/docs/en/legal-and-compliance#authentication-and-credential-use), [Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview), [Claude Code MCP](https://code.claude.com/docs/en/mcp)

설명한 월 $100 Console 제공분은 실제 계정의 자격, 수령 여부, 잔액, 만료와 사용 조건을 확인하지 않았다. 프로모션이 적용되는 별도 API 키를 발급한 뒤 설정해야 한다. 사이트의 월 $100 제한은 BOTTOPIA를 경유한 호출에 대한 제한이며 같은 Console 조직의 다른 앱 사용량을 통제하지 않는다. [구독자 API 크레딧](https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers), [Linked Billing 구분](https://platform.claude.com/docs/en/manage-claude/oauth-apps/organization-billing-connections)
