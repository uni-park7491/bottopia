/* Local practice ledger. No client identifiers or third-party analytics. */
async function requestCanvas(id){
 const x=dxCache.get(id);if(!x||!x.image)return;
 const demo=dxAds()[x.sample],original=demo&&get(x.sample===0?'walk':x.sample===2?'serum':demo[1]);
 const src=x.photo||original?.src||x.image;
 if(!dxImg(src)&&!dxVideo(src))return;
 try{
   const opened=pop.firstChild,name=dxClean(x.store+' · '+x.sector)+' / '+id;
   let a=personal.find(a=>a.fromRequest===id);
   if(!a){
     const blob=await (await fetch(src)).blob();
     if(!pop.open||opened!==pop.firstChild)return;
     const ref=await put(blob,{name,fromRequest:id,type:dxVideo(src)?'video':'image',duration:6,ratio:x.tall?'9:16':'4:5',prompt:''});a=get(ref)
   }
   if(!pop.open||opened!==pop.firstChild)return;
   newAsset(a);
   work.brand=dxClean(x.store).slice(0,35);work.title=(x.headline||x.sector).slice(0,70);
   work.prompt=[id,dxGoals()[x.goal],x.region,dxDays()[x.day],dxTimes()[x.time],x.memo].filter(Boolean).join(' · ');
   go('canvas');toast(t('원본과 광고 문구로 편집용 캔버스를 열었습니다.','Canvas opened with reference media and brief.'))
 }catch{toast(t('광고 자료를 열지 못했습니다.','Could not open this reference.'))}
}
function practice(id){
 const demo=id==='example',x=dxCache.get(id);if(!demo&&!x)return;
 const goal=demo?0:x.goal, cap=demo?120000:Number(x.budget);
 const labels=t([
  ['예약','예약 후 방문','취소','노쇼','방문','예약표에서 방문이 확인된 건만 집계하세요.'],
  ['발급 쿠폰','매장 사용','무효 처리','만료','쿠폰 사용','매장 방문을 전용 쿠폰으로 확인합니다. 사용·무효·만료는 한 번씩만 세세요.'],
  ['주문','구매 확정','취소','반품','구매','취소와 반품을 제외한 주문만 구매 확정으로 세세요.'],
  ['문의','결제 완료','취소','상담 종료','결제','상담 후 결제를 목표로 가정합니다. 상담 종료는 구매 없이 끝난 문의입니다.']
 ],[
  ['bookings','Attended','Cancelled','No-shows','visit','Count only completed appointments as visits.'],
  ['coupons issued','Redeemed','Voided','Expired','redemption','Use unique store coupons. Count redeemed, voided and expired coupons separately.'],
  ['orders','Confirmed','Cancelled','Returned','sale','Exclude returns and cancellations from confirmed sales.'],
  ['inquiries','Paid','Cancelled','No sale','sale','This example assumes a sale after an inquiry. Use “No sale” for closed inquiries without an order.']
 ])[goal];
 const [all,verifiedLabel,cancelLabel,absentLabel,result,guide]=labels;
 // Only media spend is comparable. A platform conversion does not prove a purchase or visit.
 const reports=demo?[]:adList.filter(c=>c.briefRef===id&&c.source==='manual'&&c.status==='reviewed'&&c.unit==='KR'&&+c.days===7);
 const report=reports.find(c=>route==='ads'&&currentAd===c.key)||(reports.length===1?reports[0]:null);
 const cost=report?totals(report).cost:null;
 const vals=demo?{spend:120000,booked:12,verified:8,cancel:2,absent:1,baseline:2,margin:30000}:readStore('log.'+id,{margin:x.margin,spend:cost});
 const field=(k,label)=>`<label><span>${label}</span><input inputmode="numeric" autocomplete="off" data-metric="${k}" maxlength="${k==='spend'?15:k==='margin'?11:7}" value="${esc(vals[k]??'')}" placeholder="—"></label>`;
 const capText=demo?t('가상 미용실 · 평일 오후','Sample salon · Weekdays'):esc(x.store);
 modal(t('7일 성과 계산','7-day results'),`<div class="dx-wrap metrics">
  <div class="dx-topline"><h2>${capText}</h2><span class="dx-tag">${demo?t('계산 예시','Sample data'):t('모의 계산','Simulation')}</span></div>
  <p>${guide} ${t('고객 정보 없이 7일간의 합계만 입력하세요.','Enter totals only. Do not include customer details.')}</p>
  ${report?`<div class="h12-spend"><span>${esc(report.name)} · ${t('직접 기록한 매체비','Manually recorded spend')} <b>${dxWon(cost)}</b></span><button type="button" class="dx-text" id="h12-use-spend">${t('이 금액 사용','Use this amount')}</button></div>`:''}
  <div class="mt-grid">
  ${field('spend',t('사용한 매체비 (원)','Media spend (KRW)'))}${field('booked',t('전체 '+all,'Total '+all))}
  ${field('verified',verifiedLabel)}${field('cancel',cancelLabel)}${field('absent',absentLabel)}
  </div>
  <div id="h12-over-wrap" hidden><label class="dx-check"><input id="h12-over" type="checkbox">${t('계획한 예산을 초과한 매체비를 확인했습니다.','I checked the spend above the planned budget.')}</label></div>
  <div class="mt-values" aria-live="polite"></div>
  <details ${demo||vals.margin?'open':''}><summary>${t('광고로 얼마나 더 남았을까요?','Estimate incremental profit')}</summary>
  <p>${t('광고가 없던 비슷한 기간을 기준으로, 확인한 '+result+' 중 광고 없이도 발생했을 건수를 추정하세요.','Use a comparable period without ads to estimate how many of these results would have happened anyway.')}</p>
  <div class="mt-grid">${field('baseline',t('광고 없이도 예상되는 '+result,'Expected without ads'))}${field('margin',t('건당 남는 금액 (원)','Margin per '+result+' (KRW)'))}</div>
  <div class="mt-compare" aria-live="polite"></div></details>
  <div class="mt-error" role="status"></div>
  <div class="dx-actions">${demo?btn('dx-report',t('성과 예시로','Sample results'),'dx-light','ArrowLeft'):btn('dx-view:'+id,t('계획 상세','Details'),'dx-light','ArrowLeft')+btn('dx-reuse:'+id,t('계획 복사','Copy plan'),'dx-light','RotateCcw')}
   ${demo?'':reviseAd12(id,'dx-light')}
   ${demo?btn('dx-sample-again',t('이 조건으로 계획 세우기','Use example'),'dx-dark'):btn('keep:'+id,t('기록 저장','Save results'),'dx-dark','Save')}</div></div>`,'dx-dialog mt-dialog');
 const root=$('.metrics'),output=$('.mt-values'),err=$('.mt-error'),cp=$('.mt-compare');
 const count=n=>n.toLocaleString()+t('건',''),won=n=>dxWon(Math.round(n));
 function update(){
  const v={};output.innerHTML=cp.innerHTML=err.textContent='';err.dataset.tone='';
  const fail=(txt,tone='error')=>{err.dataset.tone=tone;err.textContent=txt;return null};
  for(const el of $$('input[data-metric]',root)){
    const value=dxDigits(el.value),name=el.dataset.metric;
    if(!/^\d*$/.test(value)||value.length>(name==='spend'?12:name==='margin'?9:6)){
      if(el.closest('details'))el.closest('details').open=true;
      return fail(t('쉼표를 확인하고 0 이상의 정수로 입력하세요.','Enter whole numbers, with or without thousands separators.'));
    }
    if(value!=='')v[name]=Number(value);
  }
  const {spend,booked,verified,cancel,absent,baseline,margin}=v;
  $('#h12-over-wrap',root).hidden=demo||!(spend>cap);
  if([spend,booked,verified,cancel,absent].includes(undefined))return fail(t('위 다섯 항목을 입력하세요. 해당 건이 없으면 0을 입력하세요.','Fill all five fields. Use 0 for no activity.'),'info');
  if(spend>cap&&(demo||!$('#h12-over',root).checked))return fail(t('계획한 매체비를 초과했습니다. 한도 ','Media spend exceeds the plan limit of ')+won(cap));
  const pending=booked-verified-cancel-absent,total=(demo?dxFee:planFee(x))+spend;
  if(pending<0)return fail(t(verifiedLabel+'·'+cancelLabel+'·'+absentLabel+'의 합이 전체 '+all+'보다 많습니다.', 'The outcomes exceed total '+all+'.'));
  output.innerHTML=dxRow(t(goal===1?'미사용 쿠폰':'미확인 '+all,'Pending'),count(pending))+dxRow(!demo&&x.service==='self'?t('운영 대행료','Management fee'):t('제작·운영비','Service fee'),won(total-spend))+dxRow(t('계산에 반영한 총비용','Total cost'),won(total))+dxRow(t(['예약당 매체비','쿠폰 발급당 매체비','주문당 매체비','문의당 매체비'][goal],['Media per booking','Media per coupon','Media per order','Media per inquiry'][goal]),booked?won(spend/booked):'—')+dxRow(t(result+'당 총비용','Cost per '+result),verified?won(total/verified):'—');
  if(!demo&&x.service==='self')output.innerHTML+='<small>'+t('직접 운영 시 매체비만 반영합니다.','Only media spend is counted for self-managed plans.')+'</small>';
  if(margin===0||baseline!==undefined&&(!margin||baseline>verified)){
   cp.closest('details').open=true;
   return fail(t('예상 건수는 확인한 '+result+' 수 이내로, 건당 금액은 1원 이상으로 입력하세요.','Use a baseline up to confirmed results and a positive margin.'));
  }
  if(margin){
   cp.innerHTML=dxRow(t('비용 회수에 필요한 추가 '+result,'Extra results to break even'),count(Math.ceil(total/margin)));
   if(baseline!==undefined){
    const extra=verified-baseline,diff=margin*extra-total;
    cp.innerHTML+=dxRow(t('추정 추가 '+result,'Estimated additional results'),count(extra))+dxRow(t('총비용을 뺀 추정 기여액','Estimated margin after costs'),(diff>0?'+':diff<0?'−':'')+won(Math.abs(diff)))+`<small>${t('입력값에 따른 추정치입니다. 광고 효과가 확인된 값은 아닙니다.','These estimates do not establish that ads caused the results.')}</small>`
   }else cp.innerHTML+='<small>'+t('광고 없이도 예상되는 건수를 입력하면 기여액을 계산합니다.','Add the baseline to estimate the contribution.')+'</small>';
  }
  return v
 }
 const spendField=$('[data-metric="spend"]',root);
 root.oninput=e=>{
  if(e.target===spendField)$('#h12-over',root).checked=false;
  update()
 };
 if(report)$('#h12-use-spend',root).onclick=()=>{
  spendField.value=String(cost);spendField.dispatchEvent(new Event('input',{bubbles:true}));spendField.focus()
 };
 update();pop.scrollTop=0;
 const save=$('[data-a^="keep:"]',root);
 if(save)save.onclick=()=>{const val=update();if(!val)return;const ok=storeIt('log.'+id,val);err.dataset.tone=ok?'ok':'error';err.textContent=ok?t('이 브라우저에 저장했습니다.','Saved in this browser.'):t('저장 공간을 확인해 주세요.','Could not save. Check local storage.');if(ok){save.textContent=t('기록 저장 완료','Saved');root.addEventListener('input',()=>save.textContent=t('기록 저장','Save results'),{once:true})}}
}
function demoResults(){
 dxSample();
 const button=$('.dx-results .dx-primary');if(button)button.insertAdjacentHTML('beforebegin',btn('measure:example',t('추가 방문과 손익 계산해 보기','Estimate incremental results')+ico('ChartLine',17),'dx-light mt-preview'));
 pop.scrollTop=0
}
