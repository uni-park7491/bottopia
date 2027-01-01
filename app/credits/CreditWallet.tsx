'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import CouponEntry from './CouponEntry';
import { copyText } from '../../lib/clipboard';
import { validCreditBalance, type CreditTransaction, type CreditWallet as Wallet } from './types';

const names: Record<CreditTransaction['kind'], string> = { grant: '지급', reserve: '생성 예약', capture: '생성 사용', release: '예약 해제' };
const operationNames = { submitting: '접수 확인 중', queued: '대기 중', running: '생성 중', unknown: '확인 필요' };
const number = (value: number) => value.toLocaleString('ko-KR');

async function readWallet(userId: string, signal?: AbortSignal): Promise<Wallet> {
  const response = await fetch('/api/credits', { cache: 'no-store', signal });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(typeof data?.error === 'string' ? data.error : '크레딧을 불러오지 못했습니다. 잠시 후 다시 확인해주세요.');
  if (data?.userId !== userId || !validCreditBalance(data?.availableCredits) || !validCreditBalance(data?.reservedCredits) || typeof data.canManageCredits !== 'boolean' || typeof data.pricingConfigured !== 'boolean' || !Array.isArray(data?.recentTransactions)
    || !data.recentTransactions.every((row: Partial<CreditTransaction>) => row && typeof row.id === 'string' && typeof row.kind === 'string' && Object.hasOwn(names, row.kind) && Number.isSafeInteger(row.amount) && typeof row.createdAt === 'string' && (row.reason === undefined || typeof row.reason === 'string'))
    || !Array.isArray(data.activeOperations) || data.activeOperations.length > 4 || !data.activeOperations.every((row: Partial<Wallet['activeOperations'][number]>) => row && typeof row.operationId === 'string' && typeof row.state === 'string' && Object.hasOwn(operationNames, row.state) && validCreditBalance(row.credits) && (row.receipt === null || typeof row.receipt === 'string') && typeof row.createdAt === 'string')) {
    throw new Error('크레딧 정보를 확인하지 못했습니다. 페이지를 새로고침해주세요.');
  }
  return data;
}

function transactionTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '시간 확인 필요' : new Intl.DateTimeFormat('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Seoul' }).format(date);
}

