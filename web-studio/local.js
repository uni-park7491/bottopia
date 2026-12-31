// Local workspace. No merchant, listing, booking or ad-account calls.
const local15=(()=>{
const money=n=>new Intl.NumberFormat('ko-KR').format(n)+t('원',' KRW'),int=n=>n.toLocaleString('en-US'),tag=(ko,en)=>t(ko,en),text=x=>String(x??'').trim(),ok=(x,max=1e8,min=0)=>/^\d{1,9}$/.test(String(x))&&+x<=max&&+x>=min
const named=()=>t(['상담 예시','매장 B','매장 C'],['Walkthrough','Shop B','Shop C'])
const seed=()=>({name:'보토 헤어룸',region:'서울 동대문구',service:'전체 염색',margin:'50000',seats:'5',wait:'0',fee:'110000',media:'0',rate:'80',repeat:'',price:'95000',listed:'90000',book:'95000',close:'20:00',last:'18:30',mins:'80',buffer:'10',agreed:false,when:'',via:'',baseline:'',paid:'',attended:'',requested:'',booked:'',returning:'',photo:'',note:'',template:0})
const samples=()=>[seed(),{...seed(),name:'매장 B',service:'디자인 커트',seats:'18',fee:'330000',media:'70000',margin:'20000',price:'30000',listed:'30000',book:'30000',last:'19:30',mins:'30',buffer:'0'}, {...seed(),name:'매장 C',seats:'3',wait:'3',listed:'95000',last:'19:00'}]
let states=samples()
const slotOK=x=>{const n=Date.now(),slot=Date.parse(x.when);return Number.isFinite(slot)&&slot>n&&slot<=n+14*864e5&&x.when.slice(-5)<=x.last}
const clearResults=()=>{for(const k of ['requested','booked','attended','returning','baseline','paid','via','when','note','photo'])d[k]='';d.template=0;d.agreed=false}
const names={'매장 B':'Shop B','매장 C':'Shop C','보토 헤어룸':'Boto Hair Room','전체 염색':'Hair color','디자인 커트':'Haircut','서울 동대문구':'Dongdaemun, Seoul'}
const display=v=>t(v,names[v]||v)
let branch=0,d=states[0],step=0,look=0
const steps=()=>t(['손익 계산','매장 정보','빈자리 안내','결과 기록','지점 비교'],['Budget','Listings','Openings','Results','Locations'])
const click=(k,s,c='',extra='')=>btn('local:'+k,s,c,'',extra),cta=(k,s)=>click(k,s+ico('ArrowRight',16),'loc-next'),pics=['look4','look7','look9'],imgs=()=>d.photo||raw[pics[look]]
function calc(x=d){
 const {margin:m,seats:s,wait:w,fee:f,media:b,rate:r}=x
 if(!ok(m,1e8,1)||!ok(x.price,1e8,1)||+m>+x.price||!ok(s,999)||!ok(w,999)||+w>+s||!ok(b)||!ok(f)||!ok(r,100,1)||x.repeat!==''&&!ok(x.repeat,100))return null
 const total=+f + +b,left=s-w,need=Math.ceil(total/m),target=Math.ceil(need*100/r),max=left*m-total,loss=left<need,hold=left<target||!left,cap=left?Math.floor(left*r/100):0
 return {total,left,need,target,max,loss,hold,cap,diff:cap*m-total}
}
function audit(x=d){
 const valid=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v),min=s=>+s.slice(0,2)*60+ +s.slice(3)
 const full=['price','listed','book'].every(k=>ok(x[k],1e8,1)),price=full&&(+x.listed!==+x.price||+x.book!==+x.price)
 const tm=valid(x.last)&&valid(x.close)&&ok(x.mins,720,1)&&ok(x.buffer,360)
 const diff=tm?min(x.close)-min(x.last)-Number(x.mins)-Number(x.buffer):null
 const pass=full&&!price&&tm&&diff>=0&&text(x.name)&&text(x.service)
 return {full,price,tm,diff,pass:!!pass,ready:!!pass&&x.agreed}
}
const input=(k,name,unit='',type='number',placeholder='')=>`<label class="loc-input"><span>${name}</span><div><input data-local="${k}" aria-label="${name}" autocomplete="off" type="${type==='number'?'text':type}" ${type==='number'?'inputmode="numeric" maxlength="10"':type==='text'?'maxlength="24"':''} value="${esc(type==='number'&&ok(d[k])?int(+d[k]):type==='text'?display(d[k]):d[k])}" placeholder="${esc(placeholder)}">${unit?`<i>${unit}</i>`:''}</div></label>`
const note=(text,flag=false)=>`<p class="loc-advice ${flag?'warn':''}">${ico(flag?'CircleAlert':'Info',16)}<span>${text}</span></p>`
const shop=()=>`<div class="loc-shop">${ico("Store",16)}<select id="loc-select" aria-label="${t('예시 매장 선택','Select sample location')}">${states.map((x,i)=>`<option value="${i}" ${branch===i?'selected':''}>${esc(display(x.name))||named()[i]} · ${t('예시','Demo')}</option>`).join('')}</select>${ico('ChevronDown',15)}</div>`
function calcFields(){
 const u=t('원','₩'),p=t('개',''),c=t('건','')
 return `<div class="loc-head"><h2>${t('몇 명이 더 와야 할까요?','How many extra visits?')}</h2>${click('restore',ico('RotateCcw',14)+t('예시 복원','Reset demo'),'loc-reset')}</div>
 <div class="loc-inputs">${input('margin',t('한 명당 남는 금액','Margin per visit'),u)}${input('seats',t('남은 예약 자리','Open slots'),p)}${input('fee',t('제작·관리비','Service fee'),u)}${input('media',t('광고 예산 · 7일 총액','7-day ad budget'),u)}</div>
 <div class="loc-presets">${click('lite',t('11만 원 제작안','₩110k video'))}${click('cut',t('커트 · 40만 원','Cut · old plan'))}${click('color',t('염색 · 40만 원','Color · old plan'))}</div>
 <details class="loc-more"><summary>${t('대기 예약·결제율·재방문 가정','Waitlist, booking-to-payment rate & return visits')}${ico('ChevronDown',16)}</summary>
 <div class="loc-inputs thirds">${input('wait',t('대기에서 배정한 자리','Allocated from waitlist'),p)}${input('rate',t('예약 후 결제율','Booking to payment'),'%')}${input('repeat',t('한 번 더 올 비율','One repeat visit'),'%','number',t('선택','Optional'))}</div>
 <p>${t('같은 시술을 받을 수 있는 14일간의 빈자리만 입력하세요. 할인·재료·결제 수수료는 먼저 빼고, 대기 배정분은 한 번만 제외합니다.','Use slots for one service over 14 days. Deduct discounts and variable costs first. Count waitlist allocations just once.')}</p></details>
 <small>${t('11만 원은 매장 정보 점검과 영상 1편의 시험가입니다. 40만 원 예시는 관리비 33만 원과 광고비 7만 원을 합한 금액입니다.','Pilot example · ₩110k for a listing check and one 15s video. Ad spend is separate.')}</small>`
}
function studioLink(){
 const v=calc()
 if(!v||!text(d.name)||!text(d.region)||!text(d.service)||[d.price,d.media,d.margin].some(x=>+x>99999999))return ''
 const params=new URLSearchParams({budget:String(+d.media),price:String(+d.price),margin:String(+d.margin)})
 const details=new URLSearchParams({brand:text(display(d.name)),area:text(display(d.region)),offer:text(display(d.service)),category:t('미용실','Hair salon')})
 return `<a class="loc-reset loc-studio-link" href="/ads?${esc(params.toString())}#${esc(details.toString())}" target="_blank" rel="noopener noreferrer">${t('입력값으로 광고 시연','Try ads with these values')}${ico('ArrowUpRight',16)}</a>`
}
function budget(){
 const v=calc()
 if(!ok(d.price,1e8,1)||+d.margin>+d.price)return note(t('시술 가격이 없거나 한 명당 남는 금액이 시술 가격보다 큽니다. 가격과 비용을 확인하세요.','Check owner price and margin per visit. Margin cannot exceed the price.'),true)+click('step1',t('시술 가격 확인','Check price'),'loc-minor')
 if(!v)return note(t('금액과 자리 수는 정수로, 건당 이익은 1원 이상으로 입력하세요. 대기 배정은 빈자리 이내, 결제율은 1~100%, 재방문율은 0~100%입니다.','Check whole amounts, positive margin, slots (0–999), allocations, booking-to-payment rate (1–100%) and optional repeats (0–100%).'),true)
 const {total,left,need,target,max,hold,loss,cap,diff}=v
 const pct=left?Math.min(100,100*need/left):0, label=!left?t('추가 모집 보류','No spare slots'):hold?t('집행 보류','Hold spend'):+d.media?t('소액 검토','Consider a test'):t('무료 채널부터','Start organically')
 return `<div class="loc-rhead"><span>${t('14일 기준 · 손익분기','14 days · Break-even')}</span><b class="${hold?'warn':''}">${label}</b></div>
 <h3><strong>${int(need)}</strong>${t('명',' paid')}<em> / ${t('남은','of')} ${left}${t('자리',' slots')}</em></h3>
 <div class="loc-bar ${hold?'hold':''}" style="--p:${pct}%;--parts:${left>0&&left<=30?left:1}"><span></span></div>
 <p>${!total?t('비용이 없으므로 회수에 필요한 추가 결제는 없습니다.','No added cost. No extra visits needed.'):loss?t(`남은 자리를 다 채워도 <b>${money(-max)} 부족</b>합니다. 제작비나 예산을 낮춰 보세요.`,`Even at capacity you are <b>${money(-max)} short</b>. Lower the cost.`):t(`총 ${money(total)}을 회수하려면 ${need}명이 추가로 방문해 결제해야 해요. 결제율 ${+d.rate}%라면 예약은 <b>${target}건</b>이 필요해요.`,`To cover ${money(total)}, you need ${need} additional paid visits. At a ${+d.rate}% booking-to-payment rate, plan for <b>${target} bookings</b>.`)}${!loss&&hold&&left?t(' 현재 자리로는 부족해요.',' Capacity is too low.'):''}</p>
 ${d.repeat!==''?`<small>${t(`첫 결제 ${need}명 중 ${+d.repeat}%가 1회 재방문하면 가정상 ${money(Math.round(need*d.repeat*d.margin/100))} 추가. 위 계산에서는 제외했어요.`,`One repeat from ${+d.repeat}% of ${need} visitors could add ${money(Math.round(need*d.repeat*d.margin/100))}. Excluded above.`)}</small>`:''}
 <div class="loc-actions">${cta('step1',t('매장 정보 점검','Check listings'))}${click("summary",ico("Download",16)+t("계산서 저장","Save report"),'loc-reset')}${studioLink()}</div>`
}
function infoFields(){
 const u=t('원','₩'),p=t('분','min')
 return `<h2>${t('손님이 보는 안내가 맞나요?','Do the listings match?')}</h2>
 <small>${t('같은 날짜·시술·가격 조건을 직접 입력하세요. 지도와 예약창에 접속하거나 수정하지 않습니다.','Enter matching date, offer and conditions. No external lookup or edits.')}</small>
 <small>${t('매장명·지역·시술을 바꾸면 기존 일시, 실적, 메모, 사진이 초기화됩니다.','Changing the shop, area or service clears time, results, notes and photo.')}</small>
 <div class="loc-inputs thirds">${input('region',t('지역','Area'),'','text')}${input('name',t('매장명','Business'),'','text')}${input('service',t('시술명','Service'),'','text')}</div>
 <div class="loc-inputs thirds">${input('price',t('기준 가격','Owner price'),u)}${input('listed',t('지도 표시가','Map listing'),u)}${input('book',t('예약창 가격','Booking page'),u)}</div>
 <div class="loc-inputs four">${input('close',t('영업 종료','Close'),'','time')}${input('last',t('마지막 시작','Last start'),'','time')}${input('mins',t('시술 시간','Service'),p)}${input('buffer',t('정리 시간','Cleanup'),p)}</div>`
}
function info(){
 const a=audit(),diff=a.diff,pr=a.full?(a.price?t('가격 확인 필요','Review price'):t('가격 일치','Prices match')):t('가격 입력 필요','Enter prices')
 return `<div class="loc-rhead"><span>${t('안내 대조','Cross-check')}</span>${ico('ClipboardCheck',19)}</div>
 <h4>${pr}</h4>${a.full&&a.price?note(t(`기준 가격과 ${+d.listed!==+d.price?'지도 ':''}${+d.book!==+d.price?'예약창 ':''}금액이 달라요. 실제 표시 내용을 확인한 뒤 이 예시를 맞춰 보세요.`,'Review differences against the price set by the owner.'),true)+click('align',ico('Check',15)+t('시안만 기준가로 맞추기','Match draft to owner price'),'loc-minor'):''}
 ${note(!a.tm?t('당일 영업 종료와 시술 시간을 입력하세요.','Check same-day times.'):diff<0?t(`마감보다 ${-diff}분 늦게 끝나요. 예약 시작 시각과 정리 시간을 확인하세요.`,`Finishes ${-diff} minutes after closing.`):t(`시술과 정리가 끝나면 마감까지 ${diff}분 남아요. 마지막 예약 시각은 정상 범위입니다.`,`${diff} min left after service and cleanup. Last start fits.`),diff<0||!a.tm)}
 <label class="loc-consent"><input id="loc-check" type="checkbox" ${a.pass?'':'disabled'} ${a.ready?'checked':''}>${t('점주 기준과 현장 수용 인원을 확인했어요','I checked the facts and staffing capacity')}</label>
 <div class="loc-actions">${cta('step2',t('빈자리 안내 보기','Check openings'))}</div>`
}
function messages(){
 const labels=t(['대기 고객','빈자리 소식','재방문','후기 답변'],['Waitlist','Openings','Rebook','Review'])
 return `<h2>${t('어떤 안내가 필요한가요?','Choose a message')}</h2><small>${t('대기 고객을 먼저 확인하세요. 동의한 대상에게 쓸 초안만 만들며 발송과 예약 확정은 없습니다.','Check the waitlist first. Drafts for opted-in customers only. No sending or booking.')}</small>
 <div class="loc-presets">${labels.map((s,i)=>click('msg'+i,s,'','aria-pressed="'+(d.template===i)+'"')).join('')}</div>
 <div class="loc-inputs">${input('when',t('점주 확인 일시','Verified date and time'),'','datetime-local')}${input('wait',t('대기에서 배정한 자리','Already allocated'),t('개',''))}</div>
 <label class="loc-input loc-wide"><span>${t('참고할 내용 · 개인정보 제외','Extra details · no personal data')}</span><div><input data-local="note" type="text" maxlength="90" value="${esc(d.note)}" placeholder="${t('예) 기장에 따라 추가 비용이 있어요','e.g. Longer hair may cost more')}"></div></label>
 <div class="loc-actions"><label class="loc-minor">${ico('ImagePlus',18)}${d.photo?t('사진 변경','Replace photo'):t('내 사진 추가','Add photo')}<input id="loc-img" type="file" accept="image/jpeg,image/webp,image/png"></label>${d.photo?click('remove',t('사진 빼기','Remove'),'loc-reset'):''}<small>${t('이 창에서만 보관','This tab only')}</small></div>`
}
function draft(){
 const v=calc(),a=audit(),stamp=text(d.when).replace('T',' '),biz=text(display(d.name)),s=text(display(d.service)),price=money(+d.price),m=d.template
 if(!a.ready)return {warn:t('가격·시간을 대조하고 매장에서 확인한 뒤 초안을 열 수 있어요.','Check prices and times, then confirm the listing.'),k:'step1'}
 if(m<2){
  if(!v||!v.left)return {warn:t('추가로 받을 수 있는 자리가 있는지 먼저 확인하세요.','Check whether there is spare capacity.'),k:'step0'}
  if(!slotOK(d))return {warn:t('지금부터 14일 안에 가능한 날짜와 시간을 입력하세요. 마지막 예약 시각을 넘길 수 없어요.','Choose a future slot within 14 days, no later than the last start.')}
 }
 const list=t([`대기하신 ${s}에 ${stamp} 자리가 났어요. ${price}입니다. 가능하시면 답장 부탁드려요. 확인 후 예약을 확정할게요.`,`${stamp}에 ${s} 예약이 가능합니다. ${price}입니다. 방문 전 가능 여부를 문의해 주세요.`,`다음 ${s} 일정을 준비 중이신가요? 가능한 날짜를 문의해 주세요. 현재 가격은 ${price}입니다.`,`후기 감사합니다. 말씀해 주신 부분을 담당자와 확인하겠습니다. 자세한 내용은 매장으로 알려주세요.`],[`A slot opened for ${s} on ${stamp} at ${price}. Reply to request it. We'll confirm separately.`,`${s} on ${stamp} · ${price}. Contact us to confirm availability.`,`Ready for your next ${s}? Ask us for times. Current price ${price}.`,'Thank you for the feedback. We will check with the team. Please contact our shop with details.'])
 return {body:`[${biz}] ${list[m]} ${text(d.note)}`.trim()}
}
function letter(){
 let o=draft(),v=calc()
 return `<div class="loc-rhead"><span>${t('메시지 초안','Message draft')}</span>${ico("MessageCircle",19)}</div>${o.body?`<p class="loc-letter">${esc(o.body)}</p>${click('copy',ico('Copy',15)+t('복사','Copy'),'loc-minor')}`:note(o.warn,true)+(o.k?click(o.k,t('확인하러 가기','Review')+ico('ArrowRight',16),'loc-minor'):'')}
 <div class="loc-thumb"><img alt="" src="${imgs()}"><div>${!d.photo?t('예시 사진','Sample photo'):t('내 사진','My photo')}<br>${click('film',t('15초 영상 만들기','Make a 15s video')+ico('ArrowUpRight',16),'loc-reset')}</div></div>
 <small>${t('영상은 매장 소개용입니다. 빈자리·가격은 확정 없이 넣지 않아요.','General promo only. No unconfirmed times or prices.')}</small>`
}
function resultsFields(){
 const u=t('건','')
 return `<h2>${t('추가로 남은 금액은 얼마인가요?','What did the shop keep?')}</h2>
 <small>${t('같은 시술·요일·시간대의 14일을 비교하세요. 예약 이동과 환불은 빼고, 완료한 첫 방문만 셉니다.','Compare matched 14-day periods. Count only new paid visits, excluding reschedules and refunds.')}</small>
 <div class="loc-inputs">${input('requested',t('문의','Inquiries'),u)}${input('booked',t('신규 예약','Bookings'),u)}${input('baseline',t('이전 신규 결제','Prior paid visits'),u)}${input('paid',t('이번 신규 결제','Current paid visits'),u)}${input('via',t('이번 실제 매체비','Actual ad spend'),t('원','₩'))}${input('returning',t('기존 고객 할인 손실','Displaced discounts'),t('원','₩'))}</div>
 <small>${t('집계가 끝난 항목만 입력하세요. 문의와 예약은 선택 항목입니다.','Enter confirmed figures only. Inquiries and bookings are optional.')}</small>`
}
function summary(){
 const v=calc(),complete=v&&['requested','booked'].every(k=>d[k]===''||ok(d[k],9999))&&['baseline','paid'].every(k=>ok(d[k],9999))&&ok(d.via)&&ok(d.returning)
 if(!complete)return {complete:false}
 if((d.booked!==''&&+d.paid>+d.booked)||d.paid-d.baseline>v.left)return {complete:false,invalid:true}
 const n=d.paid-d.baseline,amt=n*d.margin-d.fee-d.via-d.returning
 return {complete:true,n,amt}
}
function result(){
 const u=summary()
 return `<div class="loc-rhead"><span>${t('전후 차액 · 14일','Change · 14 days')}</span>${ico('ChartLine',19)}</div>
 ${u.complete?`<h4>${money(u.amt)}</h4><p>${t(`첫 결제 증감 ${u.n}명 × ${money(+d.margin)}에서 제작비 ${money(+d.fee)}, 실제 매체비와 기존 고객 할인 손실을 뺐어요.`,`${u.n} extra paid visits × ${money(+d.margin)}, less production, actual media and discounts.`)}</p>${note(t('단순 전후 차이입니다. 날씨·휴무·자연 유입 등은 별도로 확인하세요.','Before/after only. Check weather, closures and organic demand separately.'))}`:u.invalid?note(t('이번 결제가 신규 예약보다 많거나 결제 증가분이 남은 자리보다 많습니다. 같은 기간과 시술의 수치인지 확인하세요.','New payments exceed bookings or the increase exceeds available slots. Check dates and service.'),true):`<h4>${t('집계 전','Pending')}</h4>${note(t('손익 설정과 전후 결제, 실제 매체비, 할인 손실을 확인하세요. 비용이 없으면 0을 입력하세요.','Check budget, both payment counts, actual spend and displaced discounts. Enter 0 for no costs.'))}`}
 <div class="loc-actions">${cta('summary',t('점검표 저장','Save report'))}${click('step0',t('손익으로 돌아가기','Budget'),'loc-reset')}</div>`
}
function branches(){
 return `<div class="loc-head"><h2>${t('지점별 확인 사항','Location overview')}</h2><small>${t('가상 매장 3곳 · 이 창에서만 유지','3 demo stores · current tab only')}</small></div><div class="loc-list">${states.map((x,j)=>{
 let v=calc(x),a=audit(x),s=summaryFor(x),msg=s.invalid?t('실적 확인','Review counts'):!v?t('입력 확인','Check data'):!v.left?t('빈자리 없음','No slots'):v.hold?t('집행 보류','Hold spend'):!a.pass?t('안내 검토','Review listing'):!a.ready?t('점주 확인','Awaiting approval'):!slotOK(x)?t('일시 확인','Check time'):t('안내 가능','Draft ready')
 return `<button data-a="local:branch${j}"><b>${esc(display(x.name))||named()[j]}</b><span>${esc(display(x.service))}</span><span>${v?t(`${v.left}자리 · 본전 ${v.need}명`,`${v.left} slots · need ${v.need}`):'—'}</span><span>${s.complete?money(s.amt):t('성과 미입력','No results')}</span><em>${msg}</em>${ico('ChevronRight')}</button>`
 }).join('')}</div><small>${t('지점을 선택하면 해당 매장의 진단으로 이동합니다. 지점 간 예약 이동은 신규 실적에서 제외하세요.','Select a location to inspect. Exclude transfers from new visits.')}</small>`
}
function summaryFor(x){const before=d;try{d=x;return summary()}finally{d=before}}

function report(){
 const a=audit(),v=calc(),s=summary(),print=k=>text(display(d[k]))||t('미입력','Unknown'),lines=[
 'Bottopia Local · '+t('시뮬레이션 · 14일','Simulation · 14 days'),print('name')+' / '+print('service'),
 ...['margin','seats','wait','fee','media','rate','repeat','price','listed','book','close','last','mins','buffer','requested','booked','baseline','paid','via','returning'].map((k,i)=>t(['건당 공헌이익','가용 자리','배정','제작·관리비','광고 예산','결제율(%)','1회 재방문율 가정(%)','기준가','지도','예약','영업 종료','최종 시작','시술(분)','정리(분)','문의','신규 예약','이전 결제','이번 결제','실매체비','기존 고객 할인 손실'][i],['Margin','Open slots','Allocated','Service fee','Ad budget','Booking-to-payment rate (%)','Repeat assumption (%)','Owner price','Map price','Booking price','Closing','Last start','Service (min)','Cleanup (min)','Inquiries','Bookings','Prior payments','Current payments','Media cost','Discount loss'][i])+'    '+print(k)),
 t('점주 확인','Confirmed')+'    '+(a.ready?t('예','Yes'):t('미확인','Pending')),
 v?t(`본전 ${v.need}명 / 예약 ${v.target}건 / 대기 배정 후 ${v.left}자리 · ${v.hold?'추가 지출 보류':'수요 확인 필요'}`,`Break-even ${v.need}, bookings ${v.target}, slots ${v.left} · ${v.hold?'Hold':'Verify demand'}`):t('손익 입력 확인','Check budget'),
 s.invalid?t('실적 범위 확인 필요','Review result counts'):s.complete?t('전후 차액 ','Before/after difference ')+money(s.amt):t('성과 미확정','Results pending'),t('직접 입력한 값입니다. 전후 차액은 광고의 인과 효과를 뜻하지 않습니다.','Self-reported. Before/after results do not prove causality.')]
 const a1=document.createElement('a');a1.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));a1.download='Bottopia-Local-'+(branch+1)+'.txt';a1.click();setTimeout(()=>URL.revokeObjectURL(a1.href),3000)
}
function offer(){
 const x=calc({...d,fee:'110000',media:'0'}),a=audit()
 const copy=t(['매장 한 곳 · 시술 한 가지','매장 정보 점검표와 세로 영상 1편','110,000원 · 부가세 포함 가정','점주가 확인한 가격과 영업시간으로 지도·예약 화면을 대조합니다. 매장에서 사용권을 확인한 사진으로 15초 무음 영상 한 편을 만들고 한 번 수정합니다.','14일 뒤 신규 방문과 결제 차이를 함께 확인합니다. 촬영, 유료 광고, 게시 대행, 자동 결제는 포함하지 않습니다.','검토용 견적입니다. 결제나 신청은 진행되지 않으며 방문 증가를 보장하지 않습니다.'],['One location · one service','Listing check and one vertical video','₩110,000 including estimated VAT','Compare listing and booking details with your approved facts. Includes a 15s silent edit of a photo you have rights to use, with one revision.','Review new paid visits after 14 days. No shoot, media, posting or subscription.','Preview quote only. No application, payment or guarantees.'])
 const status=!x?t('먼저 원가와 가격을 확인하세요.','Review price and costs.'):x.hold?t('현재 자리로는 이 비용도 회수하기 어렵습니다. 제작을 보류하세요.','Hold production. There is too little capacity.'):!a.ready?t('매장 정보와 수용 인원을 확인한 뒤 견적을 저장할 수 있어요.','Verify your listing and capacity before saving.'):t('기존 대기 고객만으로 자리가 찬다면 제작은 미루세요.','Skip this if your waitlist can fill the slots.')
 const title=display(d.name)+'  /  '+display(d.service)
 const line=x?t(`광고비 0원 기준 · 추가 결제 ${x.need}명에 예약 ${x.target}건 필요 · 남은 자리 ${x.left}개`,`No ads · need ${x.need} extra paid visits and ${x.target} bookings · ${x.left} slots available`):''
 return {copy,status,line,title,ready:x&&!x.hold&&a.ready}
}
function previewOffer(save=false){
 const {copy:c,status,line,title,ready}=offer()
 if(save&&ready){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([['Bottopia Local',title,...c,line,status].join('\n\n')],{type:'text/plain;charset=utf-8'}));a.download='Bottopia-quote-'+(branch+1)+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);return}
 return modal(t('1회 제작 견적','One-time quote'),`<p>${esc(title)}<br>${c[0]}</p><h3>${c[1]}</h3><strong>${c[2]}</strong><p>${c[3]}</p><p>${c[4]}</p><div class="loc-call"><b>${line}</b><br>${status}</div><p>${c[5]}</p>${ready?cta('saveOffer',t('견적 초안 저장','Save draft quote')):cta(calc()&&!calc({...d,fee:'110000',media:'0'}).hold?'step1':'step0',t('조건 다시 확인','Review details'))}`,'loc-dialog loc-quote')
}

