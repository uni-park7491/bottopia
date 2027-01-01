'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import AdminCoupons from './AdminCoupons';
import { validCreditBalance, type CreditMember } from '../../credits/types';
import { GrantIntentTracker, grantDefinitelyRejected, readStoredGrant, serializeGrant, validGrantInput, type GrantIntent, type GrantInput } from './grant-intent';

const number = (value: number) => value.toLocaleString('ko-KR');
const unavailable = '요청을 마치지 못했습니다. 잠시 후 다시 확인해주세요.';

export default function AdminCredits({ actorId }: { actorId: string }) {
  const storageKey = `bottopia:pending-credit-grant:${actorId}`;
  const tracker = useRef(new GrantIntentTracker());
  const busyRef = useRef(false);
  const [restoring, setRestoring] = useState(true);
  const [storageError, setStorageError] = useState('');
  const [query, setQuery] = useState('');
  const [member, setMember] = useState<CreditMember | null>(null);
  const [credits, setCredits] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<'lookup' | 'grant' | null>(null);
  const [lookupMessage, setLookupMessage] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState<GrantIntent | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const [receipt, setReceipt] = useState<{ id: string; userId: string; credits: number; balance: number; replayed: boolean } | null>(null);

  const showPending = useCallback((intent: GrantIntent) => {
    tracker.current.restore(intent);
    setPending(intent); setUncertain(true); setMember(null);
    setQuery(intent.input.userId); setCredits(String(intent.input.credits)); setReason(intent.input.reason);
    setMessage('이전 지급 결과를 아직 확인하지 못했습니다. 같은 요청으로 다시 확인하면 중복 지급되지 않습니다.');
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => readStoredGrant(localStorage.getItem(storageKey))).then(intent => {
      if (active && intent) showPending(intent);
    }).catch(error => {
      if (active) setStorageError(error instanceof Error ? error.message : '이 브라우저에서 지급 요청을 보관할 수 없습니다.');
    }).finally(() => { if (active) setRestoring(false); });
    return () => { active = false; };
  }, [showPending, storageKey]);

  const locked = restoring || Boolean(storageError) || Boolean(busy) || uncertain;

  function startEditing() {
    tracker.current.beginNewInput();
    setReceipt(null); setMessage('');
  }

  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyRef.current || locked || !query.trim()) return;
    busyRef.current = true; setBusy('lookup'); setLookupMessage(''); setMember(null); setReceipt(null); setMessage('');
    try {
      const response = await fetch(`/api/admin/credits/members?${new URLSearchParams({ query: query.trim() })}`, { cache: 'no-store' });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof data?.error === 'string' ? data.error : unavailable);
      if (!Array.isArray(data?.members)) throw new Error(unavailable);
      if (data.members.length === 0) { setLookupMessage('일치하는 회원이 없습니다. 회원 ID나 @아이디를 다시 확인해주세요.'); return; }
      if (data.members.length !== 1) throw new Error('한 명의 회원을 확인할 수 있도록 회원 ID를 입력해주세요.');
      const next = data.members[0];
      if (typeof next?.id !== 'string' || typeof next?.handle !== 'string' || typeof next?.displayName !== 'string' || !validCreditBalance(next.availableCredits) || !validCreditBalance(next.reservedCredits)) throw new Error(unavailable);
      setMember(next);
    } catch (error) { setLookupMessage(error instanceof Error ? error.message : unavailable); }
    finally { busyRef.current = false; setBusy(null); }
  }

  function removePending(requestId: string) {
    try {
      const stored = readStoredGrant(localStorage.getItem(storageKey));
      if (stored?.requestId === requestId) localStorage.removeItem(storageKey);
    } catch { /* An old pending record remains safely replayable if removal is blocked. */ }
  }

  async function grant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyRef.current || restoring || storageError || (!member && !pending)) return;
    const hadPriorUncertainty = uncertain || Boolean(pending);
    const input: GrantInput = pending?.input ?? { userId: member!.id, credits: Number(credits), reason: reason.trim() };
    if (!validGrantInput(input)) { setMessage('1~1,000,000 사이의 정수 크레딧과 200자 이내 지급 사유를 입력해주세요.'); return; }
    let intent: GrantIntent;
    try {
      intent = tracker.current.prepare(input, () => crypto.randomUUID());
      const stored = readStoredGrant(localStorage.getItem(storageKey));
      if (stored && stored.requestId !== intent.requestId) { showPending(stored); return; }
      localStorage.setItem(storageKey, serializeGrant(intent));
    } catch {
      setStorageError('이 브라우저에서 지급 요청을 안전하게 보관하지 못해 전송을 중단했습니다. 페이지를 다시 확인해주세요.');
      return;
    }
    busyRef.current = true; setBusy('grant'); setPending(intent); setMessage(''); setReceipt(null);
    try {
      const response = await fetch('/api/admin/credits/grants', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...intent.input, requestId: intent.requestId }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        // An explicit validation/auth rejection has not granted credits. Any
        // ambiguous response keeps the exact intent locked for safe replay.
        if (grantDefinitelyRejected(response.status, data, hadPriorUncertainty)) {
          tracker.current.reject(intent.requestId); removePending(intent.requestId);
          setPending(null); setUncertain(false); setMessage(data.error);
          return;
        }
        if (typeof data?.error === 'string') {
          setUncertain(true); setMessage(`${data.error} 이전 지급 결과는 아직 미확인이므로 같은 요청 번호를 유지합니다.`);
          return;
        }
        throw new Error();
      }
      if ((typeof data?.grant?.id !== 'string' && typeof data?.grant?.id !== 'number') || !String(data.grant.id).trim() || !validCreditBalance(data?.wallet?.availableCredits) || !validCreditBalance(data?.wallet?.reservedCredits)) throw new Error();
      tracker.current.confirm(intent.requestId); removePending(intent.requestId);
      setPending(null); setUncertain(false); setCredits(''); setReason('');
      setMember(current => current?.id === intent.input.userId ? { ...current, ...data.wallet } : current);
      setReceipt({ id: String(data.grant.id), userId: intent.input.userId, credits: intent.input.credits, balance: data.wallet.availableCredits, replayed: data.replayed === true });
    } catch {
      setUncertain(true);
      setMessage('지급 결과를 아직 확인하지 못했습니다. 같은 요청으로 다시 확인하면 중복 지급되지 않습니다.');
    } finally { busyRef.current = false; setBusy(null); }
  }

  return <main className="credits-shell">
    <header className="credits-heading"><p className="credits-eyebrow">BOTTOPIA STUDIO · 관리자</p><h1>크레딧 관리</h1>
      <p>쿠폰을 발행하거나 회원을 찾아 직접 지급하세요. 적립 내역은 회원 지갑에 기록됩니다.</p>
      <nav className="credits-links" aria-label="관리 메뉴">
        {/* The Studio root is a standalone HTML route. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/#credits">스튜디오 계정</a>
        <Link href="/credits">내 크레딧</Link><Link href="/admin/settlement">정산 내역</Link>
        <a href="#direct-grant">회원 직접 지급</a><Link href="/profile">내 프로필</Link>
      </nav>
    </header>
    <AdminCoupons actorId={actorId} />
    {restoring && <p className="credits-status" role="status">이전 지급 요청을 확인하는 중…</p>}
    {storageError && <div className="credits-receipt" role="alert"><p>{storageError}</p><button type="button" onClick={() => window.location.reload()}>페이지 다시 확인</button></div>}
    <div className="credits-admin-grid" id="direct-grant">
      <section className="credits-card" aria-labelledby="credit-member-title"><h2 id="credit-member-title">1. 회원 확인</h2><form className="credits-form" onSubmit={lookup} aria-busy={busy === 'lookup'}><label>회원 ID 또는 @아이디<input name="member" required maxLength={64} autoComplete="off" spellCheck={false} value={query} disabled={locked} onChange={event => { startEditing(); setQuery(event.target.value); setMember(null); setLookupMessage(''); }} placeholder="UUID 또는 @creator" /><small>로그인 이메일 대신 회원 ID나 공개 아이디로 확인합니다.</small></label><button type="submit" disabled={locked || !query.trim()}>{busy === 'lookup' ? '확인 중…' : '회원 확인'}</button></form>{lookupMessage && <p className="credits-status" role="status">{lookupMessage}</p>}
        {member && <div className="credits-recipient"><h3>{member.displayName}</h3><p>@{member.handle}</p><dl><div><dt>회원 ID</dt><dd><code>{member.id}</code></dd></div><div><dt>사용 가능 / 생성 예약</dt><dd>{number(member.availableCredits)} C / {number(member.reservedCredits)} C</dd></div></dl></div>}
        {uncertain && pending && <div className="credits-recipient"><h3>이전 지급 요청</h3><dl><div><dt>지급 대상 회원 ID</dt><dd><code>{pending.input.userId}</code></dd></div><div><dt>요청 ID</dt><dd><code>{pending.requestId}</code></dd></div></dl></div>}
      </section>
      <section className="credits-card" aria-labelledby="credit-grant-title"><h2 id="credit-grant-title">2. 크레딧 지급</h2><form className="credits-form" onSubmit={grant} aria-busy={busy === 'grant'}><label>지급 크레딧<input name="credits" type="number" min={1} max={1_000_000} step={1} required value={credits} disabled={locked || !member} onChange={event => { startEditing(); setCredits(event.target.value); }} placeholder="예: 100" /><small>1~1,000,000 C까지 정수로 지급할 수 있습니다.</small></label><label>지급 사유<textarea name="reason" required maxLength={200} rows={3} value={reason} disabled={locked || !member} onChange={event => { startEditing(); setReason(event.target.value); }} placeholder="예: 테스트 생성 크레딧" /><small>회원에게 표시되는 사유입니다. 최대 200자.</small></label><button className="credits-primary-button" type="submit" disabled={restoring || Boolean(storageError) || Boolean(busy) || (!member && !pending) || (!uncertain && (!credits || !reason.trim()))}>{busy === 'grant' ? '지급 결과 확인 중…' : uncertain ? '같은 요청으로 다시 확인' : `${validCreditBalance(Number(credits)) && Number(credits) > 0 ? `${number(Number(credits))} C ` : ''}지급`}</button></form>{!member && !pending && <p className="credits-help">먼저 회원을 확인해주세요.</p>}{message && <p className={`credits-status${uncertain ? ' is-error' : ''}`} role={uncertain ? 'alert' : 'status'}>{message}</p>}
      </section>
    </div>
    {receipt && <section className="credits-receipt" role="status"><strong>{receipt.replayed ? '이미 처리된 요청입니다. 중복 지급은 없었습니다.' : `${number(receipt.credits)} C를 지급했습니다.`}</strong><p>회원 ID: <code>{receipt.userId}</code></p><p>지급 후 사용 가능 잔액: {number(receipt.balance)} C</p><p>지급 기록: <code>{receipt.id}</code></p></section>}
  </main>;
}
