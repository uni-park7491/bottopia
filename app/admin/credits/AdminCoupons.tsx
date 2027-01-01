'use client';

import { useState, useRef, useEffect, useCallback, type FormEvent } from 'react';
import { copyText } from '../../../lib/clipboard';
import { couponExpiration, kstDay, readCouponIntent, type CouponIntent } from './coupon-intent';

type Row = {
  id: string; suffix: string; amount: number; max_uses: number; uses: number;
  created_at: string; expires_at: string; revoked_at: string | null;
};
type Page = { coupons: Row[]; page: number; hasMore: boolean };
type Issued = { id: string; code: string };
const endpoint = '/api/admin/credits/coupons';
const number = (n: number) => n.toLocaleString('ko-KR');
const date = (value: string) => new Date(value).toLocaleString('ko-KR', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
});

export default function AdminCoupons({ actorId }: { actorId: string }) {
  const storageKey = 'bottopia:pending-coupon:' + actorId;
  const [records, setRecords] = useState<Page | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [issued, setIssued] = useState<Issued | null>(null);
  const [busy, setBusy] = useState(false);
  const [credits, setCredits] = useState('');
  const [limit, setLimit] = useState('1');
  const [end, setEnd] = useState('');
  const [now, setNow] = useState<number | null>(null);
  const [pending, setPending] = useState<CouponIntent | null>(null);
  const lock = useRef(false);
  const revision = useRef(0);

  const load = useCallback(async (page: number, signal?: AbortSignal) => {
    const seq = ++revision.current;
    setLoading(true);
    try {
      const response = await fetch(endpoint + '?page=' + page, {
        cache: 'no-store', signal, headers: { 'X-Boto-Member': actorId },
      });
      const data = await response.json();
      if (!response.ok || !Array.isArray(data?.coupons) || typeof data.hasMore !== 'boolean') throw new Error();
      if (signal?.aborted || seq !== revision.current) return;
      setRecords({ coupons: data.coupons, hasMore: data.hasMore, page });
      setError('');
      setNow(Date.now());
    } catch {
      if (!signal?.aborted && seq === revision.current) setError('쿠폰 현황을 가져오지 못했습니다. 다시 확인해 주세요.');
    } finally {
      if (!signal?.aborted && seq === revision.current) setLoading(false);
    }
  }, [actorId]);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      setNow(Date.now());
      try {
        const saved = readCouponIntent(sessionStorage.getItem(storageKey));
        if (saved) {
          setPending(saved); setCredits(String(saved.credits)); setLimit(String(saved.limit));
          setEnd(kstDay(Date.parse(saved.expiresAt)));
          setNotice('이전 발행 결과를 확인하지 못했습니다. 같은 요청으로 확인하면 중복 발행되지 않습니다.');
        }
      } catch { setNotice('이전 발행 요청을 불러오지 못했습니다. 발행 내역을 먼저 확인해 주세요.'); }
      void load(1, controller.signal);
    });
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => { controller.abort(); clearInterval(timer); };
  }, [load, storageKey]);

  function forgetPending() {
    setPending(null);
    try { sessionStorage.removeItem(storageKey); } catch { /* A stale request is safe to replay. */ }
  }

  function reset() {
    forgetPending();
    setIssued(null); setCredits(''); setLimit('1'); setEnd(''); setNotice('');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current || !now || !credits || !limit || !end || issued) return;
    let intent: CouponIntent;
    try {
      intent = pending ?? {
        credits: Number(credits), limit: Number(limit), expiresAt: couponExpiration(end), requestId: crypto.randomUUID(),
      };
      sessionStorage.setItem(storageKey, JSON.stringify(intent));
    } catch {
      setNotice('발행 요청을 보관할 수 없어 전송하지 않았습니다. 브라우저 저장 설정과 기한을 확인해 주세요.');
      return;
    }
    setPending(intent);
    await mutate('POST', intent);
  }

  async function mutate(method: 'POST' | 'PATCH', payload: CouponIntent | { id: string }) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setNotice('');
    try {
      const response = await fetch(endpoint, {
        method, headers: { 'Content-Type': 'application/json', 'X-Boto-Member': actorId },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        if (typeof data?.error !== 'string') throw new Error();
        if (method === 'POST' && response.status >= 400 && response.status < 500 && !pending) forgetPending();
        setNotice(data.error);
        return;
      }
      if (method === 'POST') {
        if (typeof data?.id !== 'string' || typeof data.code !== 'string' || !/^([0-9A-F]{4}-){5}[0-9A-F]{4}$/.test(data.code)) throw new Error();
        setIssued({ id: data.id, code: data.code });
        forgetPending();
        setNotice('쿠폰을 발행했습니다. 전체 코드는 지금만 볼 수 있습니다. 창을 닫기 전에 복사해 주세요.');
      } else {
        if (!('id' in payload) || data?.id !== payload.id || data?.revoked !== true) throw new Error();
        setNotice('쿠폰 사용을 중지했습니다. 이미 적립된 크레딧은 유지됩니다.');
        if (issued?.id === data.id) setIssued(null);
      }
    } catch {
      setNotice('처리 결과를 확인하지 못했습니다. 발행 내역을 확인하고 같은 요청으로 다시 시도해 주세요.');
    } finally {
      await load(method === 'POST' ? 1 : records?.page ?? 1);
      lock.current = false; setBusy(false);
    }
  }

  const total = Number(credits) * Number(limit);
  const locked = busy || !!issued || !!pending || !now;
  const page = records?.page ?? 1;
  return <section id="coupons" className="credits-card credits-coupon" aria-labelledby="coupons-title">
    <div className="credits-section-heading">
      <h2 id="coupons-title">쿠폰 발행</h2>
      <button type="button" disabled={busy || loading} onClick={() => void load(page)}>새로 확인</button>
    </div>
    <form className="credits-form coupon-issue" onSubmit={submit} aria-busy={busy}>
      <label>1인당 크레딧
        <input type="number" min="1" max="1000000" step="1" required placeholder="100" disabled={locked}
          value={credits} onChange={e => setCredits(e.target.value)} />
      </label>
      <label>사용 인원
        <input type="number" min="1" max="10000" step="1" required disabled={locked}
          value={limit} onChange={e => setLimit(e.target.value)} />
      </label>
      <label>사용 기한 · 한국 시간
        <input type="date" min={now ? kstDay(now) : undefined} max={now ? kstDay(now + 365 * 86400000) : undefined}
          required disabled={locked} value={end} onChange={e => setEnd(e.target.value)} />
      </label>
      <button disabled={busy || !now || !!issued || total < 1 || total > 1_000_000_000 || !end}
        className="credits-primary-button" type="submit">{pending ? '같은 요청으로 확인' : '쿠폰 발행'}</button>
    </form>
    <p className="credits-help">계정당 1회 · 선택한 날 23시 59분까지 · {total > 1_000_000_000 ? '총 발행 한도 10억 C를 초과합니다.'
      : total > 0 ? '최대 ' + number(total) + ' C 지급' : '인원과 지급액을 입력하면 총 지급량을 확인할 수 있습니다.'}</p>
    {issued && <div className="coupon-code">
      <code>{issued.code}</code>
      <button type="button" disabled={busy} onClick={async () => setNotice(await copyText(issued.code)
        ? '쿠폰 코드를 복사했습니다.' : '코드를 선택해 직접 복사해 주세요.')}>복사</button>
      <button type="button" disabled={busy} onClick={reset}>새 쿠폰</button>
    </div>}
    {notice && <p role="status" className="credits-status">{notice}</p>}
    {pending && !busy && <button type="button" onClick={() => {
      if (confirm('이전 요청 번호를 지울까요? 이미 발행된 쿠폰은 유지됩니다. 발행 내역을 먼저 확인해 주세요.')) reset();
    }}>이전 요청 닫기</button>}
    {error && <p className="credits-status is-error" role="alert">{error}</p>}
    {loading && <p className="credits-status" role="status">발행 내역을 확인하고 있습니다…</p>}
    {!error && records && now && <details className="coupon-records" open>
      <summary>발행 내역 · {page}페이지</summary>
      {records.coupons.length === 0 && <p>아직 발행한 쿠폰이 없습니다.</p>}
      <ol className="credits-ledger">{records.coupons.map(row => {
        const status = row.revoked_at ? '중지됨' : Date.parse(row.expires_at) <= now ? '만료'
          : row.uses >= row.max_uses ? '소진' : '사용 가능';
        return <li key={row.id}>
          <div><strong>•••• {row.suffix} · {number(row.amount)} C</strong><span>{status} · {date(row.expires_at)}까지</span></div>
          <div><span>{number(row.uses)} / {number(row.max_uses)}명 사용 · {number(row.uses * row.amount)} C 지급</span>
            {status === '사용 가능' && <button type="button" disabled={busy || loading} onClick={() => {
              if (confirm('끝자리 ' + row.suffix + ' 쿠폰의 추가 적립을 중지할까요? 되돌릴 수 없습니다.')) void mutate('PATCH', { id: row.id });
            }}>사용 중지</button>}
          </div>
          <time dateTime={row.created_at}>{date(row.created_at)} 발행</time>
        </li>;
      })}</ol>
      {(page > 1 || records.hasMore) && <div className="coupon-pages">
        <button type="button" disabled={busy || loading || page === 1} onClick={() => void load(page - 1)}>이전</button>
        <button type="button" disabled={busy || loading || !records.hasMore} onClick={() => void load(page + 1)}>다음</button>
      </div>}
    </details>}
  </section>;
}
