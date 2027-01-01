import { amountKeys, amountLabels, economics, statusLabels, type Order } from './model.ts';

function cell(value: string | number) {
  if (typeof value === 'number') return String(value);
  // Quote every text cell, neutralizing spreadsheet formulas even when hidden
  // after Unicode whitespace/format characters or using full-width operators.
  const safe = /^[\s\p{Cf}]*[=+@\-＝＋＠－]/u.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function ordersCsv(orders: Order[]) {
  const rows: (string | number)[][] = [[
    '정산일(KST)', '주문번호', '주문명', '상태', ...amountKeys.map(k => amountLabels[k] + '(원)'),
    '직접비(원)', '손익(원)', '마진율(%)', '미수금(원)', '증빙 메모', '버전', '기록 시각(ISO)',
  ]];
  for (const order of orders) {
    // Keep drafts and cancelled entries out of spreadsheet amounts entirely.
    if (order.status !== 'verified') continue;
    const { costs, profit, margin, outstanding } = economics(order);
    rows.push([order.day, order.order_ref, order.label, statusLabels[order.status], ...amountKeys.map(k => order[k]),
      costs, profit, margin === null ? '' : Number(margin.toFixed(2)), outstanding, order.evidence, order.revision, order.recorded_at]);
  }
  return '\ufeff' + rows.map(row => row.map(cell).join(',')).join('\r\n') + '\r\n';
}
