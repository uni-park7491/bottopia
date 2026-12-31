'use client';

import { useState } from 'react';
import type { Locale } from '../i18n';
import css from './LocalCalculator.module.css';

const initial = { margin: '50000', seats: '5', fee: '110000', budget: '0', wait: '0', rate: '80', repeat: '' };
const color = { ...initial, seats: '18', fee: '330000', budget: '70000' };
const presets = [initial, { ...color, margin: '20000' }, color];
type Field = keyof typeof initial;
const basic: Field[] = ['margin', 'seats', 'fee', 'budget'];
const advanced: Field[] = ['wait', 'rate', 'repeat'];
const fields = [...basic, ...advanced];
const fmt = (n: number) => n.toLocaleString('en-US');

function parse(raw: string) {
  const text = raw.normalize('NFKC').trim();
  return /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(text) ? Number(text.replace(/,/g, '')) : NaN;
}

function Icon({ path }: { path: string }) {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={path}/></svg>;
}

export default function LocalCalculator({ locale }: { locale: Locale }) {
  const [values, setValues] = useState(initial);
  const [focus, setFocus] = useState<Field>();
  const t = (ko: string, en: string, zh: string, ja: string) => ({ ko, en, zh, ja })[locale];
  const labels = {
    margin: t('한 명당 남는 금액', 'Margin per visit', '单次到店利润', '1人当たりの利益'),
    seats: t('남은 예약 자리', 'Open slots', '剩余预约名额', '空き枠'),
    fee: t('제작·관리비', 'Production & fees', '制作及管理费', '制作・管理費'),
    budget: t('광고 예산 · 7일 총액', '7-day ad budget', '7天广告总预算', '7日間の広告予算'),
    wait: t('대기에서 배정한 자리', 'Waitlist slots used', '已分配给候补', 'キャンセル待ち分'),
    rate: t('예약 후 결제율', 'Bookings paid', '预约付款率', '予約後の決済率'),
    repeat: t('한 번 더 올 비율', 'Repeat visits', '复访率', '再来店率'),
  };
  const number = (key: Field) => parse(values[key]);
  const unit = (key: Field) => key === 'repeat' || key === 'rate' ? '%' : key === 'seats' || key === 'wait' ? t('개', 'slots', '个', '枠') : t('원', '₩', '₩', '₩');
  const money = (n: number) => locale === 'ko' ? fmt(n) + '원' : '₩' + fmt(n);
  const minimum = (key: Field) => key === 'rate' || key === 'margin' ? 1 : 0;
  function maximum(key: Field) {
    if (key === 'repeat' || key === 'rate') return 100;
    if (key === 'seats') return 999;
    if (key === 'wait') return number('seats') <= 999 ? number('seats') : 999;
    return 99999999;
  }
  const invalid = (key: Field) => !(key === 'repeat' && !values.repeat) && !(number(key) >= minimum(key) && number(key) <= maximum(key));
  const error = fields.find(invalid);
  const optional = t('선택', 'Optional', '选填', '任意');
  function input(key: Field) {
    const value = values[key];
    return <label key={key}>{labels[key]}
      <span className={css.box}>
        <input inputMode="numeric" autoComplete="off" aria-invalid={invalid(key)} placeholder={key === 'repeat' ? optional : ''}
          value={focus === key || invalid(key) || !value ? value : fmt(number(key))}
          onFocus={() => setFocus(key)} onBlur={() => setFocus(undefined)}
          onChange={e => setValues({ ...values, [key]: e.target.value })}/>
        {unit(key)}
      </span>
    </label>;
  }

  const margin = number('margin');
  const budget = number('budget');
  const total = number('fee') + budget;
  const left = number('seats') - number('wait');
  const rate = number('rate');
  const need = Math.ceil(total / margin);
  const target = Math.ceil(need * 100 / rate);
  const hold = !left || target > left;
  const badge = !left ? t('추가 모집 보류', 'No open slots', '暂无空位', '空き枠なし') :
    hold ? t('집행 보류', 'Hold spend', '暂缓投放', '出稿を保留') :
    budget ? t('소액 검토', 'Test a small budget', '考虑小额测试', '少額で検討') : t('무료 채널부터', 'Start organically', '先用免费渠道', '無料媒体から');
  const title = t('14일 기준 · 손익분기', '14-day break-even', '14天 · 盈亏平衡', '14日間の損益分岐点');
  const cost = money(total);
  const gap = money(total - left * margin);
  const summary = !total ? t('추가 비용이 없어 더 필요한 결제도 없어요.', 'No extra cost to cover.', '无需回收额外费用。', '追加費用はありません。') :
    need > left ? t(`남은 자리를 다 채워도 ${gap}이 부족해요. 제작비나 예산을 낮춰 보세요.`, `Even at capacity you’re ${gap} short. Reduce costs or spend.`, `即使满员仍差${gap}。请降低成本或预算。`, `満席でも${gap}不足します。費用や予算を見直してください。`) :
    t(`총 ${cost}을 회수하려면 ${fmt(need)}명이 추가로 방문해 결제해야 해요. 결제율 ${rate}%라면 예약은 `, `Covering ${cost} takes ${fmt(need)} extra paid visits. If ${rate}% of bookings pay, plan for `, `要收回${cost}，还需${fmt(need)}人到店付款。按${rate}%的付款率，需要`, `${cost}の回収には追加で${fmt(need)}人の決済が必要です。決済率${rate}%なら予約は`);
  const bookings = total && need <= left ? fmt(target) + t('건', ' bookings', '个预约', '件') : '';
  const end = bookings ? t('이 필요해요.', '.', '。', '必要です。') + (hold ? t(' 지금은 자리가 부족해요.', ' Not enough slots.', '目前空位不足。', '空き枠が足りません。') : '') : '';
  const repeat = number('repeat');
  const extra = money(Math.round(Math.min(left, need) * margin * repeat / 100));
  const note = values.repeat && need && left ? t(
    `${Math.min(left, need)}명 중 ${repeat}%가 한 번 더 오면 약 ${extra}이 추가로 남아요. 위 계산에서는 제외했어요.`,
    `If ${repeat}% of ${Math.min(left, need)} customers return once, that adds about ${extra}. Excluded above.`,
    `若${Math.min(left, need)}人中有${repeat}%复访一次，可增加约${extra}，未计入上方结果。`,
    `${Math.min(left, need)}人のうち${repeat}%がもう一度来店すると、約${extra}の追加利益。上記計算には含みません。`) : '';
  const assumptions = t('14일간 같은 시술을 받을 수 있는 빈자리만 세세요. 한 명당 남는 금액은 할인·재료비·결제 수수료를 뺀 값입니다. 대기 배정분은 자동으로 차감해요.', 'Count openings for one service over 14 days. Deduct discounts, materials and payment fees from each sale. Waitlist allocations are subtracted automatically.', '只计算14天内同一服务的空位。请先扣除折扣、材料费及手续费。已分配的候补名额会自动扣除。', '14日間の同じ施術の空き枠を入力してください。割引・材料費・決済手数料を差し引いた利益で計算します。キャンセル待ち分は自動で引きます。');
  function download() {
    const lines = [title, ...fields.map(key => labels[key] + '  ' + (values[key] ? fmt(number(key)) + ' ' + unit(key) : '—')), badge, summary + bookings + end, note, assumptions];
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['\uFEFF' + lines.join('\n')], {type: 'text/plain;charset=utf-8'}));
    link.download = 'Bottopia-break-even.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return <section className={css.layout}>
    <div>
      <div className={css.row}>
        <h2>{t('몇 명이 더 와야 할까요?', 'How many extra visits?', '还需要多少人到店？', 'あと何人必要ですか？')}</h2>
        <button type="button" onClick={() => setValues(initial)}><Icon path="M3 5v6h6 M3 11a9 9 0 1 1 2 7"/>{t('예시 복원','Reset','重置','リセット')}</button>
      </div>
      <div className={css.fields}>{basic.map(input)}</div>
      <div className={css.presets}>
        {[t('11만 원 제작안','₩110k video','11万韩元制作','11万ウォン制作'), t('커트 · 40만 원','Cut · ₩400k','剪发 · 40万韩元','カット · 40万ウォン'), t('염색 · 40만 원','Color · ₩400k','染发 · 40万韩元','カラー · 40万ウォン')].map((name, i) =>
          <button type="button" key={name} onClick={() => setValues(presets[i])}>{name}</button>)}
      </div>
      <details>
        <summary>{t('대기 예약·결제율·재방문 가정','Waitlist, payments & returns','候补、付款及复访假设','キャンセル待ち・決済率・再来店の想定')}<Icon path="M6 9l6 6 6-6"/></summary>
        <div className={css.fields}>{advanced.map(input)}</div>
        <small>{assumptions}</small>
      </details>
      <small>{t('11만 원은 매장 정보 점검과 영상 1편의 시험가입니다. 40만 원 예시는 관리비 33만 원과 광고비 7만 원을 합한 금액입니다.', 'The ₩110k pilot covers a listing check and one video. The ₩400k examples combine a ₩330k service fee and ₩70k ad budget.', '11万韩元为店铺信息检查和一条视频的试行价。40万韩元示例包含33万管理费和7万广告费。', '11万ウォンは店舗情報の確認と動画1本の試験価格です。40万ウォンの例は管理費33万と広告費7万の合計です。')}</small>
    </div>
    <div className={css.card}>
      <div aria-live="polite" aria-atomic="true">
        <div className={css.row}>{title}{!error && <b className={hold ? css.warn : undefined}>{badge}</b>}</div>
        {error ? <p>{labels[error]} · {t('정수로 입력해 주세요','Enter a whole number','请输入整数','整数を入力してください')} ({fmt(minimum(error))}–{fmt(maximum(error))})</p> :
          <>
            <div className={css.result}><strong>{fmt(need)}</strong>{t('명',' paid','人','人')}<span> / {t(`남은 ${left}자리`, `${left} slots left`, `剩余${left}个名额`, `残り${left}枠`)}</span></div>
            <div className={css.bar} aria-hidden>
              {Array.from({length: left > 0 && left <= 30 ? left : 1}, (_, i) =>
                <span key={i}><i style={{ width: (left > 30 ? Math.min(100, need * 100 / left) : left && i < need ? 100 : 0) + '%', backgroundColor: hold ? '#e8aa71' : '#71a5ff' }}/></span>)}
            </div>
            <p>{summary}<strong>{bookings}</strong>{end}</p>
            {note && <small>{note}</small>}
            {!budget && <small>{t('광고 시연은 7일 예산 14만 원을 예시로 시작합니다. 실제로 청구되지 않아요.', 'The demo starts with a sample 7-day budget of ₩140,000. No charges.', '广告演示默认使用7天14万韩元的示例预算，不会扣费。', '広告デモでは7日間14万ウォンの予算例を使います。請求はありません。')}</small>}
          </>}
      </div>
      {!error && <div className={css.actions}>
        <a href={'/ads?margin=' + margin + (budget ? '&budget=' + budget : '')}>{t('광고 시연 보기','Try ad demo','广告演示','広告デモ')}<Icon path="M4 12h16m-7-7 7 7-7 7"/></a>
        <button type="button" onClick={download}><Icon path="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>{t('계산서 저장','Save report','保存计算结果','試算を保存')}</button>
      </div>}
    </div>
  </section>;
}
