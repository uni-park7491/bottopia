const lead=()=>t('광고 시작하기','Plan an ad');
const dxGoals=()=>[t('예약 늘리기','More bookings'),t('매장 방문 늘리기','More visits'),t('상품 판매 늘리기','More sales'),t('상담 후 결정','Not sure')];
const dxAds=()=>[
 ['walk','119',t('반려동물용품점','Pet supply shop'),t('겨울 신상품을 매장에서 입어 보게 하고 싶어요.','Bring people in for winter jacket fittings.'),1,t('겨울 신상품','Winter collection')],
 ['bloom','123',t('헤어 살롱','Hair salon'),t('평일 오후에 비는 예약을 채우고 싶어요.','Fill the empty weekday afternoon appointments.'),0,t('평일 커트 예약','Weekday haircuts')],
 ['drops','demo',t('뷰티 브랜드','Beauty brand'),t('신제품을 소개하고 구매 페이지로 연결하고 싶어요.','Introduce a new serum and send viewers to our shop.'),2,t('신제품 출시','New serum')],
 ['sun','55',t('사진관','Portrait studio'),t('야외 프로필 촬영 예약을 받고 싶어요.','Book my outdoor portrait sessions.'),0,t('야외 프로필','Outdoor portraits')],
 ['coffee','cafe',t('카페','Café'),t('점심을 먹은 손님에게 아이스 라테를 소개하고 싶어요.','Bring in the lunch crowd for an iced latte.'),1,t('시그니처 라테','Signature latte')],
 ['bread','bread',t('베이커리','Bakery'),t('빵 나오는 시간에 맞춰 손님이 찾아오면 좋겠어요.','Bring people in when the croissants come out of the oven.'),1,t('갓 구운 크루아상','Fresh croissants')],
 ['track','run',t('러닝 클래스','Running club'),t('함께 아침을 달릴 첫 수업 참가자를 모집하고 싶어요.','Fill the first morning running class.'),0,t('첫 수업 모집','First class')],
 ['plate','pasta',t('레스토랑','Restaurant'),t('평일 점심에 새로 선보이는 파스타를 알리고 싶어요.','Introduce our new weekday pasta special.'),1,t('점심 신메뉴','Lunch special')],
 ['bouquet','flowers',t('꽃집','Florist'),t('이번 주에만 준비한 꽃다발을 예약받고 싶어요.','Take preorders for this week’s limited bouquet.'),0,t('꽃다발 예약','Bouquet preorders')]
];
const dxClean=s=>String(s||'').replace(/[\u0000-\u001F\u007F\u2028-\u202e\u2066-\u2069]+/g,' ').trim().toWellFormed();

