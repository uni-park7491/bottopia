'use client';

import { useEffect, useRef, useState } from 'react';
import { createCanvasMcpConnection, listCanvasMcpConnections, revokeCanvasMcpConnection, type CanvasMcpConnection, type useCanvasCloudSync } from './canvas-cloud-sync';

type Issued = { connection: CanvasMcpConnection; token: string; endpoint: string };

export default function CanvasMcpConnectionPanel({ projectId, cloud }: { projectId: string; cloud: ReturnType<typeof useCanvasCloudSync> }) {
  const [rows, setRows] = useState<CanvasMcpConnection[]>([]);
  const [issued, setIssued] = useState<Issued | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const api = useRef<AbortController | null>(null);
  const status = cloud.state?.status;

  useEffect(() => {
    if (status !== 'synced') return;
    const controller = new AbortController();
    api.current = controller;
    void listCanvasMcpConnections(projectId, controller.signal).then(value => {
      if (!controller.signal.aborted) setRows(value.connections.filter(row => row.projectId === projectId && !row.revokedAt && Date.parse(row.expiresAt) > Date.now()));
    }).catch(reason => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'MCP 연결을 불러오지 못했습니다.'); });
    return () => {
      controller.abort();
      api.current = null;
    };
  }, [projectId, status]);

  async function issue() {
    const signal = api.current?.signal;
    if (!signal || busy) return;
    setBusy(true); setIssued(null); setError(''); setNotice('');
    try {
      const value = await createCanvasMcpConnection(projectId, signal);
      if (signal.aborted) return;
      if (value.connection.projectId !== projectId || typeof value.token !== 'string' || typeof value.endpoint !== 'string') throw new Error('연결 응답을 확인할 수 없습니다.');
      setIssued(value);
      setRows(previous => [...previous, value.connection]);
    } catch (reason) { if (!signal.aborted) setError(reason instanceof Error ? reason.message : '연결을 만들지 못했습니다.'); }
    finally { setBusy(false); }
  }

  async function revoke(id: string) {
    const signal = api.current?.signal;
    if (!signal || busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await revokeCanvasMcpConnection(id, signal);
      if (signal.aborted) return;
      setRows(previous => previous.filter(row => row.id !== id));
      if (issued?.connection.id === id) setIssued(null);
    } catch (reason) { if (!signal.aborted) setError(reason instanceof Error ? reason.message : '연결을 해제하지 못했습니다.'); }
    finally { setBusy(false); }
  }

  async function copy(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setNotice(`${label}을 복사했습니다.`); }
    catch { setError('브라우저에서 클립보드 접근을 허용해주세요.'); }
  }

  return <section aria-label="Boto Studio MCP 연결">
    <strong>Boto Studio MCP</strong>
    {!status || status === 'checking' ? <p role="status">연결 상태 확인 중…</p> : null}
    {status === 'local' || status === 'deleted' ? <>
      <p>이 캔버스를 내 Claude·Claude Code·Codex에서 열고 기존 노드를 수정할 수 있어요. 원본 파일과 생성 결과는 기기에 남아요.</p>
      <button type="button" disabled={cloud.pending} onClick={() => void cloud.sync('enable')}>현재 캔버스 공유</button>
    </> : null}
    {status === 'offline' && <><p role="status">{cloud.state?.message}</p><button type="button" disabled={cloud.pending} onClick={() => void cloud.sync('retry')}>다시 확인</button></>}
    {status === 'conflict' && <>
      <p role="status">{cloud.state?.message}</p>
      <div>
        <button type="button" disabled={cloud.pending} onClick={() => { if (window.confirm('기기에서 편집한 노드를 공유본으로 바꿀까요?')) void cloud.sync('pull'); }}>MCP 변경 가져오기</button>
        <button type="button" disabled={cloud.pending} onClick={() => { if (window.confirm('공유된 노드를 현재 캔버스로 바꿀까요?')) void cloud.sync('push'); }}>현재 캔버스 보내기</button>
      </div>
    </>}
    {status === 'synced' && <>
      <p role="status">현재 캔버스 공유 중</p>
      <div>
        <button type="button" disabled={busy || cloud.pending} onClick={() => void issue()}>MCP 연결 만들기</button>
        <button type="button" disabled={busy || cloud.pending} onClick={() => {
          if (window.confirm('이 캔버스 공유와 외부 연결을 해제할까요?')) {
            setIssued(null); setNotice(''); setError('');
            void cloud.sync('disable');
          }
        }}>공유 중지</button>
      </div>
      {issued && <div className="bc-mcp-issued">
        <p>URL과 연결 키를 앱에 추가하세요. 키는 지금 한 번 확인할 수 있어요.</p>
        <div><button type="button" onClick={() => void copy(issued.endpoint, 'MCP URL')}>MCP URL 복사</button><button type="button" onClick={() => void copy(issued.token, '연결 키')}>연결 키 복사</button></div>
        <details><summary>연결값 보기</summary><p><code>{issued.endpoint}</code></p><p><code>{issued.token}</code></p></details>
        <details>
          <summary>Claude 웹·데스크톱에 연결</summary>
          <p>Claude의 맞춤 커넥터에 MCP URL을 입력하세요.</p>
          <p><strong>API key</strong> 방식은 <code>Authorization: Bearer</code>를 골라 연결 키를 넣으세요. <strong>Request headers</strong> 방식은 OAuth 없이 <code>Authorization</code>에 아래 복사한 값을 넣으세요.</p>
          <div>
            <button type="button" onClick={() => void copy(`Bearer ${issued.token}`, 'Claude 연결 값')}>Claude 연결 값 복사</button>
            <a href="https://claude.ai/customize/connectors" target="_blank" rel="noreferrer">Claude 커넥터 열기 ↗</a>
          </div>
        </details>
        <a href="https://github.com/uni-park7491/bottopia/blob/main/docs/MCP.md" target="_blank" rel="noreferrer">전체 연결 방법 ↗</a>
      </div>}
      {rows.length > 0 && <ul className="bc-mcp-connections" aria-label="발급한 연결">
        {rows.map(row => <li key={row.id}><span>{row.label} · {new Date(row.expiresAt).toLocaleDateString('ko-KR')} 만료</span><button type="button" disabled={busy || cloud.pending} onClick={() => void revoke(row.id)}>해제</button></li>)}
      </ul>}
    </>}
    {error && <p className="bc-agent-link-error" role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
  </section>;
}
