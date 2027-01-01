'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { validCreditBalance, type CreditWallet } from './types';

type Usage = { credits: number; generations: number };
const number = (n: number) => n.toLocaleString('ko-KR');
const endpoint = '/api/credits/coupons';

export default function CouponEntry({ wallet, blocked, onRefresh, onBusy }: {
  wallet: CreditWallet | null;
  blocked: boolean;
  onRefresh: () => Promise<void>;
  onBusy: (value: boolean) => void;
}) {
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [usage, setUsage] = useState<Usage | null>(null);
  const pending = useRef(false);

  useEffect(() => {
    if (!wallet) return;
    const controller = new AbortController();
    fetch(endpoint, {
      cache: 'no-store', signal: controller.signal, headers: { 'X-Boto-Member': wallet.userId },
    }).then(async response => {
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!validCreditBalance(data?.credits) || !validCreditBalance(data?.generations)) throw new Error();
      if (!controller.signal.aborted) setUsage(data);
    }).catch(() => { if (!controller.signal.aborted) setUsage(null); });
    return () => controller.abort();
  }, [wallet]);

  async function redeem(event: FormEvent) {
    event.preventDefault();
    if (blocked || !wallet || pending.current || !code.trim()) return;
    pending.current = true;
    setBusy(true); onBusy(true); setMessage(''); setFailed(false);
    try {
      const response = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Boto-Member': wallet.userId },
        body: JSON.stringify({ code }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !validCreditBalance(data?.credits) || !data.credits || typeof data.replayed !== 'boolean') {
        setFailed(true);
        setMessage(typeof data?.error === 'string' ? data.error : '적립 결과를 확인하지 못했습니다. 같은 코드로 다시 시도해 주세요.');
        return;
      }
      setMessage(data.replayed ? '이미 이 계정에 적립한 쿠폰입니다.' : number(data.credits) + ' C를 적립했습니다.');
      setCode('');
      await onRefresh();
    } catch {
      setFailed(true);
      setMessage('적립 결과를 확인하지 못했습니다. 같은 코드로 다시 시도해 주세요.');
    } finally {
      pending.current = false;
      setBusy(false); onBusy(false);
    }
  }

  return <section id="coupon" className="credits-card credits-coupon" aria-labelledby="coupon-title">
    <div className="credits-section-heading">
      <h2 id="coupon-title">쿠폰 등록</h2>
      {wallet && usage && <span className="coupon-usage">이번 달 생성 {number(usage.generations)}건 · {number(usage.credits)} C 사용</span>}
    </div>
    <form className="credits-form coupon-entry" onSubmit={redeem} aria-busy={busy}>
      <input aria-label="쿠폰 코드" aria-describedby="coupon-help" placeholder="쿠폰 코드 24자리" autoComplete="off"
        autoCapitalize="characters" spellCheck={false} required maxLength={64} disabled={busy} value={code}
        onChange={event => { setCode(event.target.value); setMessage(''); }} />
      <button type="submit" className="credits-primary-button" disabled={blocked || !wallet || busy || !code.trim()}>
        {busy ? '확인 중…' : '적립하기'}
      </button>
    </form>
    <p className="credits-help" id="coupon-help">같은 쿠폰은 계정당 한 번만 등록할 수 있습니다. 하이픈은 생략해도 됩니다.</p>
    {message && <p className={'credits-status' + (failed ? ' is-error' : '')} role={failed ? 'alert' : 'status'}>{message}</p>}
  </section>;
}