let dxState=null,dxStep=0,dxReceipt=null,dxEditing=null,dxBusy=false,dxDB=null,dxOffline=false;
const dxFee=120000,dxTable='briefs',dxCache=new Map();
const dxWon=n=>Number.isFinite(n)?n.toLocaleString('ko-KR')+t('원',' KRW'):'—';
const dxTxt=(s,n=120)=>dxClean(s).slice(0,n).toWellFormed();
const dxDays=()=>t(['모든 요일','평일','주말','월요일','화요일','수요일','목요일','금요일','토요일','일요일'],['Any day','Weekdays','Weekends','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']);
const dxTimes=()=>t(['시간 무관','06:00 – 11:00','11:00 – 14:00','14:00 – 18:00','18:00 – 22:00','22:00 – 06:00'],['Any time','6–11 am','11 am–2 pm','2–6 pm','6–10 pm','10 pm–6 am']);
const dxNew=()=>({id:'BT-'+crypto.randomUUID().slice(0,8).toUpperCase(),createdAt:new Date().toISOString(),channel:'auto',service:'assisted',margin:'',store:'',region:'',goal:-1,day:0,time:0,sector:'',industry:'',link:'',memo:'',budget:'120000',sample:-1,template:-1,design:'',headline:'',lines:[],tall:false,image:'',photo:'',logo:'',isExample:false,reference:'',previous:''});
const dxDemo=()=>t('미리보기에서는 광고가 나가거나 비용이 청구되지 않습니다.','Preview only. No ads will run and no charges apply.');
const dxDigits=v=>/^\d{1,3}(?:,\d{3})+$/.test(v.trim())?v.trim().replaceAll(',',''):v.trim();
const dxFormatted=v=>Number.isFinite(dxMoney(v))?fmt(dxMoney(v)):v.budget;
function dxClearError(){
 $$('.dx-wrap [aria-invalid=true]').forEach(el=>{el.removeAttribute('aria-invalid');el.removeAttribute('aria-describedby')});
 $$('.dx-wrap .dx-inline-error').forEach(el=>el.remove());
 const e=$('#dx-error');if(e)e.textContent=''
}
document.addEventListener('focusin',e=>{if(e.target.id==='dx-budget'&&dxState&&dxMoney(dxState)){e.target.value=dxState.budget;e.target.select()}});
document.addEventListener('focusout',e=>{if(e.target.id==='dx-budget'&&dxState)e.target.value=dxFormatted(dxState)});
const dxPackage=()=>t('이미지 3안 × 2규격 · 총 6장','3 image concepts × 2 sizes · 6 files');
const dxMoney=x=>/^\d{1,9}$/.test(x.budget)&&Number(x.budget)>0?+x.budget:null;
const dxType=x=>x.design?t('선택한 시안 ','Design ')+x.design+' · '+(x.tall?'9:16':'4:5'):x.isExample?t('업종 예시','Example ad'):t('참고 자료','Reference');
const dxImg=s=>typeof s==='string'&&/^data:image\/(?:jpeg|webp|png);base64,[a-zA-Z0-9+/]+=*$/.test(s);
const dxLogo=s=>typeof s==='string'&&s.length<=350000&&s.startsWith('data:image/png;base64,iVBORw0KGgo')&&dxImg(s);
const dxVideo=s=>typeof s==='string'&&/^data:video\/(?:mp4|webm|quicktime);base64,[a-zA-Z0-9+/]+=*$/.test(s);
const dxData=blob=>new Promise((ok,bad)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>bad(r.error);r.readAsDataURL(blob)});
const dxFieldError=message=>{const e=$('#dx-error');if(e){e.textContent=message;e.scrollIntoView({block:'nearest'})}else toast(message)};
const dxDate=s=>new Date(s).toLocaleString(lang==='ko'?'ko-KR':'en-US',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
function dxBrief(x=dxState){
 const media=dxMoney(x);
 return {schema:'bottopia.request.v9',plan:planExport(x),simulation:true,requestId:x.id,lang,store:dxClean(x.store),region:dxClean(x.region),goal:dxGoals()[x.goal],product:dxClean(x.sector),industry:dxClean(x.industry),when:[dxDays()[x.day],dxTimes()[x.time]],currency:'KRW',fee:planFee(x),budget:media,total:planAmount(x),days:7,concepts:planChannel(x)==='meta'?3:null,sizes:planChannel(x)==='meta'?['4:5','9:16']:[],details:{...x,film14:undefined},movieStoredSeparately:!!adfilm14.get(x)};
}
function dxStore(){
 if(!dxDB)dxDB=new Promise(resolve=>{
  const req=indexedDB.open('BottopiaV9LocalRequests',1);
  req.onupgradeneeded=()=>req.result.createObjectStore(dxTable,{keyPath:'id'});
  req.onsuccess=()=>resolve(req.result);
  req.onerror=req.onblocked=()=>resolve(null);
 }).catch(()=>null);
 return dxDB;
}
async function dxDisk(record){
 const d=await dxStore();
 if(!d)throw Error('storage');
 return new Promise((ok,bad)=>{
  const tx=d.transaction(dxTable,record?'readwrite':'readonly'),s=tx.objectStore(dxTable),q=record?s.put(record):s.getAll();
  tx.oncomplete=()=>ok(q.result);tx.onerror=tx.onabort=()=>bad(tx.error)
 });
}
async function dxSave(x){
 const row=structuredClone(x);
 try{await dxDisk(row);dxOffline=false}catch{dxOffline=true;row.temporary=true}
 dxCache.set(row.id,row);
 return row;
}
function dxOpen(n=-1,art=null){
 if(art)return takeArt(art.id);
 if(Number.isInteger(n)&&dxAds()[n])return dxExample(n);
 if(!dxState)dxState=dxNew();
 dxStep=0;go('order');
}
// Convert only reviewed catalog media into the portable data URL used by ad
// drafts. Saved plans can then be reopened after an asset version changes.
async function dxCatalogData(src) {
 if(dxImg(src)||dxVideo(src))return src;
 if(typeof src!=='string'||!src.startsWith('/boto/')||!Object.values(raw).includes(src))throw Error('unknown media');
 const res=await fetch(src,{mode:'same-origin',credentials:'omit',redirect:'error'});
 if(!res.ok)throw Error('media unavailable');
 const file=await res.blob();
 if(!file.size||file.size>10000000)throw Error('media size');
 const data=await dxData(file);
 if(!dxImg(data)&&!dxVideo(data))throw Error('media format');
 return data;
}
async function dxExample(n){
 const a=dxAds()[n];if(!a||dxBusy)return;
 dxBusy=true;
 try{
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
  let data;
  try{if(!await btMeeting.cover(n,canvas))throw Error();data=canvas.toDataURL('image/jpeg',.93)}catch{data=await dxCatalogData(n===0?raw.walk:n===2?raw.pack:get(a[1]).poster)}
  const x=dxNew();
  Object.assign(x,{sample:n,template:n,goal:a[4],industry:a[2],sector:a[5],headline:dxTxt(canvas.dataset.headline||a[5],200),isExample:true,image:data,reference:a[3]});
  dxState=x;dxStep=0;go('order');
 }catch{toast(t('예시를 불러오지 못했습니다.','Could not open this example.'))}finally{dxBusy=false}
}
async function takeArt(id){
 const a=get(id);if(!a||dxBusy)return;
 dxBusy=true;
 try{
  const selectedRoute=route,dialog=pop.firstElementChild;
  const src=a.blob?await dxData(a.blob):await dxCatalogData(a.src);
  if(route!==selectedRoute||pop.firstElementChild!==dialog)return;
  if(!dxImg(src)&&!dxVideo(src))throw Error('media');
  const n=id==='walk'?0:id==='serum'?2:dxAds().findIndex(row=>row[1]===id);
  const x=dxNew();
  Object.assign(x,{image:src,headline:dxTxt(a.recipe?.title||nameOf(a)),reference:dxTxt(promptOf(a),260),isExample:!a.blob});
  if(n>=0)Object.assign(x,{industry:dxAds()[n][2],sector:dxAds()[n][5],goal:dxAds()[n][4],sample:n});
  dxState=x;dxStep=0;go('order');
 }catch{toast(t('이 자료를 열 수 없습니다. 다른 자료를 선택해 주세요.','Could not read this reference. Please choose another.'))}finally{dxBusy=false}
}
function batchRequest(o){
 const x=dxEditing===dxState?.id?dxState:dxNew();
 const ad=dxAds()[o.sample];
 if(o.logo!==undefined&&o.logo!==''&&!dxLogo(o.logo))return toast(t('로고 파일을 확인한 뒤 다시 시도해 주세요.','Check the PNG logo and try again.'));
 if(!dxImg(o.image))return toast(t('시안을 다시 선택해 주세요.','Select your design again.'));
 delete x.film14;Object.assign(x,{store:dxTxt(o.store,65),sector:dxTxt(o.sector),industry:dxTxt(o.industry||ad?.[2]),goal:[0,1,2].includes(o.goal)?o.goal:-1,memo:dxEditing===x.id?x.memo:'',sample:o.sample??-1,template:o.template??o.sample??-1,design:o.design||'',headline:dxTxt(o.headline,200),lines:Array.isArray(o.lines)?o.lines.slice(0,3).map(s=>dxTxt(s,200)):[],image:o.image,photo:dxImg(o.photo)?o.photo:'',logo:o.logo||'',isExample:!!o.isExample,tall:!!o.tall,reference:''});
 dxState=x;dxEditing=null;dxStep=0;go('order');
}
function dxReference(x,edit=false){
 if(!x.image)return edit?`<button class="dx-drop" data-a="dx-photo">${ico('ImagePlus',23)}<span><b>${t('매장 사진 추가','Add a shop photo')}</b><small>${t('선택 · JPG, PNG, WebP 한 장','Optional · One JPG, PNG or WebP')}</small></span>${ico('Plus',19)}</button>`:`<p>${t('참고 자료 없음 · 제작 전 사진과 사용 권한을 확인합니다.','No reference yet. Photos and usage rights would be checked before production.')}</p>`;
 const title=x.headline||dxType(x);
 return `<div class="dx-ref"><button class="dx-thumb" data-a="dx-zoom:${x.id}" aria-label="${t('자료 크게 보기','Preview reference')}">${dxVisual(x)}<i>${ico('Expand',14)}</i></button>
 <div><small>${dxType(x)}${x.isExample&&x.design?' · '+t('예시 자료','Sample'):''}</small><h3>${esc(title)}</h3><p>${esc([x.industry,x.sector].filter(Boolean).join(' · '))}</p>
 ${x.reference?`<p>${esc(x.reference)}</p>`:''}
 <small>${x.photo?t('선택 시안과 축소 원본을 함께 보관합니다.','Selected artwork and resized source included.'):t('광고 계획에 이 자료를 포함합니다.','Included in this plan.')}</small>
 ${x.logo&&dxLogo(x.logo)?`<span class="dx-logo-proof"><img alt="" src="${x.logo}">${t('매장 로고 포함','Shop logo included')}</span>`:''}
 ${edit?`<div class="dx-actions">${x.design?btn('dx-design',t('시안 수정','Edit design'),'dx-text','Pencil'):btn('dx-photo',t('사진 교체','Replace photo'),'dx-text','ImagePlus')}${btn('dx-unset',t('자료 빼기','Remove'),'dx-text')}</div>`:''}</div></div>`;
}
const dxVisual=(x,play=false)=>x.image?(x.image.startsWith('data:video/')?`<video src="${x.image}" muted playsinline preload="metadata" ${play?'controls':''}></video>`:`<img alt="${esc(x.headline||dxType(x))}" src="${x.image}">`):ico('Image',24);
const dxRow=(k,v)=>`<div class="dx-row"><span>${k}</span><b>${v}</b></div>`;
function dxQuote(x,edit=false){
 const b=dxMoney(x);
 return `<section class="dx-price p9-quote"><div class="dx-topline"><h2>${t('7일 예상 비용','7-day estimate')}</h2><span class="dx-tag">${t('예시 견적','Example')}</span></div>
 ${edit?planOptions('service',planNames(),x.service,'p9-service'):dxRow(t('운영 방식','Service'),planName(x))}
 <div class="p9-pack" id="p9-pack">${planPack(x)}</div>
 <div class="dx-cost">
 ${edit?`<label class="dx-row" for="dx-budget"><span>${t('매체 예산','Media budget')}</span><b class="dx-cash"><input id="dx-budget" data-dx="budget" inputmode="numeric" maxlength="11" value="${esc(dxFormatted(x))}" aria-label="${t('7일 매체 예산 (원)','7-day media budget (KRW)')}">${t('원','KRW')}</b></label><div class="dx-funds">${[60000,120000,240000].map(v=>btn('dx-amount:'+v,dxWon(v),'dx-choice','','aria-pressed="'+(b===v)+'"')).join('')}</div>`:dxRow(t('매체 예산','Media budget'),dxWon(b))}
 <div class="dx-row"><span id="p9-feetitle">${x.service==='self'?t('운영 대행료','Management fee'):t('제작·운영비','Creative & management')}</span><b id="p9-fee">${dxWon(planFee(x))}</b></div>
 <div class="dx-total"><span>${t('총 예상 비용','Estimated total')}</span><strong id="dx-total" aria-live="polite">${dxWon(planAmount(x))}</strong></div>
 <small id="p9-note">${planPriceNote(x)}</small></div>
 ${edit?`<details class="p9-calc" ${x.margin?'open':''}><summary>${ico('ChartLine',18)}${t('손익분기점 계산','Calculate break-even')}${ico('ChevronDown',17)}</summary>
 <label class="dx-field"><span>${t('판매가에서 재료비 등을 뺀 금액 (건당 원)','Margin per sale in KRW, after variable costs')}</span><input id="dx-margin" data-dx="margin" inputmode="numeric" maxlength="11" value="${esc(x.margin)}" placeholder="${t('예) 30,000','e.g. 30,000')}"></label>
 <p id="p9-break" aria-live="polite">${planBreak(x)}</p></details>`:x.margin?'<div class="p9-tip">'+planBreak(x)+'</div>':''}</section>`;
}
function dxFields(x){
 if(x.p12)return pricePanel12(x);
 const field=(k,label,ph,n=65)=>`<label class="dx-field"><span>${label}</span><input id="dx-${k}" data-dx="${k}" value="${esc(x[k])}" maxlength="${n}" placeholder="${esc(ph)}" autocomplete="off"></label>`;
 const choose=(k,label,values)=>`<label class="dx-field"><span>${label}</span><select data-dx="${k}" id="dx-${k}">${opts(values.map((s,i)=>[i,s]),x[k])}</select></label>`;
 return `<section class="dx-box p9-fields">
 <div class="p9-line"><h2>${t('가게 정보','Business details')}</h2>${btn('dx-salon',t('미용실 예시','Salon example'),'p9-link','RotateCcw')}</div>
 <label class="dx-field p9-url"><span>${t('매장이나 예약 페이지 주소 (선택)','Website or booking link (optional)')}</span><div>${ico('Link',18)}<input type="url" id="dx-link" data-dx="link" value="${esc(x.link)}" maxlength="350" autocomplete="off" placeholder="https://…"></div></label>
 <small id="p9-destination">${x.link&&dxLink(x.link)?esc(new URL(x.link).hostname)+' · '+t('도착 주소로 사용','Destination'):t('링크가 없으면 가게 정보를 직접 입력하세요.','No link? Enter your details below.')}</small>
 <div class="dx-pair">${field('store',t('가게 또는 브랜드 이름','Business name'),t('예) 연희미용실','e.g. Sunny Salon'))}${field('region',t('지역','Area'),t('예) 서울 연희동','e.g. Seattle'))}</div>
 ${field('sector',t('알릴 상품이나 서비스','Product or service'),t('예) 평일 오후 커트 예약','e.g. Weekday haircut appointments'),120)}
 <div class="p9-goal">${t('광고 목표','Goal')}</div><div class="dx-choices">${dxGoals().map((label,i)=>btn('dx-goal:'+i,label,'dx-choice','','aria-pressed="'+(x.goal===i)+'"')).join('')}</div>
 <div class="p9-group">${planChannelBar(x)}</div>
 <details class="dx-more p9-extra" ${x.image||x.memo||x.industry||x.time||x.day?'open':''}><summary>${t('사진, 일정과 요청 사항','Photos, schedule and notes')}<small>${t('선택','Optional')}</small>${ico('ChevronDown',17)}</summary>
 ${dxReference(x,true)}<input hidden type="file" id="dx-upload" accept="image/png,image/webp,image/jpeg">
 ${field('industry',t('업종','Industry'),t('예) 미용실','e.g. Salon'),120)}
 <div class="dx-pair">${choose('day',t('집중 홍보 요일','Preferred days'),dxDays())}${choose('time',t('희망 시간대','Preferred time'),dxTimes())}</div>
 <label class="dx-field"><span>${t('요청 사항','Notes')}</span><textarea data-dx="memo" maxlength="350" placeholder="${t('가격, 행사 기간, 피해야 할 문구 등','Price, dates or words to avoid')}">${esc(x.memo)}</textarea></label>
 <small>${t('고객 명단이나 결제 정보는 적지 마세요.','Leave out personal and payment data.')}</small></details></section>`;
}
function dxSummary(x){
 return `<section class="dx-box"><div class="dx-topline"><h2>${esc(x.store)}</h2><span class="dx-tag">${x.approvedAt?esc(x.id):t('검토 중','Review')}</span></div>

 ${planSummary(x)}
 ${x.image?dxReference(x):''}
 <div class="dx-list">${[[t('업종','Industry'),x.industry],[t('상품·서비스','Offer'),x.sector],[t('목표','Goal'),dxGoals()[x.goal]],[t('지역','Area'),x.region],[t('희망 시간','When'),dxDays()[x.day]+' · '+dxTimes()[x.time]],[t('링크','Link'),x.link],[t('요청 사항','Notes'),x.memo],[t('이전 계획','Previous plan'),x.previous]].filter(([,v])=>v).map(([k,v])=>dxRow(k,esc(v))).join('')}</div>
 <div class="dx-info">${t('게재 전에는 광고 계정과 결제 수단을 연결하고, 소재와 지출 조건을 승인한 뒤 매체에 심사를 요청해야 합니다.','To launch later, connect an ad account and billing, approve the creative and budget, then submit for platform review.')}</div></section>`;
}


function dxHistory(){
 return {briefId:(dxStep===2?dxReceipt:dxState)?.id,briefStep:dxStep}
}
function syncOrderStep(state){
 const saved=dxCache.get(state?.briefId);
 if(saved?.approvedAt){dxReceipt=saved;dxStep=2;return}
 if(dxState)dxStep=state?.briefStep===1&&state.briefId===dxState.id?1:0;
}
function orderPage(){
 if(!dxState&&dxStep!==2)dxState=dxNew();
 const x=dxState,r=dxStep===1,focused=!!(dxStep===2?dxReceipt:x)?.p12;
 const steps=focused?t(['광고 시안','예산 설정','계획 검토'],['Creative','Budget','Review']):t(['목표와 예산','계획 확인','저장'],['Setup','Review','Save']);
 const current=dxStep+Number(focused);
 const stage=`<div class="dx-progress">${steps.map((s,i)=>`<span class="${i===current?'active':''}" ${i===current?'aria-current="step"':''}><i>${i<current?ico('Check',13):i+1}</i>${s}</span>`).join('<em></em>')}</div>`;
 const heading=dxStep===2?t('광고 계획을 저장했습니다','Ad plan saved'):r?t('광고 계획 검토','Review ad plan'):x.p12?t('매체와 예산을 정하세요','Choose a channel and budget'):x.previous?t('다음 광고 준비','Plan your next ad'):t('광고 계획 세우기','Plan your campaign');
 const head=`<div class="dx-heading"><div><h1>${heading}</h1><p>${dxDemo()}</p></div>${stage}</div>`;
 if(dxStep===2&&dxReceipt){
  const y=dxCache.get(dxReceipt.id)||dxReceipt;
  app.innerHTML=`<div class="dx-wrap">${head}<div class="dx-layout">${dxSummary(y)}<aside><section class="dx-box"><div class="dx-icon">${ico('Check',24)}</div>
  <h2>${y.temporary?t('이 창에서만 확인할 수 있어요.','Saved for this session only.'):t('내 광고에서 다시 볼 수 있어요.','Find it under My ads.')}</h2><p>${dxDate(y.approvedAt)} · ${dxWon(planAmount(y))}</p>
  <p>${y.temporary?t('브라우저 저장이 제한됩니다. 닫기 전에 계획 파일을 저장해 주세요.','Storage is unavailable. Download your brief before closing.'):t('계획만 저장했습니다. 운영 요청이나 광고 집행 승인은 전송되지 않았습니다.','Saved locally. No request or launch approval has been sent.')}</p>
  ${y.status==='received'?btn('setup9:'+y.id,linkedAd12(y.id)?adLinkLabel12(y.id):t('매체 설정으로 이어가기','Continue to ad setup'),'dx-primary','ArrowRight'):''}
  ${!y.link&&y.status==='received'&&!linkedAd12(y.id)?`<p class="h12-note">${t('매체 검토에는 매장·상품·예약 페이지 주소가 필요합니다. 주소는 나중에 추가해도 됩니다.','Add a store, product or booking link when you are ready for channel review.')}</p>`:''}
  <div class="dx-actions h12-receipt">${btn('nav:jobs',t('내 광고 보기','View my ads'),'dx-text','Folder')}${reviseAd12(y.id,'dx-text')}</div>
  <div class="dx-actions">${btn('dx-json:'+y.id,t('파일로 저장','Download plan'),'dx-text','Download')}${btn('dx-reuse:'+y.id,t('복사해 시작','Use again'),'dx-text','RotateCcw')}</div></section></aside></div></div>`;return;
 }
 const buttons=r?`<label class="dx-check"><input type="checkbox" id="dx-accept"><span>${t('광고 채널과 예상 비용을 확인했습니다. 이 기기에만 저장합니다.','I checked the channel and cost. Save this plan on my device only.')}</span></label>
 ${btn('dx-approve',(x.service==='self'?t('내 계획 저장','Save my plan'):t('운영 계획 저장','Save brief')),'dx-primary','Check','disabled')}
 <div class="dx-actions">${btn('dx-edit',t('내용 수정','Edit details'),'dx-text','Pencil')}${btn('dx-json',t('파일로 저장','Download plan'),'dx-text','Download')}</div>`:
 `${btn('dx-review',t('광고 계획 보기','Review ad plan')+ico('ArrowRight',19),'dx-primary')}
 <div class="dx-actions">${btn('dx-load',t('계획 불러오기','Load plan'),'dx-text','FolderOpen')}${btn('dx-reset',t('새로 작성','Start over'),'dx-text')}</div>
 <input type="file" hidden id="dx-resume" accept=".json,application/json">`;
 app.innerHTML=`<div class="dx-wrap">${head}<div class="dx-layout">${r?dxSummary(x):dxFields(x)}<aside>${dxQuote(x,!r)}<div id="dx-error" role="alert"></div>${buttons}</aside></div></div>`;
}
function dxCheck(x){
 for(const [k,ok,message] of [
  ['goal',Number.isInteger(x.goal)&&!!dxGoals()[x.goal],t('원하는 결과를 골라 주세요.','Choose a goal.')],
  ['store',dxClean(x.store),t('가게 이름을 알려 주세요.','Enter a business name.')],
  ['region',dxClean(x.region),t('가게나 판매 지역을 알려 주세요.','Enter an area.')],
  ['sector',dxClean(x.sector),t('광고할 상품이나 서비스를 적어 주세요.','Enter a product or service.')],
  ['budget',dxMoney(x),t('광고비는 1원부터 999,999,999원까지 숫자로 입력해 주세요.','Enter a positive media cap in KRW, up to nine digits.')],
  ['margin',!x.margin||(/^\d{1,9}$/.test(x.margin)&&+x.margin>0),t('건당 남는 금액을 양의 정수로 입력하거나 비워 주세요.','Enter a positive amount or leave it empty.')],
  ['link',!dxClean(x.link)||dxLink(x.link),t('추적 정보가 없는 https:// 공개 주소만 넣거나 비워 주세요.','Use a public HTTPS link without tracking parameters or leave it empty.')]
 ]){
  if(ok)continue;
  dxClearError();
  const field=k==='goal'?$('[data-a="dx-goal:0"]'):$('#dx-'+k);
  if(field){
   const details=field.closest('details');if(details)details.open=true;
   const anchor=field.closest('.dx-choices,.dx-field,.dx-row');
   const hint=document.createElement('p');hint.className='dx-inline-error';hint.id='dx-field-error';hint.setAttribute('role','alert');hint.textContent=message;
   anchor.after(hint);
   field.setAttribute('aria-invalid','true');field.setAttribute('aria-describedby',hint.id);field.focus({preventScroll:true});field.scrollIntoView({block:'center'});
  }
  if(!field)dxFieldError(message);return false;
 }
 return true;
}
function dxLink(s){
 try{const u=new URL(s);return /^https:\/\/[^\s\\?#]+$/i.test(dxClean(s))&&u.hostname.includes('.')&&!u.username&&!u.password}catch{return false}
}
const dxStatus=x=>x.status==='closed'?t('모의 종료','Closed simulation'):x.status==='held'?t('모의 보류','Simulation on hold'):planName(x)+' · '+t('저장됨','Saved');
function dxFind(id){return dxState?.id===id?dxState:dxCache.get(id)}
function dxView(x){
 modal(t('내 광고','My ad')+' · '+esc(x.id),`<div class="dx-wrap dx-details"><div class="dx-topline"><span class="dx-tag">${dxStatus(x)}</span><small>${dxDate(x.approvedAt)}</small></div>
 <p>${x.temporary?t('이 창에만 남아 있습니다. 닫기 전에 계획을 파일로 저장하세요.','This plan is only in this tab. Download it before closing.'):t('이 브라우저에 저장한 계획입니다. 매체에 연결되거나 집행되지 않았습니다.','Saved in this browser. No ad account is connected and no campaign has launched.')}</p>
 <div class="dx-actions dx-tools">${x.status==='received'?btn('setup9:'+x.id,adLinkLabel12(x.id),'dx-light','SlidersHorizontal'):''}${btn('measure:'+x.id,t('7일 손익 계산','7-day profit'),'dx-light','ChartLine')}${reviseAd12(x.id,'dx-light')}</div>
 ${dxSummary(x)}
 ${x.image?btn('artboard:'+x.id,t('캔버스에서 열기','Open in canvas'),'dx-text','PanelsTopLeft'):''}
 ${dxQuote(x)}
 <div class="dx-actions">${btn('dx-reuse:'+x.id,t('복사해서 수정','Edit a copy'),'dx-dark','RotateCcw')}${btn('dx-json:'+x.id,t('파일로 저장','Download plan'),'dx-light','Download')}
 ${route!=='jobs'?btn('nav:jobs',t('내 광고 관리','Manage my ads'),'dx-light','Folder'):x.status!=='closed'?btn('dx-hold:'+x.id,x.status==='held'?t('보류 해제','Resume simulation'):t('계획 보류','Put on hold'),'dx-light')+btn('dx-end:'+x.id,t('모의 종료','Close simulation'),'dx-text'):''}</div>
 <small>${t('복사한 계획을 수정해도 원본은 유지됩니다.','Editing the copy keeps this plan intact.')}</small></div>`,'dx-dialog');
 pop.scrollTop=0;
}
function dxSample(){
 modal(t('예시 성과 · 7일','Illustrative results · 7 days'),`<div class="dx-wrap dx-results">
 <span class="dx-tag">${t('가상의 미용실 사례','Sample salon results')}</span>
 <h2>${t('방문당 비용 30,000원','30,000 KRW per verified visit')}</h2>
 <p>${t('제작·운영비와 매체비를 각각 120,000원, 방문을 8건으로 가정했습니다.','Assumes 120,000 KRW for creative and management, 120,000 KRW for media and 8 visits.')}</p>
 <div class="dx-bars"><b>${t('예약 12건','12 bookings')}</b><div><i></i><i></i><i></i><i></i></div>
 ${t(['방문 확인 8건','취소 2건','노쇼 1건','미확인 1건'],['8 verified visits','2 cancellations','1 no-show','1 unverified']).map(s=>`<span>${s}</span>`).join('')}</div>
 ${dxRow(t('총비용 ÷ 확인 방문','Total ÷ verified visits'),t('240,000원 ÷ 8건','240,000 KRW ÷ 8'))}
 <div class="dx-info"><b>${t('광고로 늘어난 방문 수는 미확인입니다.','Incremental visits are unknown.')}</b><p>${t('원래 방문할 손님이 섞여 있을 수 있습니다. 같은 요일·시간대의 비교 자료가 필요합니다.','Some customers may have come anyway. Compare against similar days and time slots without the ad.')}</p></div>
 ${btn('dx-sample-again',t('이 조건으로 계획 세우기','Plan with this example')+ico('ArrowRight',18),'dx-primary')}</div>`,'dx-dialog');
}
async function jobsPage(){
 app.innerHTML=`<div class="dx-wrap"><div class="dx-heading"><div><h1>${t('내 광고','My ads')}</h1><p>${dxDemo()}</p></div><div class="dx-actions h12-job-nav">${adList.length?btn('nav:ads',t('캠페인 관리','Campaigns')+' · '+adList.length,'dx-light','ChartLine'):''}${btn('nav:promote',lead(),'dx-dark','Plus')}</div></div>
 <section class="dx-box"><div class="dx-topline"><h2>${t('저장한 광고 계획','Saved ad plans')}</h2><b id="dx-count"></b></div>
 <div id="dx-jobs" aria-live="polite">${t('기록을 불러오는 중입니다.','Loading local records…')}</div></section>
 <section class="dx-showcase"><div><small>${t('가상 예시 · 미용실 7일 광고','Illustrative example · 7-day salon ad')}</small><h2>${t('예약 12건 중 방문 확인 8건','8 verified visits from 12 bookings')}</h2><p>${t('취소와 미확인 예약을 구분해 방문당 총비용을 확인하세요.','Review costs after excluding cancelled and unverified bookings.')}</p></div>
 ${btn('dx-report',t('예시 성과 보기','View sample results')+ico('ArrowUpRight',17),'dx-light')}</section></div>`;
 const box=$('#dx-jobs');
 try{for(const r of await dxDisk())if(!dxCache.get(r.id)?.temporary)dxCache.set(r.id,r)}catch{dxOffline=true}
 if(!box.isConnected)return;
 const list=[...dxCache.values()].sort((a,b)=>b.approvedAt.localeCompare(a.approvedAt));
 $('#dx-count').textContent=list.length;
 box.innerHTML=list.map(x=>`<div class="dx-job"><button data-a="dx-view:${x.id}" class="dx-item"><span class="dx-mini">${dxVisual(x)}</span><span><small>${dxDate(x.approvedAt)} · ${esc(x.id)}</small><b>${esc(x.store)} · ${esc(x.sector)}</b><p>${planInfo(x).label} · ${esc(x.headline||dxGoals()[x.goal])}</p></span></button>
 <div><span class="dx-tag">${dxStatus(x)}</span><b>${dxWon(planAmount(x))}</b></div>
 <div class="dx-actions h12-job-links">${btn('dx-view:'+x.id,t('상세 보기','Details'),'dx-light')}${x.status==='received'?btn('setup9:'+x.id,adLinkLabel12(x.id),'dx-dark','ArrowRight'):btn('dx-reuse:'+x.id,t('복사해 시작','Use again'),'dx-dark','RotateCcw')}</div></div>`).join('')||`<div class="dx-empty">${ico('FolderOpen',29)}<b>${t('첫 광고를 준비해 보세요.','No saved plans yet.')}</b><p>${t('가게 정보와 예산을 입력하면 광고 계획을 여기서 다시 볼 수 있습니다.','Plans are saved in this browser.')}</p>${btn('nav:batch',t('사진으로 직접 만들기','Design ads from a photo'),'dx-light','Image')}</div>`;
 if(dxOffline||list.some(x=>x.temporary))box.insertAdjacentHTML('afterbegin',`<p class="dx-info">${t('저장 제한이 있습니다. 이 창을 닫기 전에 계획 파일을 내려받으세요.','Storage is limited. Save your brief before closing this tab.')}</p>`);
}
function dxClone(x){
 const fresh=dxNew();
 for(const k in fresh)if(!['id','createdAt','previous'].includes(k))fresh[k]=structuredClone(x[k]??fresh[k]);
 // Retain the photo-first editor only for complete, editable image records.
 if(x.p12===true&&x.template>=0&&x.template<9&&x.design&&x.lines.length===3&&dxImg(x.image)&&(x.sample>=0||dxImg(x.photo)))fresh.p12=true;
 fresh.previous=x.id;dxState=fresh;dxStep=0;go('order');
}
function dxAmount(){
 const b=dxMoney(dxState);
 $('#dx-total').textContent=dxWon(planAmount(dxState));planRefresh();
 $$('[data-a^="dx-amount:"]').forEach(el=>el.setAttribute('aria-pressed',String(b===Number(el.dataset.a.split(':')[1]))));
}
function dxSync(e){
 const el=e.target,k=el.dataset.dx;
 if(!dxState||route!=='order')return;
 if(el.id==='dx-accept'){$('[data-a="dx-approve"]').disabled=!el.checked||dxBusy;return}
 if(!k||dxStep!==0)return;
 dxState[k]=['budget','margin'].includes(k)?dxDigits(el.value):['day','time'].includes(k)?Number(el.value):el.value;
 if(k==='budget')dxAmount();else if(['margin','link'].includes(k))planRefresh();
 if(el.hasAttribute('aria-invalid'))dxClearError();
}
document.addEventListener('input',dxSync);
document.addEventListener('change',async e=>{
 const f=e.target;if(f.dataset.dx||f.id==='dx-accept')return dxSync(e);
 if(!['dx-upload','dx-resume'].includes(f.id)||!f.files?.[0]||dxBusy)return;
 const x=dxState,file=f.files[0];f.value='';dxBusy=true;
 try{
  if(f.id==='dx-upload'){
   if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>20000000)throw Error();
   const pic=await createImageBitmap(file),c=document.createElement('canvas'),s=Math.min(1,1800/Math.max(pic.width,pic.height));
   c.width=Math.max(1,Math.round(pic.width*s));c.height=Math.max(1,Math.round(pic.height*s));c.getContext('2d').drawImage(pic,0,0,c.width,c.height);pic.close();
   if(!f.isConnected)return;
   dxClearMedia(x);x.image=c.toDataURL('image/webp',.94);orderPage();
  }else{
   if(file.size>80000000)throw Error();
   const o=JSON.parse(await file.text()),z=o.details;
   if(!['bottopia.request.v5','bottopia.request.v9'].includes(o.schema)||o.simulation!==true||!z||!/^BT-[A-Z0-9]{8}$/.test(z.id))throw Error();
   for(const [k,m] of Object.entries({store:65,region:65,sector:120,industry:120,headline:200,reference:260,memo:350,link:350,budget:9,design:1,image:75000000,photo:20000000}))if(typeof z[k]!=='string'||z[k].length>m)throw Error();
   if(!z.store.trim()||!z.sector.trim()||!z.region.trim()||!dxMoney(z)||(z.link&&!dxLink(z))||!['','A','B','C'].includes(z.design)||![z.sample,z.template].every(i=>Number.isInteger(i)&&i>=-1&&i<=8))throw Error();
   if(z.logo!==undefined&&z.logo!==''&&(!z.image||!dxLogo(z.logo)))throw Error();
   if((z.image&&!dxImg(z.image)&&!dxVideo(z.image))||(z.photo&&!dxImg(z.photo))||typeof z.isExample!=='boolean'||typeof z.tall!=='boolean'||!Array.isArray(z.lines)||z.lines.length>3||z.lines.some(s=>typeof s!=='string'||s.length>200))throw Error();
   if(![[z.goal,dxGoals()],[z.day,dxDays()],[z.time,dxTimes()]].every(([i,l])=>Number.isInteger(i)&&l[i]))throw Error();
   if(!Object.hasOwn({...planChannels(),auto:true},z.channel??'auto')||!Object.hasOwn(planNames(),z.service??'assisted')||typeof (z.margin??'')!=='string'||!/^\d{0,9}$/.test(z.margin??''))throw Error();
   if(f.isConnected)dxClone(z);
  }
 }catch{if(f.isConnected)dxFieldError(f.id==='dx-upload'?t('20MB 이하의 JPG, PNG, WebP 사진을 선택해 주세요.','Choose a JPG, PNG or WebP under 20 MB.'):t('저장해 둔 모의 의뢰서 파일(.json)을 선택해 주세요.','Choose a saved simulation brief (.json).'))}
 finally{dxBusy=false}
});
function dxClearMedia(x){delete x.film14;Object.assign(x,{sample:-1,template:-1,design:'',headline:'',image:'',photo:'',logo:'',reference:'',lines:[],tall:false,isExample:false})}
async function directAct(a,v){
 const x=dxState,y=dxCache.get(v);
 switch(a){
 case 'dx-salon':case 'dx-service':case 'dx-channel':case 'dx-guide':case 'dx-channel-help':case 'dx-help-close':return planAct(a,v);
 case 'dx-start':return dxOpen();
 case 'dx-art':return takeArt(v);
 case 'dx-like':return dxOpen(Number(v));
 case 'dx-back':if(route==='order'&&dxStep===1){dxStep=0;draw(true)}else go(route==='order'&&dxStep===2?'jobs':'home');break;
 case 'dx-goal':dxClearError();x.goal=Number(v);planRefresh();$$('[data-a^="dx-goal:"]').forEach(el=>{el.setAttribute('aria-pressed',el.dataset.a===a+':'+v);el.removeAttribute('aria-invalid')});$('#dx-error').textContent='';break;
 case 'dx-amount':x.budget=v;$('#dx-budget').value=dxFormatted(x);dxClearError();dxAmount();break;
 case 'dx-load':$('#dx-resume').click();break;
 case 'dx-photo':$('#dx-upload').click();break;
 case 'dx-unset':dxClearMedia(x);orderPage();break;
 case 'dx-design':dxEditing=x.id;try{if(!await btMeeting.restore(structuredClone(x)))throw Error();go('batch')}catch{toast(t('시안을 다시 열지 못했습니다.','Could not reopen the design.'))}break;
 case 'dx-review':if(!dxBusy&&dxCheck(x)){for(const k of ['store','sector','industry','region','link','memo'])x[k]=dxClean(x[k]);try{history.replaceState(navRecord(),'')}catch{}
  dxStep=1;
  try{history.pushState({...navRecord(),...dxHistory(),y:0},'','#order-review')}catch{}
  draw(true)}break;
 case 'dx-edit':
  if(navRecord().briefStep===1&&history.state?.briefStep===1&&history.state?.briefId===x.id){history.back();break}
  dxStep=0;draw(true);break;
 case 'dx-approve':{
  if(dxBusy||dxStep!==1||!$('#dx-accept')?.checked||!dxCheck(x))return;
  dxBusy=true;$('[data-a="dx-approve"]').disabled=true;
  const record=await dxSave({...x,status:'received',approvedAt:new Date().toISOString()});
  dxBusy=false;if(dxState!==x)return;
  dxReceipt=record;dxState=null;dxStep=2;
  if(route==='order'){try{history.replaceState({...navRecord(),...dxHistory(),y:0},'','#order-receipt')}catch{}}
  if(route==='order')draw(true);else if(route==='jobs')jobsPage();break;
 }
 case 'dx-report':dxSample();break;
 case 'dx-sample-again':await dxExample(1);if(dxState){Object.assign(dxState,{store:t('연희미용실 (예시)','Sunny Salon (example)'),region:t('서울 연희동','Yeonhui, Seoul'),day:1,time:3,margin:'30000'});orderPage()}break;
 case 'dx-view':if(y)dxView(y);break;
 case 'dx-reuse':if(y)dxClone(y);break;
 case 'dx-hold':case 'dx-end':{
  if(!y||dxBusy||y.status==='closed')return;
  dxBusy=true;const updated=await dxSave({...y,status:a==='dx-end'?'closed':y.status==='held'?'received':'held',changedAt:new Date().toISOString()});dxBusy=false;
  if(route==='jobs'){await jobsPage();if(pop.open)dxView(updated)}break;
 }
 case 'dx-json':if(y||x)dump(dxBrief(y||x),(y||x).id);break;
 case 'dx-reset':modal(t('새 광고 계획을 작성할까요?','Start a new plan?'),`<div class="dx-wrap"><p>${t('작성 중인 내용이 지워집니다. 저장한 계획은 유지됩니다.','This clears the current draft and keeps saved plans.')}</p><div class="dx-actions">${btn('close',t('취소','Cancel'),'dx-light')}${btn('dx-fresh',t('새로 작성','Start over'),'dx-dark')}</div></div>`,'dx-dialog');break;
 case 'dx-fresh':dxState=null;dxOpen();break;
 case 'dx-zoom':{
  const z=dxFind(v);if(!z)return;
  const back=y?btn('dx-view:'+v,t('상세 보기','Back to details'),'dx-light','ArrowLeft'):'';
  modal(esc(dxType(z)),`<div class="dx-wrap dx-large">${dxVisual(z,true)}<h3>${esc(z.headline)}</h3>${z.photo?`<details><summary>${t('축소 원본 보기','View resized source')}</summary><img alt="" src="${z.photo}"></details>`:''}${z.logo&&dxLogo(z.logo)?`<details><summary>${t('매장 로고 보기','View logo')}</summary><img alt="" src="${z.logo}"></details>`:''}${back}</div>`,'dx-dialog');break;
 }
 }
}
