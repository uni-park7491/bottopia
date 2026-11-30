# Claude 캔버스 에이전트 · 구현과 연결 조건

공식 문서 확인일: 2026-12-01. 공개 문서만 조회했으며 계정 로그인·콘솔 잔액 조회·유료 호출·인증 토큰 조회는 하지 않았다.

## 고정 모델과 API

- 요청한 모델은 실제 제공되는 **Claude Opus 5.5**, 정확한 API ID는 `claude-opus-5-5`다. 이 모델의 날짜 없는 ID는 고정 스냅샷이며 임의로 날짜 접미사를 붙이지 않는다. [모델](https://platform.claude.com/docs/en/models/opus-5-5/overview), [ID 버전 정책](https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions)
- 표준 API 단가는 입력 $4/백만 토큰, 출력 $20/백만 토큰이다. 캐시 입력은 5분 쓰기 $5, 1시간 쓰기 $8, 읽기 $0.20/백만 토큰으로 별도 구분한다. 이번 구현은 Batch·Fast 모드를 요청하지 않는다. [공식 요금](https://platform.claude.com/docs/en/about-claude/pricing)
- `POST https://api.anthropic.com/v1/messages`, `anthropic-version: 2026-10-21`을 사용한다. Developer API 키는 서버의 `x-api-key` 헤더로만 전달한다. 조직 범위 키에 필요한 workspace ID도 서버 환경변수에서만 읽는다. [Messages](https://platform.claude.com/docs/en/api/messages/create), [인증](https://platform.claude.com/docs/en/api/overview#authentication)
- Opus 5.5에는 강제 도구 선택 `any/tool`을 쓰면 안 된다. `tool_choice: {type: 'auto'}`와 `strict: true`인 도구를 사용하며, 도구를 호출하지 않은 답변은 일반 텍스트로만 표시한다. [지원되지 않는 강제 선택](https://platform.claude.com/docs/en/api/errors#forced-tool-use-not-supported), [엄격한 도구 입력](https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use)

## 실제 구현 범위

우측 패널은 대화, 노드 제안 검토, 노드 적용과 생성 준비를 제공한다. 텍스트·스크립트·이미지·영상 노드의 추가·설정 변경·연결만 허용한다. 삭제, 파일 시스템 명령, 원본 미디어·키·job·영수증 수정은 허용하지 않는다. 원본 이미지나 영상은 자동 전송하지 않고 선택한 노드 중심의 제한된 텍스트·설정만 요청에 포함한다.

캔버스 ID와 의미 있는 작업 변경 시각이 요청 이후 달라지면 계획 적용을 중단한다. 화면 이동·확대나 진행 중 작업의 상태 메시지만 바뀐 경우에는 계획을 유지한다. 노드·연결·설정·미디어 선택이나 작업의 진행/종료 여부가 바뀌면 다시 검토한다. 모든 저장의 충돌 검사는 별도 저장 revision으로 유지한다. 계획은 한 번의 로컬 graph 편집으로 적용하고, 이미지·영상 생성은 기존 생성 확인·크레딧·대기열 경로를 이용한다. 노드 제안만으로 유료 미디어 요청을 보내지 않는다.

## 내 Claude·Codex로 작업

API 키가 없어도 패널의 **내 Claude·Codex로 작업**은 사용할 수 있다.

1. 요청과 선택한 노드의 텍스트·설정을 복사하거나 요청 파일로 내려받는다.
2. 본인이 사용하는 앱에 붙여넣고 계획 JSON을 받는다.
3. JSON 파일을 불러오거나 붙여넣으면 검증한 계획이 패널에 나타난다.
4. 검토 후 노드를 적용하고, 필요하면 별도 미디어 생성 절차를 진행한다.

이 방식은 구독 로그인 토큰을 사이트에 연결하는 기능이 아니다. 본인 앱의 구독·사용 한도가 적용되며 이미지·영상 생성의 Sume 크레딧은 별도다. 본인 앱의 설정에 따라 사용 모델과 비용 조건이 달라질 수 있다.

Claude Pro/Max의 자격 증명이나 세션/OAuth 토큰을 사이트 서버가 수집·저장·프록시해서 채팅을 제공하면 안 된다. Claude Code와 개인 Agent SDK의 구독 사용 및 MCP 연결은 본인 앱이 Anthropic 로그인과 한도를 관리하는 경우와 구분한다. 사이트에는 특정 Mac 경로나 사용자 토큰을 고정하지 않았다. [자격 증명 정책](https://code.claude.com/docs/en/legal-and-compliance#authentication-and-credential-use), [Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview), [개인 구독 사용](https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-claude-plan), [Claude Code MCP](https://code.claude.com/docs/en/mcp)

## 서버 연결 조건

| 설정 | 값 또는 조건 |
| --- | --- |
| `ANTHROPIC_API_KEY` | 별도 발급한 Developer API 키. 서버 전용, `NEXT_PUBLIC_` 사용 금지 |
| `ANTHROPIC_WORKSPACE_ID` | 조직 범위 키가 요구하는 경우 설정 |
| `CANVAS_AGENT_MODEL` | 미설정 시 `claude-opus-5-5`, 다른 모델을 설정하면 실행 차단 |
| `CANVAS_AGENT_ENABLED` | 기본 OFF. 검증과 예산 브로커 연결 전에는 `true`로 설정하지 않음 |
| `CANVAS_AGENT_MONTHLY_LIMIT_USD` | 기본 100, 0초과 100이하. 사이트 내부 대화 예산 한도 |
| 월 예산 브로커 | DB의 reserve/settle/release/markUnknown 구현과 API 경로 주입 완료 |

월 예산 DB와 `createAgentBudget(createAdminClient)` API 경로 연결은 구축했다. RPC 권한과 예약·정산·반환 동작도 운영 DB에서 rollback 검증했으며 검증용 잔액과 작업은 남기지 않았다. API 키는 아직 등록하지 않았고 `CANVAS_AGENT_ENABLED`는 기본 OFF다. API 키·고정 모델·기능 flag·월 예산 브로커 중 하나라도 없으면 유료 호출을 차단한다. 일반 회원에게 API 대화를 열지 않고 기존 사이트 운영자 권한만 허용한다. 실제 프로모션 자격·잔액·만료와 유료 응답은 검증하지 않았다.

## 월 예산 브로커 계약

`lib/canvas/agent-server.ts`가 타입을 내보내고 `lib/credits/agent-budget.ts`가 DB RPC로 구현한다. 월 기준은 UTC 달력 월이며, 보류·확정 사용 합계를 DB 잠금 안에서 검사한다.

- `reserve({userId, operationId, fingerprint, reserveMicrousd, monthlyLimitMicrousd})` → `{id, state:'new'|'replayed'|'pending', response?}`. 중복 요청 식별자와 해시를 DB에서 검사하고 월 spent+reserved를 한 트랜잭션에서 확인해야 한다. 최초 `new`만 유료 API를 호출한다.
- `settle({id, userId, costMicrousd, response:{status,body}})`는 확인된 실제 토큰 요율 금액과 재생 가능한 응답을 한 번 기록한다.
- `release({id,userId})`는 확실한 API 접수 거절에만 사용한다.
- `markUnknown({id,userId})`는 timeout·5xx·사용량 누락·정산 실패 때 예약을 유지한다. 자동 재전송하지 않는다.

무료 `count_tokens` 결과는 추정치다. 요청 전 입력 추정치 2배와 여유 512토큰, 캐시 최고 요율과 최대 출력 2,048토큰을 예약한다. 응답에서는 uncached input, output, 5분·1시간 cache write, cache read를 구분해 정산한다. thinking은 output에 이미 포함되어 다시 더하지 않는다. 거절·잘림·안전하지 않은 계획도 API 사용량이 확인되면 발생 비용을 기록한다. [무료 토큰 수 확인과 한계](https://platform.claude.com/docs/en/build-with-claude/token-counting#pricing-and-rate-limits), [요청 규격](https://platform.claude.com/docs/en/api/http/messages/count_tokens), [사용량](https://platform.claude.com/docs/en/api/messages/create#message.usage), [응답 중단 이유](https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons#quick-reference)

이 예산은 BOTTOPIA 경유 대화에 적용된다. 같은 콘솔 조직에서 다른 앱이 사용하는 비용이나 세금, 프로모션 잔액·만료는 별도다. 사용자 설명의 월 $100 제공분은 실제 계정 자격·수령·잔액·만료 조건을 확인하지 않았다. Max API 크레딧 혜택과 Console 조직의 Linked Billing은 서로 다르며, Linked Billing으로 Pro/Max 구독이나 월 번들 크레딧을 연결할 수 있다고 가정하지 않는다. [구독자 API 크레딧](https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers), [Linked Billing](https://platform.claude.com/docs/en/manage-claude/oauth-apps/organization-billing-connections), [크레딧 조건](https://www.anthropic.com/legal/credit-terms)
