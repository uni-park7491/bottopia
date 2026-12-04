import { useEffect, useRef, useState } from 'react';
import type { CanvasAgentContext, CanvasAgentMessage, CanvasAgentPlan } from '../../../lib/canvas/agent-plan';

export type CompanionProvider = 'claude-code' | 'codex';
type PairRequest = { requestId: string; code: string; expiresAt: string };
type PairStatus = { phase: 'pending' | 'approved' | 'denied' | 'expired'; sessionToken?: string; expiresAt: string };
type CompanionStatus = { protocol: 'bottopia-companion-v1'; provider: CompanionProvider; authenticated: boolean; ready: boolean; expiresAt: string };
type Connection = { provider: CompanionProvider; token: string };
type PlanRequest = { requestId: string; request: string; context: CanvasAgentContext; messages: CanvasAgentMessage[] };
type PlanResult = { provider: CompanionProvider; message: string; plan?: CanvasAgentPlan };

const host = 'http://127.0.0.1:47841';

export function localCompanionAvailable(): boolean {
  return typeof window !== 'undefined' && window.location.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(window.location.hostname);
}

async function request<T>(path: string, options: { signal?: AbortSignal; body?: unknown; token?: string } = {}): Promise<T> {
  const { body, signal, token } = options;
  const headers = new Headers({ Accept: 'application/json' });
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  let response: Response;
  try {
    response = await fetch(`${host}/v1/${path}`, {
      method: body === undefined ? 'GET' : 'POST', headers,
      body: body === undefined ? undefined : JSON.stringify(body), signal,
      credentials: 'omit', cache: 'no-store', redirect: 'error',
    });
  } catch {
    if (signal?.aborted) throw signal.reason;
    throw new Error('Mac에서 캔버스 연결 앱을 실행한 뒤 다시 시도해주세요.');
  }
  const value = await response.json().catch(() => null);
  if (!response.ok || value === null) throw new Error(typeof value?.error?.message === 'string' ? value.error.message : '연결 요청을 처리하지 못했습니다.');
  return value as T;
}

async function waitForPairing(signal: AbortSignal) {
  await new Promise<void>((resolve, reject) => {
    function finish() { signal.removeEventListener('abort', cancel); resolve(); }
    const timer = window.setTimeout(finish, 1000);
    function cancel() { window.clearTimeout(timer); reject(signal.reason); }
    if (signal.aborted) cancel();
    else signal.addEventListener('abort', cancel, { once: true });
  });
}

function disconnect(connection: Connection) {
  return request('disconnect', { token: connection.token, body: {} }).catch(() => {});
}

export function useCanvasCompanion() {
  const connection = useRef<Connection | null>(null);
  const pairingController = useRef<AbortController | null>(null);
  const [status, setStatus] = useState<CompanionStatus | null>(null);
  const [pairCode, setPairCode] = useState('');
  const [pairing, setPairing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => () => {
    pairingController.current?.abort();
    if (connection.current) void disconnect(connection.current);
    connection.current = null;
  }, []);

  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(() => {
      connection.current = null;
      setStatus(null);
      setError('Mac 연결 시간이 끝났습니다. 다시 연결해주세요.');
    }, Math.max(0, Date.parse(status.expiresAt) - Date.now()));
    return () => window.clearTimeout(timer);
  }, [status]);

  async function refresh() {
    const active = connection.current;
    if (!active) return;
    setError('');
    try {
      const next = await request<CompanionStatus>('status', { token: active.token });
      if (next.protocol !== 'bottopia-companion-v1' || next.provider !== active.provider || typeof next.authenticated !== 'boolean' || typeof next.ready !== 'boolean' || !Number.isFinite(Date.parse(next.expiresAt))) throw new Error('연결 앱의 응답을 확인하지 못했습니다.');
      if (connection.current === active) setStatus(next);
    } catch (reason) {
      if (connection.current !== active) return;
      connection.current = null;
      setStatus(null);
      setError(reason instanceof Error ? reason.message : '연결 상태를 확인하지 못했습니다.');
    }
  }

  function close() {
    pairingController.current?.abort();
    if (connection.current) void disconnect(connection.current);
    connection.current = null;
    setStatus(null);
    setPairCode('');
    setError('');
  }

  async function pair(provider: CompanionProvider) {
    if (!localCompanionAvailable() || pairingController.current) return;
    close();
    const controller = new AbortController();
    pairingController.current = controller;
    setPairing(true);
    const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    try {
      const start = await request<PairRequest>('pairing', { body: { provider, clientNonce: nonce }, signal: controller.signal });
      const expiry = Date.parse(start.expiresAt);
      if (typeof start.requestId !== 'string' || !/^\d{6}$/.test(start.code) || !Number.isFinite(expiry)) throw new Error('연결 확인 코드를 읽지 못했습니다.');
      setPairCode(start.code);
      while (Date.now() < expiry) {
        await waitForPairing(controller.signal);
        const poll = await request<PairStatus>('pairing/status', { body: { requestId: start.requestId, clientNonce: nonce }, signal: controller.signal });
        if (poll.phase === 'pending') continue;
        if (poll.phase === 'denied') throw new Error('Mac에서 연결을 거절했습니다.');
        if (poll.phase !== 'approved' || typeof poll.sessionToken !== 'string') break;
        connection.current = { provider, token: poll.sessionToken };
        await refresh();
        return;
      }
      throw new Error('연결 코드가 만료되었습니다. 다시 연결해주세요.');
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Mac 연결을 확인하지 못했습니다.');
    } finally {
      if (pairingController.current === controller) {
        pairingController.current = null;
        setPairCode('');
        setPairing(false);
      }
    }
  }

  async function plan(input: PlanRequest, signal: AbortSignal): Promise<PlanResult> {
    const active = connection.current;
    if (!active || !status?.authenticated || !status.ready || !localCompanionAvailable()) throw new Error('Mac에서 에이전트에 로그인한 뒤 연결을 확인해주세요.');
    const value = await request<PlanResult>('plan', { token: active.token, body: input, signal });
    if (connection.current !== active || value.provider !== active.provider) throw new Error('에이전트 연결이 변경되었습니다.');
    return value;
  }

  return { status, pairCode, pairing, error, pair, close, refresh, plan };
}
