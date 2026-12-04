'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { FormEvent } from 'react';
import type { CanvasProject, ModelAvailability } from '../../../lib/canvas/types';
import { buildCanvasAgentContext, parseCanvasAgentPlan, type CanvasAgentMessage, type CanvasAgentPlan } from '../../../lib/canvas/agent-plan';
import { buildCanvasAgentHandoff, parseCanvasAgentHandoff, CLAUDE_AGENT_MODEL_IDS, type ClaudeAgentModelOption } from '../../../lib/canvas/agent-contract';
import { downloadFile } from '../download';
import { useModalFocus } from '../../components/useModalFocus';
import { canvasSiteToolsAvailable } from './canvas-webmcp';
import { localCompanionAvailable, useCanvasCompanion } from './canvas-companion';
import CanvasMcpConnectionPanel from './CanvasMcpConnectionPanel';
import type { useCanvasCloudSync } from './canvas-cloud-sync';
import './canvas-agent.css';

export type CanvasAgentAvailability = { canChat: boolean; connected: boolean; personalApiAllowed: boolean };
type PersonalConnection = { id: string; ownerId: string; name: string; key: string; workspace: string; models: ClaudeAgentModelOption[]; modelId: string };
type Message = CanvasAgentMessage & { id: string; plan?: CanvasAgentPlan; applied?: boolean };
type AgentMode = 'connected' | 'api' | 'handoff';
type Props = {
  memberId: string; open: boolean; project: CanvasProject; selectedIds: readonly string[]; models: readonly ModelAvailability[];
  cloud: ReturnType<typeof useCanvasCloudSync>;
  siteToolsEnabled: boolean; onToggleSiteTools(): Promise<void>;
  onClose(): void; onApply(plan: CanvasAgentPlan, prepareGeneration: boolean): void | Promise<void>;
};
const mobileQuery = '(max-width: 600px)';
function subscribeMobile(onChange: () => void) {
  const media = window.matchMedia(mobileQuery); media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}
function subscribeBrowserCapability() { return () => {}; }

/** Keep this component mounted and key it by project.id to retain the current conversation when closed. */
export default function CanvasAgentPanel(props: Props) {
  // A different signed-in member always gets a fresh component and no previous member's credentials.
  return <CanvasAgentSessionPanel key={props.memberId} {...props} />;
}

