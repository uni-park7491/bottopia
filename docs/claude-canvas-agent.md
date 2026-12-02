# Claude 캔버스 에이전트 · 모델 선택과 개인 API

공식 문서 확인일: 2026-12-02. 공개 문서와 가짜 키를 쓰는 테스트로 검증했다. 실제 API 키 조회·등록, 유료 호출, 개인 콘솔 잔액·프로모션 조회는 하지 않았다.

## 모델 선택

에이전트 옆의 고정 모델 배지를 제거하고 모델 선택을 제공한다. 연결한 키로 Anthropic `GET /v1/models`를 조회하고, 다음 현재 모델 중 실제 목록에 있으며 `active`인 모델만 영문 이름으로 보여준다. 목록 조회 실패나 모델 이용 불가 때 다른 모델·키로 자동 대체하지 않는다. 대화 요청 시에도 선택한 키의 모델 목록을 다시 확인한다. [공식 모델 목록](https://platform.claude.com/docs/en/models/overview), [Models API](https://platform.claude.com/docs/en/api/models/list)

| API ID | 표시 이름 |
| --- | --- |
| `claude-fable-5-2` | Claude Fable 5.2 |
| `claude-opus-5-5` | Claude Opus 5.5 |
| `claude-sonnet-5-5` | Claude Sonnet 5.5 |
| `claude-haiku-5-5` | Claude Haiku 5.5 |

모델 이름은 실제 API 응답의 영문 `display_name`을 사용한다. 계정별 모델 접근 권한은 다를 수 있다. ID에 임의 날짜를 붙이지 않는다. [ID와 버전](https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions)

## 개인 API 연결

1. 로그인한 상태에서 캔버스 에이전트의 **API 연결**을 누른다.
2. 연결 이름과 Developer API 키를 입력한다. 조직 범위 키라면 해당 워크스페이스 ID도 입력한다.
3. 모델 목록 조회가 성공하면 연결을 선택하고 사용할 모델을 고른다.
4. 개인 연결은 최대 두 개이며, 사용할 연결을 직접 바꾼다. **해제**를 누르면 해당 연결을 지운다. 오류·한도 도달 때 다른 계정으로 자동 전환하지 않는다.

키는 현재 화면의 React 메모리에만 존재한다. localStorage·sessionStorage·DB·환경변수·로그·캔버스 파일·작업 전달 파일에 저장하지 않는다. 새로고침·로그아웃·프로젝트 전환으로 화면이 재생성되면 다시 입력한다. 회원 ID가 바뀌면 별도 컴포넌트로 재생성하고, 연결을 읽을 때도 회원 ID를 검사한다. 원래 프로젝트의 내보내기 데이터에는 연결 상태가 들어가지 않는다. 등록된 키가 실수로 대화나 선택 노드에 들어간 경우 전송·클립보드 복사·요청 파일 내보내기를 차단한다.

브라우저는 키를 HTTPS의 동일 출처 `/api/canvas/agent`로만 보낸다. 로컬 개발의 loopback 주소는 테스트를 위해 허용한다. 키는 요청의 `Authorization` 민감 헤더에만 두고 본문·URL에는 넣지 않는다. 서버는 기존 BOTTOPIA 쿠키 세션을 별도로 확인한다. Anthropic 키만으로 사이트에 로그인할 수 없다. 서버는 해당 요청 동안만 키를 사용하고 Anthropic의 고정 HTTPS 주소에 `x-api-key` 하나로 전달한다. 임의 URL·프라이빗 네트워크 주소·리다이렉트는 허용하지 않는다. [Developer API 키](https://platform.claude.com/docs/en/manage-claude/api-keys)

개인 키 요청은 선택한 개인 Anthropic 계정에 과금된다. 사이트의 공용 Claude 월 예산이나 Sume 크레딧을 사용하지 않는다. 로그인·동일 출처·서버 rate limit, 입력 추정 24,000토큰·출력 최대 2,048토큰 제한을 적용한다. API 키의 개인 한도와 결제 설정은 해당 콘솔에서 관리해야 한다. 두 키가 같은 조직의 키라면 잔액도 공유될 수 있다. 두 연결을 등록했다고 API 혜택이 합산되거나 $200 사용이 보장되는 것은 아니다.

## 공용 사이트 API

공용 API는 기존 사이트 운영자만 사용한다. 서버 키, 활성화 설정, 월 예산 DB가 모두 준비되어야 요청한다. 개인 연결이 실패해도 공용 키를 대신 쓰지 않는다. 공용 키가 비활성 상태면 일반 화면에 내부 설정 설명을 늘어놓지 않고 개인 연결이나 앱 전달 기능을 사용할 수 있다.

| 설정 | 조건 |
| --- | --- |
| `ANTHROPIC_API_KEY` | 공용 사이트 Developer API 키, 서버 전용 |
| `ANTHROPIC_WORKSPACE_ID` | 공용 조직 범위 키의 워크스페이스 ID |
| `CANVAS_AGENT_MODEL` | 공용 기본 모델 ID, 미설정 시 `claude-opus-5-5`; 현재 지원 목록 밖의 값은 차단 |
| `CANVAS_AGENT_ENABLED` | 공용 사이트 API 활성화. 기본 OFF |
| `CANVAS_AGENT_MONTHLY_LIMIT_USD` | 공용 사이트 월 한도, 기본 100이며 0초과 100이하 |
| `CANVAS_AGENT_BYOK_ENABLED` | `false`이면 개인 API 연결 차단. 생략하면 로그인한 회원의 개인 연결 허용 |

공용 월 예산 DB와 API 경로 연결은 이미 구축되어 있다. 월 기준은 UTC 달력 월이다. 입력 추정 2배와 여유 512토큰, 해당 모델의 캐시 최고 요율, 최대 출력 토큰의 금액을 미리 예약한다. 최초 예약 승자만 유료 API를 호출하고, 확인된 사용량을 microUSD 단위로 올림 정산한다. timeout·5xx·사용량 누락·정산 실패는 보류하며 자동 재전송하지 않는다. 거절·잘림·적용 불가능한 계획도 API 토큰 사용료가 발생했다면 그 사용량을 기록한다. 개인 API 요청은 이 공용 원장에 기록하지 않는다.

### 공용 API 표준 요율

2026-12-02 공식 global 표준 USD/백만 토큰. 코드에서는 정수 nanoUSD로 계산하며 모델별 요율을 혼용하지 않는다. Batch·Fast·지역별 추론·추가 서버 도구는 요청하지 않는다. [공식 요금](https://platform.claude.com/docs/en/about-claude/pricing)

| 모델 | 입력 | 출력 | 캐시 쓰기 5분 | 캐시 쓰기 1시간 | 캐시 읽기 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fable 5.2 | 8 | 40 | 10 | 16 | 0.20 |
| Opus 5.5 | 4 | 20 | 5 | 8 | 0.20 |
| Sonnet 5.5 | 2 | 10 | 2.50 | 4 | 0.10 |
| Haiku 5.5 입력 합계 100k 이하 | 0.10 | 0.50 | 0.125 | 0.20 | 0.01 |
| Haiku 5.5 입력 합계 100k 초과 | 0.50 | 2.50 | 0.625 | 1 | 0.05 |

Haiku의 기준 입력은 uncached input·캐시 쓰기·읽기의 합계다. 100k를 넘으면 높은 요율을 요청 전체에 적용한다. thinking은 이미 output 사용량에 포함되어 다시 더하지 않는다. 예약은 보수적인 높은 요율을 사용하고 실제 정산은 응답의 사용량 구간을 반영한다. 사이트 한도는 같은 콘솔 조직의 다른 앱 비용, 세금, 프로모션 잔액·만료를 대신 관리하지 않는다.

## 대화와 노드 작업

`anthropic-version: 2026-10-21`을 사용한다. 이 버전에서 제거된 `temperature`, `top_p`, `top_k`는 보내지 않는다. 모델이 지원하지 않는 강제 도구 선택 대신 `tool_choice: {type:'auto'}`를 사용한다. 도구를 호출하지 않은 답변은 텍스트로 표시하며 임의 JSON을 실행하지 않는다. [API 버전](https://platform.claude.com/docs/en/api/versioning), [엄격한 도구 입력](https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use)

원본 미디어는 자동 전송하지 않고 선택 노드 중심의 제한된 텍스트·설정만 전달한다. 노드 추가·설정 변경·연결을 검증하고 사용자 검토 뒤 적용한다. 삭제, 파일 시스템 명령, 키·원본 미디어·job·영수증 변경은 허용하지 않는다. 캔버스 ID나 의미 있는 작업 변경 시각이 다르면 계획 적용을 중단한다. 이미지·영상 생성은 기존 크레딧과 최대 네 개 대기열, 생성 확인 경로를 그대로 거친다. Claude 대화가 이미지·영상 크레딧을 우회하지 않는다.

## 내 Claude·Codex로 작업

API 키가 없어도 **내 Claude·Codex로 작업**에서 요청과 선택 노드 설정을 복사하거나 파일로 내려받을 수 있다. 본인 앱에서 받은 계획 JSON을 불러오거나 붙여넣은 뒤 검토·적용한다. 이 방식에는 본인 앱의 구독·사용 한도가 적용되고, 이미지·영상의 Sume 생성 비용은 별도다.

사이트가 Pro/Max의 구독 세션·OAuth 토큰을 수집·저장·프록시하는 기능은 제공하지 않는다. 알려진 구독 토큰 형식도 입력 단계에서 거절한다. Developer API 키의 비밀값은 고정 접두어만으로 판별하지 않고 실제 Models API 인증 성공으로 확인한다. 본인 Claude Code의 구독 사용과 MCP 연결은 해당 앱이 로그인과 한도를 관리하는 경우와 구분한다. [인증 자격 정책](https://code.claude.com/docs/en/legal-and-compliance#authentication-and-credential-use), [Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview), [Claude Code MCP](https://code.claude.com/docs/en/mcp)

Max의 월 API 크레딧은 계정 자격·연결 조직·청구 주기·만료 조건에 따른다. 별도 Console 조직의 Linked Billing을 Pro/Max 구독이나 월 번들 크레딧 연결과 혼동하지 않는다. 이번 작업에서 개인 계정 두 개의 잔액·독립성·청구 주기를 확인하지 않았다. [구독자 API 크레딧](https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers), [Linked Billing](https://platform.claude.com/docs/en/manage-claude/oauth-apps/organization-billing-connections), [크레딧 조건](https://www.anthropic.com/legal/credit-terms)