function showcase(){
 const name=t('야간요괴민원처리반 외전 · 짚신 1편','Night Shift · Straw Sandals, Part 1')
 modal(name,`<video aria-label="${name}" controls playsinline preload="metadata" poster="/films/goblin.webp" src="/films/goblin.mp4"></video>
 <a target="_blank" rel="noopener noreferrer" href="https://www.instagram.com/bot.topia/reel/DhhOUG5TvtF/">${t('인스타그램에서 보기','View on Instagram')}${ico('ArrowUpRight',16)}</a>`,'loc-showcase')
 const player=$('video',pop)
 player.play().catch(()=>{})
 pop.addEventListener('close',()=>player.pause(),{once:true})
}
function hero(){
 return `<section class="loc-hero v${look}"><img src="${raw[pics[look]]}" alt=""><div class="loc-stage">
 <div class="loc-lead"><div class="loc-brand"><i></i>Bottopia Local</div><h1>${t('빈자리, 광고로<br>채워도 될까요?','Is promoting that<br>open slot worth it?')}</h1>
 <p>${t('광고비를 쓰기 전에, 몇 명이 더 와야 이익이 날지 계산해 보세요.','See how many paid visits it takes to cover your costs.')}</p>
 <div class="loc-actions">${cta('begin',t('우리 매장 계산하기','Check my costs'))}${btn('nav:home',t('창작실 열기','Open Studio')+ico('ArrowUpRight',16),'loc-ghost')}<a class="loc-ad-link" href="/ads" target="_blank" rel="noopener noreferrer">${t('광고 스튜디오','Ad Studio')}${ico('ArrowUpRight',16)}</a></div></div>
 ${click('goblin',`<span><img src="/films/goblin.webp" alt="">${ico('CirclePlay',22)}</span><b>${t('도깨비 · 짚신 1편','Goblin · Part 1')}<small>01:18</small></b>`,'loc-feature','aria-haspopup="dialog"')}
 <div class="loc-pager">${click('film',ico("CirclePlay",21)+t(['컬러 룩','살롱 투어','바버숍'][look],['Color','Salon tour','Barbershop'][look])+' · '+t('15초 만들기','Make a 15s clip'),'loc-play')}<em>0${look+1} <span>/ 03</span></em>${['prev','next'].map((x,j)=>click(x,ico(j?'ChevronRight':'ChevronLeft',17),'loc-round','aria-label="'+(j?t('다음 사진','Next photo'):t('이전 사진','Previous photo'))+'"')).join('')}</div>
 </div></section>`
}
function workspace(){
 const tabs=steps()
 return `<div role="navigation" class="loc-tabs" aria-label="${t('매장 도구','Store tools')}"><div>${tabs.map((s,i)=>click('step'+i,ico(['ChartNoAxesCombined','Store','MessageCircle','ClipboardList','Layers'][i],17)+s,'','aria-current="'+(step===i?'page':'false')+'"')).join('')}</div>${shop()}</div>
 <section class="loc-body ${step===4?'all':''}">${step===4?branches():`<div class="loc-form">${[calcFields,infoFields,messages,resultsFields][step]()}</div><div id="loc-readout" aria-live="polite">${[budget,info,letter,result][step]()}</div>`}</section>
 <div class="loc-help"><span>${t('예시 변경 또는 새로고침 시 입력값이 초기화됩니다.','Changing examples or refreshing resets inputs.')}</span>${click('bot',boto7.face(20)+t('보토에게 물어보기','Ask Boto'),'loc-reset')}</div>`
}
function studios(){return `<section class="loc-studio"><div class="loc-head"><h2>${t('원하는 장면부터 만들기','Start with a scene')}</h2>${btn('nav:home',t('창작실 전체','Explore Studio')+ico('ArrowUpRight',16),'loc-reset')}</div><div>${[['27','v6:image','이미지','Image'],['cityStill','v6:video','영상','Video'],['166','nav:canvas','캔버스','Canvas'],['poster','nav:promote','광고','Ads']].map(([img,link,ko,en])=>btn(link,`<img src="${raw[img]}" alt=""><b>${t(ko,en)}${ico('ArrowUpRight',18)}</b>`,'loc-art')).join('')}</div></section>`}
function view(){
 document.title='Bottopia Local · '+t('매장 손익과 홍보','Store marketing')
 app.innerHTML=`<div id="loc">${hero()}<div class="loc-wrap"><div id="loc-work">${workspace()}</div><div class="loc-offer"><img src="${raw.look7}" alt=""><div><h2>${t("매장 정보 점검과 15초 영상 한 편","A listing check and a 15s video")}</h2><p>${t("매장 사진으로 제작 · 수정 1회 · 광고비 없음","One photo edit · one revision · no media spend")}</p></div>${cta('offer',t('11만 원 견적 보기','Preview ₩110k quote'))}</div>${studios()}<footer>Bottopia Studio　 /　 Local　<span>${t('체험 중에는 발송·광고 집행·결제가 진행되지 않습니다','Demo · no sending, ad delivery or billing')}</span></footer></div></div>`
 const el=$('#loc')
 el.oninput=e=>{
  const f=e.target,k=f.dataset.local
  if(!k||!Object.hasOwn(d,k))return
  if(['name','service','region'].includes(k)&&f.value!==display(d[k]))clearResults()
  d[k]=f.inputMode==="numeric"&&/^\d{1,3}(,\d{3})+$/.test(f.value)?f.value.replaceAll(",",""):f.value
  if(['name','service','price','listed','book','close','last','mins','buffer','seats'].includes(k))d.agreed=false
  if(k==='name')$('#loc-select').options[branch].textContent=(text(d.name)||named()[branch])+' · '+t('예시','Demo')
  refresh()
 }
 el.onfocusin=e=>{const f=e.target;if(f.dataset.local&&f.inputMode==='numeric'&&ok(d[f.dataset.local]))f.value=d[f.dataset.local]}
 el.onfocusout=e=>{const f=e.target;if(f.dataset.local&&f.inputMode==='numeric'&&ok(d[f.dataset.local]))f.value=int(+d[f.dataset.local])}
 el.onchange=e=>{
  const f=e.target
  if(f.id==='loc-select')switchTo(Number(f.value))
  if(f.id==='loc-check'){d.agreed=f.checked;refresh();$('#loc-check')?.focus({preventScroll:true})}
  if(f.id==='loc-img')photo(f.files[0])
 }
}
function refresh(){const el=$('#loc-readout');if(el)el.innerHTML=[budget,info,letter,result][step]()}
function paint(toTop=false){
 const el=$('#loc-work');if(!el)return
 el.innerHTML=workspace();const tab=$('.loc-tabs [aria-current=page]');if(tab)tab.parentElement.scrollLeft=Math.max(0,tab.offsetLeft-tab.parentElement.offsetLeft-12)
 if(toTop){let y=el.getBoundingClientRect().top+scrollY-bar.offsetHeight;scrollTo(0,Math.max(0,y))}
}
function switchTo(i){branch=i;d=states[i];step=0;paint(true)}
async function photo(f){
 if(!f)return
 if(f.size>8e6||!['image/png','image/jpeg','image/webp'].includes(f.type))return toast(t('8MB 이하의 JPG, PNG, WebP를 선택하세요.','Use a JPG, PNG or WebP up to 8 MB.'))
 const target=d
 try{const pic=await createImageBitmap(f);pic.close();target.photo=await new Promise((yes,no)=>{let r=new FileReader();r.onload=()=>yes(r.result);r.onerror=no;r.readAsDataURL(f)});if(target===d&&route==='local'){step=2;paint(true)}}catch{toast(t('사진을 확인해 주세요.','Check the photo.'))}
}
function action(k){
 if(k==='goblin')return showcase()
 if(k==='offer'||k==='saveOffer')return previewOffer(k==='saveOffer')
 if(k==='back'){step=2;go('local');paint(true);return}
 if(k==='bot'){
 const v=calc(),a=audit()
 return modal(t('보토의 점검 메모','Boto · checks'),`<p>${!v?t('가격과 빈자리 수를 먼저 입력하세요.','Enter amounts and capacity first.'):v.hold?t(`필요한 예약은 ${v.target}건, 가능한 자리는 ${v.left}개입니다. 유료 홍보는 보류하세요.`,`You need ${v.target} bookings for ${v.left} slots. Hold paid promotion.`):t(`추가 결제 ${v.need}건이 본전입니다. 자연 유입과 대기 고객으로 채워질 자리를 확인해 보세요.`,`${v.need} paid visits to break even. Count your waitlist and organic traffic first.`)}</p><p>${a.ready?t('매장 확인을 마쳤습니다. 발송 전 시간대를 다시 확인하세요.','Listing reviewed. Check the slot again before contacting anyone.'):t('점주가 가격과 마지막 예약 시각을 확인해야 안내 초안을 만들 수 있어요.','Confirm price and last start time before drafting.')}</p>${cta('step'+(!v||v.hold?0:a.ready?2:1),t('확인하러 가기','Review'))}`,'loc-dialog')
 }
 if(k==='prev'||k==='next'){look=(look+(k==='next'?1:2))%3;$('.loc-hero').outerHTML=hero();$('.loc-hero [data-a="local:'+k+'"]').focus({preventScroll:true});return}
 if(k==='film'){
 const base=dxNew(),heroEntry=step!==2||!d.photo
 Object.assign(base,{store:text(display(d.name))||t('우리 살롱','Salon'),region:text(display(d.region)),sector:text(display(d.service))||t('헤어 스타일링','Hair styling'),lines:t(['나를 위한 시간','새로운 헤어 스타일','예약 가능 시간을 확인하세요'],['Time for you','A fresh style','Your next visit']),goal:0,photo:heroEntry?raw[pics[look]]:d.photo,design:'A',isExample:heroEntry,local15:true})
 return p12.fromLocal(base)
 }
 if(k==='copy'){const s=draft().body;if(!s){refresh();return}if(s)navigator.clipboard?.writeText(s).then(()=>toast(t('초안을 복사했어요','Copied'))).catch(()=>toast(t('본문을 선택해 복사해 주세요','Select text to copy')));return}
 if(k==='summary')return report()
 if(k==='remove'){d.photo='';paint();return}
 if(k==='align'){d.listed=d.book=d.price;d.agreed=false;paint();return}
 if(k.startsWith('branch'))return switchTo(+k.at(-1))
 if(k.startsWith('msg')){d.template=+k.at(-1);paint();return}
 if(k==='begin'||k.startsWith('step')){closePop();step=k==='begin'?0:+k.at(-1);paint(true);if(k==='begin'){$('[data-local="margin"]')?.focus({preventScroll:true});$('[data-local="margin"]')?.select()}return}
 if(['lite','cut','color','restore'].includes(k)){
 if(['requested','booked','returning','baseline','paid','via','when','note','photo'].some(key=>d[key]!=='')&&!confirm(t('예시를 바꾸면 이 지점의 일시·실적·메모·사진이 초기화됩니다. 계속할까요?','This resets the time, results, notes and photo for this location. Continue?')))return
 if(k==='restore'){states[branch]=samples()[branch];d=states[branch];paint();return}
 clearResults()
 const x=seed(),old=['cut','color'].includes(k)
 for(const key of ['fee','media','seats','margin','wait','rate','repeat'])d[key]=x[key]
 if(old)Object.assign(d,{margin:k==='cut'?'20000':'50000',seats:'18',fee:'330000',media:'70000'})
 if(k!=='restore'){d.service=k==='cut'?'디자인 커트':'전체 염색';d.price=d.book=k==='cut'?'30000':'95000';d.listed=d.price;d.mins=k==='cut'?'30':'80';d.buffer=k==='cut'?'0':'10';d.last=k==='cut'?'19:30':'18:30'}
 d.agreed=false;paint();return
 }
}
return {view,action,photo,calc,audit}
})()
