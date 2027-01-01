'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  amountKeys, amountLabels, economics, initialAmounts, kstDay, maxAmount, pendingLabels, statusLabels, summarize,
  type Amounts, type Entry, type Order, type Period, type Report, type Save,
} from '../../../lib/settlement/model';
import styles from './settlement.module.css';

const endpoint = '/api/admin/settlement';
const count = (n: number) => n.toLocaleString('ko-KR');
const won = (n: number) => count(n) + '원';
const percent = (n: number | null) => n === null ? '산출 불가' : n.toLocaleString('ko-KR', { maximumFractionDigits: 2 }) + '%';
const at = (value: string) => new Date(value).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
const rangeUrl = (range: Period) => endpoint + '?' + new URLSearchParams(range);
const filters = { all: '전체', open: '미수금', draft: '초안', verified: '증빙 확인', void: '취소' } as const;

function Metrics({ values }: { values: [string, string][] }) {
  return <dl className={styles.metrics}>
    {values.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>;
}

function Credits({ report }: { report: Report }) {
  const { flow, balances, pending } = report;
  return <section className={styles.panel}>
    <h2>크레딧 원장</h2>
    <p>선택한 기간의 원장 기록입니다. 쿠폰은 실제 등록분만 집계하며 크레딧을 원화 매출로 환산하지 않습니다.</p>
    <Metrics values={[
      ['운영자 지급', count(flow.grants) + ' C'], ['쿠폰 적립', count(flow.coupons) + ' C'],
      ['생성 예약', count(flow.reservations) + ' C'], ['사용 확정', count(flow.spent) + ' C'],
      ['예약 반환', count(flow.returned) + ' C'],
    ]} />
    <p>기간 중 종료된 생성 작업의 공급자 원가 기록은 {count(flow.known_costs)}건
      {flow.known_costs > 0 && ' · 합계 US$' + (flow.cost_microusd / 1000000).toFixed(6)}입니다.
      미확인 {count(flow.missing_costs)}건은 합계에서 제외했습니다. 주문 원가에는 자동 반영되지 않습니다.</p>
    <h3>현재 전체 지갑 · 기간과 무관</h3>
    <p>사용 가능 <strong>{count(balances.available)} C</strong> · 예약 중 <strong>{count(balances.reserved)} C</strong> · 진행 및 보류 {pending.length}건</p>
    {pending.map(item => <div key={item.id} className={styles.record}>
      <div><strong>{pendingLabels[item.state]} · {count(item.credits)} C</strong><span>{item.provider} / {item.model}</span></div>
      <div><span>{at(item.created_at)}</span><code>{item.id}</code></div>
    </div>)}
    {pending.length > 0 && <p>생성 보류건은 조회 전용입니다. 공급자 결과가 확인될 때까지 예약 상태를 유지합니다.</p>}
  </section>;
}

function OrderEditor({ order, day, close, saved }: {
  order: Order | null; day: string; close: () => void; saved: (entry: Entry) => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const intent = useRef<Save | null>(null);
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState<Entry['status']>(order?.status ?? 'draft');
  const [target, setTarget] = useState('30');
  const [notes, setNotes] = useState(order?.evidence ?? '');
  const [fields, setFields] = useState(() => initialAmounts(order));
  const voiding = status === 'void';
  const values = Object.fromEntries(amountKeys.map(k => [k, voiding && order ? order[k] :
    k === 'received' && status === 'draft' ? 0 : /^\d{1,12}$/.test(fields[k]) ? Number(fields[k]) : NaN])) as Amounts;
  const valid = amountKeys.every(k => Number.isSafeInteger(values[k]) && values[k] <= maxAmount) && values.received <= values.fee;
  const calc = economics(values);
  const goal = /^\d{1,2}$/.test(target) ? Math.ceil(calc.costs * 100 / (100 - Number(target))) : null;

  useEffect(() => {
    form.current?.scrollIntoView({ block: 'start' });
    form.current?.querySelector<HTMLInputElement>('input:not([readonly]):not(:disabled)')?.focus({ preventScroll: true });
  }, []);

  function changeStatus(next: Entry['status']) {
    if ((next === 'void') !== voiding) setNotes(next === 'void' ? '' : order?.evidence ?? '');
    setStatus(next);
    setError('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    setError('');
    const fd = new FormData(event.currentTarget);
    const item: Entry = {
      ...values, status,
      order_ref: order?.order_ref ?? String(fd.get('ref')).trim().toUpperCase(),
      day: voiding && order ? order.day : String(fd.get('day')),
      label: voiding && order ? order.label : String(fd.get('label')).trim(),
      evidence: notes.trim(),
    };
    if (!valid) { setError('금액은 원 단위 정수로 입력하고 입금 누계가 수수료를 넘지 않는지 확인해 주세요.'); return; }
    if (status !== 'draft' && Array.from(item.evidence).length < 4) { setError('증빙 또는 취소 사유를 4자 이상 입력해 주세요.'); return; }
    if (status === 'verified' && item.day > kstDay()) { setError('미래 날짜는 초안으로만 저장할 수 있습니다.'); return; }
    if (status === 'verified' && !window.confirm(item.order_ref + ' · 수수료 ' + won(item.fee) + ' · 입금 누계 ' + won(item.received) +
      ' · 직접비 ' + won(calc.costs) + '\n증빙과 대조한 금액을 정산에 반영할까요?')) return;
    if (voiding && !window.confirm(item.order_ref + ' 주문을 집계에서 제외할까요? 취소 기록은 남고 이 주문번호는 다시 사용할 수 없습니다.')) return;
    submitting.current = true;
    setBusy(true);
    try {
      if (!intent.current || JSON.stringify(intent.current.entry) !== JSON.stringify(item)) {
        intent.current = { requestId: crypto.randomUUID(), expectedRevision: order?.revision ?? 0, entry: item };
      }
      const result = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(intent.current),
      });
      const data = await result.json();
      if (!result.ok && typeof data?.error === 'string') { setError(data.error); return; }
      if (!result.ok || data?.revision !== intent.current.expectedRevision + 1) throw new Error();
      saved(item);
    } catch {
      setError('저장 결과를 확인할 수 없습니다. 내용을 유지한 채 다시 저장하면 같은 요청으로 확인합니다.');
    } finally { submitting.current = false; setBusy(false); }
  }

  return <form ref={form} className={styles.panel} onSubmit={submit} autoComplete="off">
    <h2>{order ? '주문 정산 수정 · v' + order.revision : '주문 정산 등록'}</h2>
    <p>직접 확인한 금액을 원 단위로 입력하세요. 해당 비용이 없으면 0을 넣어 주세요. 주문번호는 저장 후 고정됩니다.</p>
    <fieldset disabled={busy} className={styles.inputs}>
      <label>주문번호<input name="ref" defaultValue={order?.order_ref} readOnly={Boolean(order)} required
        pattern="[A-Za-z0-9][A-Za-z0-9._\x2F\x2D]{0,47}" maxLength={48} title="영문, 숫자, 마침표, 밑줄, 슬래시, 하이픈만 사용" placeholder="영문 또는 숫자로 시작" /></label>
      <label>정산일 (한국시간)<input name="day" type="date" required min="2000-01-01" max="2099-12-31"
        defaultValue={order?.day ?? day} disabled={voiding} /></label>
      <label>주문명<input name="label" required maxLength={80} defaultValue={order?.label} disabled={voiding} placeholder="매장 또는 캠페인명" /></label>
      <label>상태<select value={status} onChange={e => changeStatus(e.target.value as Entry['status'])}>
        {order?.status !== 'verified' && <option value="draft">초안 · 집계 제외</option>}
        <option value="verified">증빙 확인 · 집계 포함</option>
        {order && <option value="void">취소 · 재사용 불가</option>}
      </select></label>
      {!voiding && amountKeys.map(key => <label key={key}>{amountLabels[key]} (원)
        <input inputMode="numeric" pattern="[0-9]{1,12}" maxLength={12} required
          disabled={key === 'received' && status === 'draft'} value={key === 'received' && status === 'draft' ? '0' : fields[key]}
          onFocus={event => { if (event.currentTarget.value === '0') event.currentTarget.select(); }}
          onChange={event => setFields({ ...fields, [key]: event.target.value })} />
      </label>)}
      <label className={styles.wide}>{voiding ? '취소 사유' : '증빙 메모'}{status === 'draft' ? ' (선택)' : ' (필수)'}
        <input value={notes} maxLength={200} required={status !== 'draft'} onChange={e => setNotes(e.target.value)}
          placeholder="증빙 문서 번호와 확인 내용 · 개인정보 제외" /></label>
    </fieldset>
    {!voiding && <>
      <p>비용이 없는 항목은 0원으로 두세요. 매체비는 광고주가 직접 부담합니다. 유료 제작과 무료 시안, 쿠폰의 실제 원가는 중복 없이 구분하세요. 초안에서는 입금 누계를 기록하지 않습니다.</p>
      {valid && <Metrics values={[
        ['직접비', won(calc.costs)], ['손익', won(calc.profit)], ['마진율', percent(calc.margin)],
        [status === 'draft' ? '광고주 예상 부담' : '미수금', won(status === 'draft' ? values.fee + values.media : calc.outstanding)],
      ]} />}
      <div className={styles.actions}>
        <label>목표 마진율 (%) · 계산용<input inputMode="numeric" maxLength={2} value={target} onChange={e => setTarget(e.target.value)} placeholder="0~99" /></label>
        <output>{valid && goal !== null ? '최소 수수료 ' + won(goal) : '금액과 목표 마진율을 입력하면 최소 수수료를 계산합니다.'}</output>
      </div>
    </>}
    {error && <p className={styles.alert} role="alert">{error}</p>}
    <div className={styles.actions}>
      <button className={styles.primary} type="submit" disabled={busy}>{busy ? '저장 중…' : statusLabels[status] + ' 저장'}</button>
      <button type="button" disabled={busy} onClick={close}>닫기</button>
    </div>
  </form>;
}

export default function Settlement({ today }: { today: string }) {
  const [range, setRange] = useState<Period>({ from: today.slice(0, 8) + '01', to: today });
  const [report, setReport] = useState<Report | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [edit, setEdit] = useState<Order | 'new' | null>(null);
  const [filter, setFilter] = useState<keyof typeof filters>('all');
  const totals = report && summarize(report.orders);
  const orders = report?.orders.filter(o => filter === 'all' || (filter === 'open'
    ? o.status === 'verified' && o.received < o.fee : o.status === filter));
  const loading = !report && !error;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(rangeUrl(range), { cache: 'no-store', signal: controller.signal });
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (response.ok && Array.isArray(data?.orders)) setReport(data);
        else setError(data?.error ?? '정산을 조회하지 못했습니다.');
      } catch {
        if (!controller.signal.aborted) setError('정산을 조회하지 못했습니다. 연결 상태를 확인한 뒤 다시 시도해 주세요.');
      }
    }
    void load();
    return () => controller.abort();
  }, [range]);

  function reload(next: Period, note = '') {
    setError(''); setReport(null); setMessage(note); setRange(next);
  }

  function afterSave(item: Entry) {
    setEdit(null); setFilter('all');
    const outside = item.day < range.from || item.day > range.to;
    reload(outside ? { from: item.day, to: item.day } : { ...range },
      item.order_ref + ' · ' + statusLabels[item.status] + ' 기록을 저장했습니다.' + (outside ? ' 해당 정산일로 이동했습니다.' : ''));
  }

  return <main className={styles.shell}>
    <header className={styles.header}>
      <div><small>BOTTOPIA STUDIO · 관리자</small><h1>운영 정산</h1></div>
      <Link href="/admin/credits">크레딧 관리 ↗</Link>
    </header>
    <p>광고 운영 주문의 손익과 크레딧 사용을 확인합니다. 기록을 저장해도 결제, 송금, 광고 집행은 실행되지 않습니다.</p>
    <form key={range.from + range.to} className={styles.actions} onSubmit={e => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      reload({ from: String(form.get('from')), to: String(form.get('to')) });
    }}>
      <label>시작일 (한국시간)<input type="date" name="from" required defaultValue={range.from} min="2000-01-01" max="2099-12-31" disabled={Boolean(edit)} /></label>
      <label>종료일<input type="date" name="to" required defaultValue={range.to} min="2000-01-01" max="2099-12-31" disabled={Boolean(edit)} /></label>
      <button disabled={loading || Boolean(edit)}>{loading ? '조회 중…' : '조회'}</button>
      {report && totals && totals.verified > 0 && <a href={rangeUrl(range) + '&format=csv'} download>기간 내 증빙 확인 주문 CSV ↓</a>}
    </form>
    {message && <p role="status">{message}</p>}
    {error && <p className={styles.alert} role="alert">{error}</p>}
    {report && totals && <>
      <section className={styles.panel}>
        <div className={styles.header}><h2>{range.from} ~ {range.to}</h2>
          <button className={styles.primary} type="button" disabled={Boolean(edit)} onClick={() => setEdit('new')}>+ 주문 등록</button></div>
        <p>증빙 확인 {totals.verified}건 · 미수 {totals.open}건 · 초안 {totals.drafts}건 · {at(report.asOf)} 기준</p>
        <Metrics values={[
          ['수수료', won(totals.fee)], ['직접비', won(totals.costs)], ['손익', won(totals.profit)], ['마진율', percent(totals.margin)],
          ['입금 누계', won(totals.received)], ['미수금', won(totals.outstanding)], ['광고주 매체비', won(totals.media)],
        ]} />
        <p>정산일이 기간 안에 있는 증빙 확인 주문만 합산합니다. 입금 누계는 해당 주문의 현재 수납액입니다. 손익은 수수료에서 직접비를 뺀 금액이며 광고주 매체비는 제외합니다.</p>
      </section>
      {edit && <OrderEditor order={edit === 'new' ? null : edit} day={today} close={() => setEdit(null)} saved={afterSave} />}
      <section className={styles.panel}>
        <div className={styles.header}><h2>주문 내역</h2>
          <select aria-label="주문 상태 필터" value={filter} onChange={e => setFilter(e.target.value as keyof typeof filters)}>
            {Object.entries(filters).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select>
        </div>
        {!orders?.length && <p>조건에 맞는 주문이 없습니다.</p>}
        {orders?.map(o => <div key={o.order_ref} className={styles.record}>
          <div><strong>{o.label}</strong><span>{o.day} · {o.order_ref} · v{o.revision}</span></div>
          <div><strong>{statusLabels[o.status]}</strong>
            <span>{o.status === 'void' ? o.evidence : '수수료 ' + won(o.fee) + ' · 손익 ' + won(economics(o).profit)}</span></div>
          {o.status === 'verified' && <span>미수금 {won(o.fee - o.received)}</span>}
          {o.status !== 'void' && <button type="button" disabled={Boolean(edit)} onClick={() => setEdit(o)}>확인·수정</button>}
        </div>)}
      </section>
      <Credits report={report} />
    </>}
  </main>;
}