export default function CreditWallet({ userId }: { userId: string }) {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [operationMessage, setOperationMessage] = useState('');
  const [checkingOperation, setCheckingOperation] = useState<string | null>(null);
  const [redeeming, setRedeeming] = useState(false);
  const checkingRef = useRef(false);
  const copyResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (copyResetRef.current) clearTimeout(copyResetRef.current); }, []);

  useEffect(() => {
    const controller = new AbortController();
    readWallet(userId, controller.signal).then(setWallet)
      .catch(error => { if (!controller.signal.aborted) setError(error instanceof Error ? error.message : '크레딧을 불러오지 못했습니다.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [userId]);

  async function refresh() {
    if (checkingRef.current) return;
    setLoading(true); setError(''); setWallet(null); setOperationMessage('');
    try { setWallet(await readWallet(userId)); }
    catch (error) { setError(error instanceof Error ? error.message : '크레딧을 불러오지 못했습니다.'); }
    finally { setLoading(false); }
  }

  async function copyId() {
    if (copyResetRef.current) clearTimeout(copyResetRef.current);
    if (await copyText(userId)) {
      setCopyState('copied');
      copyResetRef.current = setTimeout(() => setCopyState('idle'), 2000);
    } else setCopyState('failed');
  }

  async function copyOperation(operationId: string) {
    try { await navigator.clipboard.writeText(operationId); setOperationMessage('작업 번호를 복사했습니다.'); }
    catch { setOperationMessage('복사하지 못했습니다. 표시된 작업 번호를 선택해서 복사해주세요.'); }
  }

  async function checkOperation(operation: Wallet['activeOperations'][number]) {
    if (!operation.receipt || checkingRef.current || loading) return;
    checkingRef.current = true; setCheckingOperation(operation.operationId); setOperationMessage('');
    try {
      const response = await fetch(`/api/canvas/status?${new URLSearchParams({ receipt: operation.receipt })}`, { cache: 'no-store' });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof data?.error === 'string' ? data.error : '생성 상태를 확인하지 못했습니다.');
      if (!data || !['queued', 'running', 'succeeded', 'failed', 'unknown'].includes(data.state) || !Array.isArray(data.outputs)) throw new Error('생성 상태를 확인하지 못했습니다.');
      const updated = await readWallet(userId);
      setWallet(updated); setOperationMessage('생성 상태와 크레딧 잔액을 다시 확인했습니다.');
    } catch (error) {
      setOperationMessage(`${error instanceof Error ? error.message : '생성 상태를 확인하지 못했습니다.'} 기존 예약 정보는 그대로 표시합니다.`);
    } finally { checkingRef.current = false; setCheckingOperation(null); }
  }

  return <main className="credits-shell">
    <header className="credits-heading"><div className="credits-heading-top"><p className="credits-eyebrow">BOTTOPIA STUDIO</p><div className="credits-identity">
      <button type="button" className="credits-uuid-button" onClick={() => void copyId()} aria-label="회원 UUID 복사" title="UUID 복사" aria-describedby={copyState === 'failed' ? 'credits-uuid-error' : undefined}>UUID<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{copyState === 'copied' ? <path d="m5 12 4 4L19 6" /> : <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>}</svg></button>
      {copyState === 'copied' && <span className="credits-copy-feedback" role="status">복사됨</span>}
      {copyState === 'failed' && <div className="credits-copy-feedback is-error" id="credits-uuid-error" role="alert">복사 권한을 확인하거나 UUID를 직접 복사해주세요.<code>{userId}</code></div>}
    </div></div><h1>내 크레딧</h1><p>이미지와 영상을 만들 때 사용할 크레딧을 확인하세요.</p><nav className="credits-links" aria-label="크레딧 메뉴">
      {/* Document navigation applies the workspace isolation headers. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/#credits">스튜디오 계정</a>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/#board">캔버스로 ↗</a><Link href="/profile">내 프로필</Link>
      {wallet?.canManageCredits && <Link href="/admin/credits">크레딧 관리 ↗</Link>}
    </nav></header>
    <section className="credits-wallet" aria-label="크레딧 잔액" aria-busy={loading}>
      <div className="credits-section-heading"><h2>잔액</h2><button type="button" className="credits-text-button" disabled={loading || redeeming || Boolean(checkingOperation)} onClick={() => void refresh()}>새로 확인</button></div>
      {loading ? <p className="credits-status" role="status">크레딧을 불러오는 중…</p> : error ? <p className="credits-status is-error" role="alert">{error}</p> : wallet && <>
        <div className="credits-balances"><div className="credits-card"><span>사용 가능</span><strong>{number(wallet.availableCredits)} <small>C</small></strong></div><div className="credits-card"><span>생성 예약</span><strong>{number(wallet.reservedCredits)} <small>C</small></strong></div></div>
        <p className="credits-help">생성 중에는 필요한 크레딧을 예약합니다. 완료하면 사용이 확정되고, 실패가 확인되면 예약이 해제됩니다. 생성 대기·진행 한도는 4개입니다.</p>
      </>}
    </section>
    <CouponEntry wallet={wallet} blocked={loading || Boolean(checkingOperation)} onRefresh={refresh} onBusy={setRedeeming} />
    {!loading && wallet && wallet.activeOperations.length > 0 && <section className="credits-operations" aria-labelledby="credits-operations-title"><div className="credits-section-heading"><h2 id="credits-operations-title">진행 중인 생성</h2><span>{wallet.activeOperations.length} / 4</span></div><ul className="credits-operation-list">{wallet.activeOperations.map(operation => <li key={operation.operationId} aria-busy={checkingOperation === operation.operationId}><div className="credits-operation-heading"><strong>{operationNames[operation.state]}</strong><span>{number(operation.credits)} C 예약</span></div>{!operation.receipt && <p>접수 결과 확인이 필요합니다. 운영자에게 작업 번호를 전달해주세요.</p>}<div className="credits-operation-id"><code>{operation.operationId}</code><button type="button" onClick={() => void copyOperation(operation.operationId)}>작업 번호 복사</button>{operation.receipt && <button type="button" disabled={redeeming || Boolean(checkingOperation)} onClick={() => void checkOperation(operation)}>{checkingOperation === operation.operationId ? '확인 중…' : '상태 확인'}</button>}</div></li>)}</ul></section>}
    {!loading && operationMessage && <p className="credits-status" role="status">{operationMessage}</p>}
    {!loading && wallet && <section className="credits-history" aria-labelledby="credits-history-title"><div className="credits-section-heading"><h2 id="credits-history-title">최근 내역</h2></div>{wallet.recentTransactions.length === 0 ? <p className="credits-help">아직 크레딧 내역이 없습니다.</p> : <><p className="credits-help">예약은 확정 사용이 아닙니다. 같은 생성의 예약과 사용 내역은 따로 표시됩니다.</p><ol className="credits-ledger">{wallet.recentTransactions.map(transaction => <li key={transaction.id}><div><strong>{names[transaction.kind] ?? '크레딧 내역'} <span>{transaction.kind === 'grant' ? '+' : ''}{number(Math.abs(transaction.amount))} C</span></strong><time dateTime={transaction.createdAt}>{transactionTime(transaction.createdAt)}</time></div>{transaction.reason && <p>{transaction.reason}</p>}</li>)}</ol></>}</section>}
  </main>;
}
