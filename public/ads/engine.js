'use strict'
;((host)=>{
 const channel={ig:{name:'Instagram Reels',network:'Meta',source:'instagram',position:'reels'},fb:{name:'Facebook 피드',network:'Meta',source:'facebook',position:'feed'},yt:{name:'YouTube Shorts',network:'Google Ads',source:'youtube',position:'shorts'},tt:{name:'TikTok 인피드',network:'TikTok Ads',source:'tiktok',position:'in_feed'}}
 // Keep a complete target, including thousands separators. In a funnel
 // such as "방문객 20명 중 결제 6건", the last count is the requested result.
 function goalFields(goal){
  const counts=[...goal.matchAll(/(?<![0-9,.-])([1-9]\d{0,2}(?:,\d{3})+|[1-9]\d*)\s*(?:명|건|팀)/g)]
  const n=Number(counts.at(-1)?.[1].replaceAll(',',''))
  const target=Number.isSafeInteger(n)&&n>0&&n<=99999999?n:null
  const previous=counts.at(-2)
  const text=previous?goal.slice(previous.index+previous[0].length):goal
  const event=text.match(/예약|구매|결제|주문|전화|문의|상담/g)?.at(-1)||''
  const kind=event==='예약'?'예약':/구매|결제|주문/.test(event)?'구매':event?'문의':'방문'
  return {target,kind,countBy:kind==='구매'?'paid':'leads'}
 }
 function visitPeriod(goal){
  const day=goal.match(/[월화수목금토일](?:요일)?(?:\s*[~∼–·-]\s*[월화수목금토일](?:요일)?)+|평일|주말|[월화수목금토일]요일|(?<!\S)[월화수목금토일](?=\s+(?:오전|오후|점심|저녁|아침|\d{1,2}(?:시|:|~)))/)?.[0]
  const part=/(?:오전|오후|저녁|아침|점심|야간|퇴근\s*후)/.source
  const clock=/(?:\d{1,2}\s*시(?!간)(?:\s*\d{1,2}\s*분)?|\d{1,2}:[0-5]\d)/.source
  const times=String.raw`(?:(?:${clock}|\d{1,2})\s*[~∼–-]\s*(?:${part}\s*)?${clock}|${clock})`
  const when=String.raw`(?:${part}(?:\s*${times})?|${times})`
  const time=goal.match(new RegExp(when))?.[0]
  return [day,time].filter(Boolean).join(' ')||'영업시간 내'
 }
 const today=()=>new Date(Date.now()+32400000).toISOString().slice(0,10),addDays=(s,d)=>new Date(Date.parse(s)+d*86400000).toISOString().slice(0,10)
 function rules(b,ai){
  const {target,kind,countBy}=goalFields(b.goal)
  const area=b.area.trim(),regional=area.match(/[가-힣]+(?:구|군)(?=\s|$)/)?.[0]
  const start=addDays(today(),1)
  return {target,kind,countBy,region:regional?area.slice(0,area.indexOf(regional)+regional.length):area,
    description:ai.audience,period:visitPeriod(b.goal),start,end:addDays(start,b.days-1),channel:ai.channel,goal:b.goal,budget:b.budget,days:b.days}
 }
 function optimize(rows,margin,total,tracked=true,limit=null,countBy='leads'){
  if(!['leads','paid'].includes(countBy))throw Error('목표 집계 기준을 확인하세요.')
  if(!Number.isSafeInteger(total)||total<=0||!Number.isSafeInteger(margin)||margin<0||margin>99999999||rows.length!==2)throw Error('총액과 건당 이익을 확인하세요.')
  let stats=rows.map(r=>{
   if(!['spent','clicks','leads','paid'].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0&&r[k]<=99999999)||r.paid>r.leads||r.leads>r.clicks)throw Error('클릭 ≥ 신청 ≥ 결제 순서에 맞게 입력하세요.')
   if(!Number.isSafeInteger(r.paid*margin))throw Error('결제 건수와 건당 공헌이익의 곱이 계산 범위를 넘었습니다.')
   return {...r,cac:r.paid?Math.round(r.spent/r.paid):null,net:r.paid*margin-r.spent}
  })
  const spend=stats[0].spent+stats[1].spent,left=total-spend,paid=stats[0].paid+stats[1].paid,leads=stats[0].leads+stats[1].leads
  if(left<0)throw Error('두 광고의 지출 합계가 총예산을 넘었습니다.')
  let decision='KEEP',allocation=[Math.ceil(left/2),Math.floor(left/2)],why='결제당 비용 차이가 작습니다. 같은 금액으로 조금 더 확인합니다.'
  function hold(code,reason){decision=code;why=reason;allocation=[0,0]}
  if(!tracked)hold('TRACK','결제 출처가 빠졌습니다. 추적 경로를 복구할 때까지 증액을 보류합니다.')
  else if(!left)hold('CAP','광고비 한도에 도달해 중단합니다. 다음 예산은 점주와 다시 정합니다.')
  else if(limit&&(countBy==='paid'?paid:leads)>=limit)hold('GOAL',countBy==='paid'?'결제 목표에 도달했습니다. 취소와 환불을 확인하기 전까지 지출을 멈춥니다.':'목표에 도달했습니다. 추가 고객을 받을 수 있는지 확인하기 전까지 지출을 멈춥니다.')
  else if(stats.some(s=>s.spent===0)||stats.some(s=>s.clicks<25))hold('WAIT','한쪽의 비교 자료가 부족합니다. 기록을 확인한 뒤 다음 시험을 정합니다.')
  else if(stats.every(s=>s.net<=0))hold('STOP','두 편 모두 광고비를 회수하지 못했습니다. 지출을 멈추고 가격 안내와 도착 페이지를 점검합니다.')
  else if(paid<4)hold('WAIT','결제 표본이 4건 미만입니다. 매출을 대조할 때까지 재배분하지 않습니다.')
  else {
   // Compare paid/spent exactly. A difference of exactly 20% stays even.
   const scores=stats.map((s,i)=>BigInt(s.paid)*BigInt(stats[1-i].spent))
   const win=scores[1]>scores[0]?1:0
   if(scores[win]*5n>scores[1-win]*6n){
    decision=win?'B':'A';allocation[win]=Math.round(left*7/10);allocation[1-win]=left-allocation[win]
    why=decision+'안의 결제당 광고비가 더 낮고 광고비를 뺀 이익이 양수입니다. 남은 금액의 70%를 이 안에 배정해 다시 시험합니다.'
   }
  }
  return {stats,decision,why,left,allocation,unspent:left-allocation.reduce((a,b)=>a+b),paid,leads,spend}
 }
 host.Engine={channel,today,addDays,rules,optimize}
})(typeof window==='undefined'?module.exports:window)