function CanvasAgentSessionPanel({ memberId, open, project, selectedIds, models, cloud, siteToolsEnabled, onToggleSiteTools, onClose, onApply }: Props) {
  const [availability, setAvailability] = useState<CanvasAgentAvailability | null>(null);
  const [transcripts, setTranscripts] = useState<Record<AgentMode, Message[]>>({ connected: [], api: [], handoff: [] });
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<AgentMode>('connected');
  const messages = transcripts[mode];
  function setMessages(edit: Message[] | ((previous: Message[]) => Message[])) {
    setTranscripts(previous => ({ ...previous, [mode]: typeof edit === 'function' ? edit(previous[mode]) : edit }));
  }
  const [pastedPlan, setPastedPlan] = useState('');
  const [notice, setNotice] = useState('');
  const [connections, setConnections] = useState<PersonalConnection[]>([]);
  const [connectionId, setConnectionId] = useState('');
  const [siteModels, setSiteModels] = useState<ClaudeAgentModelOption[]>([]);
  const [siteModelId, setSiteModelId] = useState('');
  const [showConnectionForm, setShowConnectionForm] = useState(false);
  const [connectionName, setConnectionName] = useState('');
  const [connectionKey, setConnectionKey] = useState('');
  const [connectionWorkspace, setConnectionWorkspace] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);
  const connectingRef = useRef(false);
  const connectionAbort = useRef<AbortController | null>(null);
  const abort = useRef<AbortController | null>(null);
  const requestRunning = useRef(false);
  const currentProjectId = useRef(project.id);
  const transcript = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const planFile = useRef<HTMLInputElement>(null);
  const canGenerate = models.some(model => model.canGenerate);
  const personal = connections.find(connection => connection.id === connectionId && connection.ownerId === memberId);
  const currentModels = connectionId === 'site' ? siteModels : personal?.models ?? [];
  const currentModelId = connectionId === 'site' ? siteModelId : personal?.modelId ?? '';
  const canChat = Boolean(currentModelId && currentModels.some(model => model.id === currentModelId) && (personal || (connectionId === 'site' && availability?.canChat)));
  const companion = useCanvasCompanion();
  const hasCompanion = useSyncExternalStore(subscribeBrowserCapability, localCompanionAvailable, () => false);
  const hasSiteTools = useSyncExternalStore(subscribeBrowserCapability, canvasSiteToolsAvailable, () => false);
  const companionReady = Boolean(hasCompanion && companion.status?.authenticated && companion.status.ready);
  const mobile = useSyncExternalStore(subscribeMobile, () => window.matchMedia(mobileQuery).matches, () => false);
  useModalFocus(open && mobile, panel);

  useEffect(() => { currentProjectId.current = project.id; }, [project.id]);

  useEffect(() => {
    if (!open || mode !== 'api') return;
    const controller = new AbortController();
    fetch('/api/canvas/agent', { signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error('에이전트 연결 상태를 확인하지 못했습니다.');
        return response.json();
      })
      .then(value => {
        if (typeof value.canChat !== 'boolean' || typeof value.connected !== 'boolean') throw new Error('에이전트 연결 정보를 확인해주세요.');
        setAvailability({ canChat: value.canChat, connected: value.connected, personalApiAllowed: value.personalApiAllowed !== false });
      })
      .catch(() => { if (!controller.signal.aborted) setAvailability({ canChat: false, connected: false, personalApiAllowed: true }); });
    return () => controller.abort();
  }, [open, mode]);

  useEffect(() => () => { abort.current?.abort(); connectionAbort.current?.abort(); }, []);
  useEffect(() => { transcript.current?.scrollTo({ top: transcript.current.scrollHeight, behavior: 'smooth' }); }, [messages, busy]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const prompt = draft.trim();
    if (!prompt || !(mode === 'connected' ? companionReady : canChat) || requestRunning.current) return;
    const context = buildCanvasAgentContext(project, selectedIds);
    const userMessage: Message = { id: crypto.randomUUID(), role: 'user', text: prompt };
    const next = [...messages, userMessage];
    const history: CanvasAgentMessage[] = [];
    let total = 0;
    for (const message of [...next].reverse()) {
      if (history.length >= 10 || total + message.text.length > 12000) break;
      history.unshift({ role: message.role, text: message.text }); total += message.text.length;
    }
    while (history[0]?.role === 'assistant') history.shift();
    const serializedPrompt = JSON.stringify({ messages: history, context });
    if (connections.some(connection => serializedPrompt.includes(connection.key))) {
      if (connections.some(connection => prompt.includes(connection.key))) setDraft('');
      setError('API 키는 연결 양식에만 입력해주세요.'); return;
    }
    requestRunning.current = true; setBusy(true); setError('');
    setMessages(next); setDraft('');
    const controller = new AbortController(); abort.current = controller;
    try {
      const operationId = crypto.randomUUID();
      let value;
      if (mode === 'connected') {
        value = await companion.plan({ requestId: operationId, request: prompt, context, messages: history.slice(-8) }, controller.signal);
      } else {
        const response = await fetch('/api/canvas/agent', {
          method: 'POST', headers: connectionHeaders(personal), signal: controller.signal, credentials: 'same-origin', mode: 'same-origin', cache: 'no-store', redirect: 'error',
          body: JSON.stringify({ source: personal ? 'personal' : 'site', modelId: currentModelId, operationId, messages: history, context }),
        });
        value = await response.json().catch(() => null);
        if (!response.ok) throw new Error(typeof value?.error === 'string' ? value.error : '요청을 마치지 못했습니다. 잠시 후 다시 확인해주세요.');
      }
      if (currentProjectId.current !== context.projectId) return;
      if (typeof value?.message !== 'string' || value.message.length > 4000) throw new Error('에이전트 답변을 확인하지 못했습니다.');
      let plan: CanvasAgentPlan | undefined;
      if (value.plan) {
        if (value.plan.projectId !== context.projectId || value.plan.updatedAt !== context.updatedAt) throw new Error('답변의 캔버스 정보가 일치하지 않습니다. 다시 요청해주세요.');
        plan = parseCanvasAgentPlan({ summary: value.plan.summary, nodes: value.plan.nodes, updates: value.plan.updates, edges: value.plan.edges, generate: value.plan.generate }, context);
      }
      setMessages(rows => [...rows, { id: crypto.randomUUID(), role: 'assistant', text: value.message, ...(plan ? { plan } : {}) }]);
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : '에이전트 요청을 마치지 못했습니다.');
      else setError('답변 대기를 중지했습니다. 이미 접수된 API 비용은 발생할 수 있습니다.');
    } finally { requestRunning.current = false; setBusy(false); abort.current = null; }
  }

  function connectionHeaders(connection?: Pick<PersonalConnection, 'key' | 'workspace'>): Record<string, string> {
    if (window.location.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) throw new Error('개인 API 연결은 HTTPS에서만 사용할 수 있습니다.');
    return { 'content-type': 'application/json', ...(connection ? { authorization: 'Bearer ' + connection.key, ...(connection.workspace ? { 'x-boto-anthropic-workspace': connection.workspace } : {}) } : {}) };
  }
  async function queryModels(connection?: Pick<PersonalConnection, 'key' | 'workspace'>): Promise<ClaudeAgentModelOption[]> {
    const controller = new AbortController(); connectionAbort.current?.abort(); connectionAbort.current = controller;
    const response = await fetch('/api/canvas/agent', { method: 'POST', headers: connectionHeaders(connection), body: JSON.stringify({ action: 'models', source: connection ? 'personal' : 'site' }), signal: controller.signal, credentials: 'same-origin', mode: 'same-origin', cache: 'no-store', redirect: 'error' });
    const value = await response.json().catch(() => null);
    if (!response.ok) throw new Error(typeof value?.error === 'string' ? value.error : 'API 연결을 확인하지 못했습니다.');
    if (!Array.isArray(value?.models) || value.models.length > 30 || !value.models.length) throw new Error('이 API에서 사용할 수 있는 모델을 찾지 못했습니다.');
    return value.models.map((model: unknown) => {
      if (!model || typeof model !== 'object') throw new Error('모델 목록을 확인하지 못했습니다.');
      const row = model as Record<string, unknown>;
      if (typeof row.id !== 'string' || !(CLAUDE_AGENT_MODEL_IDS as readonly string[]).includes(row.id) || typeof row.displayName !== 'string' || !/^[\x20-\x7e]{1,100}$/.test(row.displayName) || (connection && row.displayName.includes(connection.key))) throw new Error('모델 목록을 확인하지 못했습니다.');
      return { id: row.id as ClaudeAgentModelOption['id'], displayName: row.displayName };
    });
  }
  async function connectPersonal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (connectingRef.current || loadingModels || connections.length >= 2 || availability?.personalApiAllowed === false) return;
    const name = connectionName.trim() || `개인 API ${connections.length + 1}`;
    const key = connectionKey.trim(), workspace = connectionWorkspace.trim();
    if (key.length < 20 || key.length > 2048 || /\s/.test(key) || /^(?:sk-ant-(?:oat|sid)|eyJ[^.]*\.[^.]+\.)/i.test(key) || name.includes(key) || /sk-ant-/i.test(name)) { setError('연결 이름과 Developer API 키를 확인해주세요. 구독 로그인 토큰은 사용할 수 없습니다.'); return; }
    if (connections.some(connection => connection.key === key && connection.workspace === workspace)) { setError('이미 연결한 API입니다. 목록에서 직접 선택해주세요.'); return; }
    connectingRef.current = true; setConnecting(true); setError(''); setNotice('');
    try {
      const available = await queryModels({ key, workspace });
      const next: PersonalConnection = { id: crypto.randomUUID(), ownerId: memberId, name: name.slice(0, 40), key, workspace, models: available, modelId: '' };
      setConnections(rows => rows.length < 2 ? [...rows, next] : rows); setConnectionId(next.id);
      setConnectionKey(''); setConnectionName(''); setConnectionWorkspace(''); setShowConnectionForm(false);
      setNotice('API를 연결했어요. 사용할 모델을 선택해주세요.');
    } catch (reason) { if (!connectionAbort.current?.signal.aborted) setError(reason instanceof Error ? reason.message : 'API 연결을 확인하지 못했습니다.'); }
    finally { connectingRef.current = false; setConnecting(false); }
  }
  async function chooseConnection(id: string) {
    if (busy || connecting || loadingModels) return;
    setConnectionId(id); setError(''); setNotice('');
    if (id !== 'site') return;
    setLoadingModels(true); setSiteModelId(''); setSiteModels([]);
    try { setSiteModels(await queryModels()); }
    catch (reason) { if (!connectionAbort.current?.signal.aborted) setError(reason instanceof Error ? reason.message : '모델 목록을 확인하지 못했습니다.'); }
    finally { setLoadingModels(false); }
  }
  function chooseModel(id: string) {
    if (!currentModels.some(model => model.id === id)) return;
    if (connectionId === 'site') setSiteModelId(id);
    else setConnections(rows => rows.map(connection => connection.id === connectionId && connection.ownerId === memberId ? { ...connection, modelId: id } : connection));
    setError('');
  }
  function disconnectPersonal() {
    if (!personal || busy) return;
    connectionAbort.current?.abort(); setConnections(rows => rows.filter(connection => connection.id !== personal.id)); setConnectionId(''); setError(''); setNotice('API 연결을 해제했어요.');
  }
  function closeConnectionForm() { connectionAbort.current?.abort(); setShowConnectionForm(false); setConnectionKey(''); setConnectionName(''); setConnectionWorkspace(''); }

  async function apply(message: Message, prepareGeneration: boolean) {
    if (!message.plan || applying || message.applied) return;
    setApplying(true); setError('');
    try {
      if (project.id !== message.plan.projectId || project.updatedAt !== message.plan.updatedAt) throw new Error('캔버스가 바뀌었습니다. 현재 작업을 기준으로 다시 요청해주세요.');
      await onApply(message.plan, prepareGeneration);
      setMessages(rows => rows.map(row => row.id === message.id ? { ...row, applied: true } : row));
    } catch (reason) { setError(reason instanceof Error ? reason.message : '노드를 적용하지 못했습니다.'); }
    finally { setApplying(false); }
  }

  async function copyRequest() {
    setError(''); setNotice('');
    let request: string;
    try { request = handoffRequest(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : '작업 요청을 준비하지 못했습니다.'); return; }
    try {
      await navigator.clipboard.writeText(request);
      setNotice('작업 요청을 복사했어요. 본인 Claude·Codex에 붙여넣고 답변 JSON을 가져오세요.');
    } catch { setError('복사를 허용해주세요. 복사가 어려우면 요청 파일로 내려받을 수 있어요.'); }
  }
  function handoffRequest() {
    const request = buildCanvasAgentHandoff(project, selectedIds, draft);
    if (connections.some(connection => request.includes(connection.key))) throw new Error('작업 요청이나 선택한 노드에서 API 키를 제거해주세요.');
    return request;
  }
  function downloadRequest() {
    try { downloadFile(new Blob([handoffRequest()], { type: 'text/plain;charset=utf-8' }), 'bottopia-agent-request.txt'); }
    catch (reason) { setError(reason instanceof Error ? reason.message : '요청 파일을 준비하지 못했습니다.'); }
  }
  function loadPlan(text: string) {
    setError(''); setNotice('');
    try {
      const plan = parseCanvasAgentHandoff(text, project);
      setMessages(rows => [...rows, { id: crypto.randomUUID(), role: 'assistant', text: plan.summary, plan }]);
      setPastedPlan(''); setNotice('계획을 검토한 뒤 노드 적용을 눌러주세요.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : '계획을 불러오지 못했습니다.'); }
  }
  async function loadPlanFile(file?: File) {
    if (!file) return;
    if (file.size > 131072) { setError('계획 JSON은 128KB 이하로 준비해주세요.'); return; }
    try { loadPlan(await file.text()); } catch { setError('계획 파일을 읽지 못했습니다.'); }
  }

  if (!open) return null;
  const showConversation = mode !== 'connected' || companionReady || messages.length > 0;
  const allowSend = mode === 'api' ? canChat : mode === 'connected' ? companionReady : true;
  return <aside id="bc-canvas-agent" ref={panel} className="bc-agent bc-floating-ui" role={mobile ? 'dialog' : undefined} aria-modal={mobile ? true : undefined} aria-label="캔버스 에이전트" onPointerDown={event => event.stopPropagation()} onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); onClose(); } event.stopPropagation(); }} onPaste={event => event.stopPropagation()} onDragOver={event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); event.stopPropagation(); } }} onDrop={event => { if (event.dataTransfer.files.length) { event.preventDefault(); event.stopPropagation(); setError('참조 파일은 캔버스에 노드로 추가해주세요. 에이전트에는 선택한 노드의 텍스트와 설정이 전달됩니다.'); } }}>
    <header className="bc-agent-header"><strong>에이전트</strong><button type="button" onClick={onClose} aria-label="에이전트 패널 닫기">×</button></header>
    <div className="bc-agent-modes" aria-label="에이전트 사용 방식">
      {([['connected', '내 에이전트'], ['api', 'Claude API'], ['handoff', '파일로 작업']] as const).map(([id, label]) => <button key={id} type="button" aria-pressed={mode === id} disabled={busy || applying} onClick={() => { setMode(id); setError(''); setNotice(''); }}>{label}</button>)}
    </div>
    {mode === 'connected' && <div className="bc-agent-links">
      <section aria-label="Codex 사이트 도구">
        <strong>Codex 앱 연결</strong>
        {hasSiteTools ? <><p>이 캔버스의 노드 읽기와 편집을 Codex에 허용해요.</p><button type="button" aria-pressed={siteToolsEnabled} onClick={() => void onToggleSiteTools()}>{siteToolsEnabled ? '사이트 도구 끄기' : '사이트 도구 켜기'}</button>{siteToolsEnabled && <p role="status">연결됨 · Codex에 이 캔버스의 작업을 요청하세요.</p>}</> : <p>ChatGPT 데스크톱 앱의 Codex 브라우저에서 이 페이지를 열면 사이트 도구를 켤 수 있어요.</p>}
      </section>
      <CanvasMcpConnectionPanel projectId={project.id} cloud={cloud} />
      {hasCompanion && <section aria-label="Mac 에이전트 연결">
        <strong>이 Mac의 에이전트</strong>
        {companion.status ? <><p>{companion.status.provider === 'codex' ? 'Codex' : 'Claude Code'} · {companionReady ? '사용 가능' : companion.status.authenticated ? '실행 연결 대기' : '로그인 필요'}</p><div><button type="button" disabled={busy} onClick={() => void companion.refresh()}>상태 확인</button><button type="button" disabled={busy} onClick={companion.close}>연결 해제</button></div></> : companion.pairing ? <><p role="status">{companion.pairCode ? `Mac 승인 화면에서 코드 ${companion.pairCode} 확인` : 'Mac 연결을 확인하는 중…'}</p><button type="button" onClick={companion.close}>취소</button></> : <><p>Mac 연결 도구를 실행하고 승인 코드로 연결하세요.</p><div><button type="button" onClick={() => void companion.pair('claude-code')}>Claude Code 연결</button><button type="button" onClick={() => void companion.pair('codex')}>Codex 상태 확인</button></div></>}
        {companion.error && <p className="bc-agent-link-error" role="alert">{companion.error}</p>}
      </section>}
    </div>}
    {mode === 'api' && <div className="bc-agent-api-controls"><div><label><span className="bc-sr-only">API 연결 선택</span><select aria-label="API 연결 선택" value={connectionId} disabled={busy || connecting || loadingModels} onChange={event => void chooseConnection(event.target.value)}><option value="">API 선택</option>{availability?.canChat && <option value="site">사이트 API</option>}{connections.filter(connection => connection.ownerId === memberId).map(connection => <option key={connection.id} value={connection.id}>{connection.name}</option>)}</select></label><button type="button" disabled={busy || connecting || loadingModels || connections.length >= 2 || availability?.personalApiAllowed === false} onClick={() => { setShowConnectionForm(value => !value); setConnectionKey(''); setError(''); }}>API 연결</button>{personal && <button className="bc-agent-disconnect" type="button" disabled={busy || connecting} onClick={disconnectPersonal}>해제</button>}</div><label><span className="bc-sr-only">Claude 모델 선택</span><select aria-label="Claude 모델 선택" value={currentModelId} disabled={busy || connecting || loadingModels || !currentModels.length} onChange={event => chooseModel(event.target.value)}><option value="">{loadingModels ? '모델 확인 중…' : '모델 선택'}</option>{currentModels.map(model => <option key={model.id} value={model.id}>{model.displayName}</option>)}</select></label></div>}
    {mode === 'api' && showConnectionForm && <form className="bc-agent-connect-form" onSubmit={event => void connectPersonal(event)}><label>연결 이름<input value={connectionName} onChange={event => setConnectionName(event.target.value)} placeholder={`개인 API ${connections.length + 1}`} maxLength={40} disabled={connecting} autoComplete="off" /></label><label>Developer API 키<input type="password" aria-label="개인 Claude API 키" value={connectionKey} onChange={event => setConnectionKey(event.target.value)} placeholder="API 키 입력" maxLength={2048} required disabled={connecting} autoComplete="off" spellCheck={false} data-lpignore="true" data-1p-ignore="true" /></label><details><summary>워크스페이스 ID (선택)</summary><input aria-label="Anthropic 워크스페이스 ID" value={connectionWorkspace} onChange={event => setConnectionWorkspace(event.target.value)} maxLength={160} disabled={connecting} autoComplete="off" /></details><small>키는 현재 작업에서만 유지돼요. 새로고침·작업 전환 시 다시 입력하며 개인 API 사용료는 선택한 계정에 청구돼요.</small><div><button type="button" disabled={connecting} onClick={closeConnectionForm}>취소</button><button type="submit" disabled={connecting || !connectionKey.trim() || connections.length >= 2}>{connecting ? '확인 중…' : '연결'}</button></div></form>}
    {showConversation && <><div className="bc-agent-context">{selectedIds.length ? '선택한 노드를 중심으로 대화해요.' : '아이디어를 설명하면 노드로 정리해요.'}</div>
    <div className="bc-agent-transcript" ref={transcript} role="log" aria-live="polite" aria-relevant="additions text">
      {!messages.length && <div className="bc-agent-welcome"><strong>어떤 작업을 만들까요?</strong><p>“제품 사진에서 15초 광고를 만들 수 있게 노드를 연결해줘”처럼 요청해보세요.</p><p>제안한 노드는 적용 전에 확인할 수 있어요.</p></div>}
      {messages.map(message => <article key={message.id} className={`bc-agent-message is-${message.role}`}><span>{message.role === 'user' ? '나' : '에이전트'}</span><p>{message.text}</p>{message.plan && (message.plan.nodes.length > 0 || message.plan.updates.length > 0 || message.plan.edges.length > 0 || message.plan.generate.length > 0) && <div className="bc-agent-proposal"><span>새 노드 {message.plan.nodes.length}개 · 수정 {message.plan.updates.length}개 · 연결 {message.plan.edges.length}개</span><button type="button" disabled={applying || message.applied || busy} onClick={() => void apply(message, false)}>{message.applied ? '적용됨' : '노드 적용'}</button>{message.plan.generate.length > 0 && <button type="button" disabled={applying || message.applied || busy || !canGenerate} onClick={() => void apply(message, true)}>적용 후 생성 준비</button>}{message.plan.generate.length > 0 && <small>이미지·영상 생성은 크레딧과 요청 내용을 확인한 뒤 진행해요.</small>}</div>}</article>)}
      {busy && <p className="bc-agent-thinking" role="status">노드를 준비하고 있어요…</p>}
    </div></>}
    {error && <p className="bc-agent-error" role="alert">{error}</p>}
    {notice && <p className="bc-agent-notice" role="status">{notice}</p>}
    {mode === 'handoff' && <div className="bc-agent-handoff"><p>선택한 노드의 텍스트·설정과 요청을 본인 앱으로 가져가요. 앱의 구독·사용 한도가 적용되며, 이미지·영상 생성 크레딧은 별도예요.</p><input ref={planFile} className="bc-file-input" type="file" accept="application/json,.json" onChange={event => { void loadPlanFile(event.target.files?.[0]); event.target.value = ''; }} /><div><button type="button" onClick={() => planFile.current?.click()}>계획 JSON 불러오기</button><button type="button" onClick={downloadRequest}>요청 파일</button></div><details><summary>계획 JSON 붙여넣기</summary><textarea aria-label="계획 JSON" value={pastedPlan} onChange={event => setPastedPlan(event.target.value)} rows={4} maxLength={131072} placeholder="본인 앱에서 받은 JSON을 붙여넣으세요" /><button type="button" disabled={!pastedPlan.trim()} onClick={() => loadPlan(pastedPlan)}>계획 검토</button></details></div>}
    {(mode !== 'connected' || companionReady) && <form className="bc-agent-form" onSubmit={event => { if (mode !== 'handoff') void send(event); else { event.preventDefault(); void copyRequest(); } }}>
      <label><span className="bc-sr-only">에이전트에게 요청</span><textarea value={draft} onChange={event => setDraft(event.target.value)} rows={3} maxLength={4000} placeholder="만들고 싶은 작업을 설명하세요" disabled={!allowSend || busy} /></label>
      <div><small>{mode === 'api' ? personal ? '선택한 개인 API의 사용료가 적용돼요.' : '대화에도 API 사용 비용이 발생할 수 있어요.' : '본인 앱의 구독·사용 한도가 적용돼요.'}</small>{busy ? <button type="button" onClick={() => abort.current?.abort()}>중지</button> : <button type="submit" disabled={!allowSend || (mode !== 'handoff' && !draft.trim()) || applying || connecting || loadingModels}>{mode === 'handoff' ? '작업 요청 복사' : '보내기 ↑'}</button>}</div>
    </form>}
  </aside>;
}
