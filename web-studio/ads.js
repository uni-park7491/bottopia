
let lastCreative14=null;
let adList=readStore('campaignPlans9',[]),currentAd=adList[0]?.key||'demo',step=1,ver=0,reportTab=0;
const stats=()=>({cost:0,views:0,hits:0,orders:0});
const platforms=['Meta','Google','TikTok'];
const money=(n,c)=>new Intl.NumberFormat((c.unit||c.market)==='KR'?'ko-KR':'en-US',{style:'currency',currency:(c.unit||c.market)==='KR'?'KRW':'USD',maximumFractionDigits:(c.unit||c.market)==='KR'?0:2}).format(n||0);
const fmt=n=>n==null?'—':Number(n).toLocaleString('en-US');
const goals=()=>[['sales',t('구매','Sales')],['leads',t('문의·예약','Leads')],['store',t('매장 방문','Store visits')],['visits',t('웹사이트 방문','Website visits')]];
const goalName=c=>goals().find(g=>g[0]===c.goal)?.[1];
const cta=c=>c.goal==='sales'?t('구매하기','Shop now'):c.goal==='leads'?t('문의하기','Contact us'):c.goal==='store'?t('매장 보기','View store'):t('더 알아보기','Learn more');
const region=c=>c.market==='KR'?t('대한민국','South Korea'):t('미국','United States');
const amt=c=>Number.isInteger(+c.daily)&&+c.daily>0&&+c.daily<=999999999&&Number.isInteger(+c.days)&&+c.days>0&&+c.days<=365?money(+c.daily*+c.days,c):'—';
const lines=(rows)=>`<div class="facts">${rows.map(([n,v])=>`<div><span>${n}</span><strong>${v}</strong></div>`).join('')}</div>`;
function example(){
 return {key:'demo',name:t('세럼 출시 캠페인','Serum launch'),market:'KR',goal:'sales',brand:'BOTO',url:'https://bottopia.studio',daily:30000,days:7,platform:'Meta',status:'demo',
 versions:[{id:'serum',text:t('당신을 위한 첫 번째 세럼','Your first serum'),cost:89000,views:18350,hits:396,orders:11},{id:'demo',text:t('하루 한 방울로 시작하세요','Start with one drop a day'),cost:98000,views:22260,hits:648,orders:20}]}
}
const activeAd=()=>adList.find(c=>c.key===currentAd)||example();
const cid=()=>campaign.versions[ver];
function startAd(id,keep=false){
 if(!keep){
  const item=get(id)||get('serum'),isSerum=['serum','demo'].includes(item.id);
  campaign={key:uid(),name:'',market:'KR',place:'both',unit:'KR',googleFormat:item.type==='video'?'youtube':'image',area:'',search:{},source:'none',brand:isSerum?'BOTO':work.brand||'',goal:'sales',url:'',daily:30000,days:7,platform:'Meta',status:'draft',autoBrand:isSerum?'BOTO':'',
  versions:[{id:item.id,text:item.recipe?.title||(isSerum?example().versions[0].text:''),...stats()}]};
  step=1;ver=0
 }else{
  cid().id=id;if(get(id)?.recipe?.title)cid().text=get(id).recipe.title;
  if(step!==1)step=2
 }
 returnAd=false;go('campaign')
}
function targetURL(s){
 try{
 if(!s||/[\s@\\]/.test(s))return;
 let u=new URL(s.includes('://')?s:'https://'+s);
 if(/^https?:$/.test(u.protocol)&&u.hostname.includes('.')&&u.hostname.split('.').every(x=>x.length>0)&&!u.username&&!u.password)return u
 }catch{}
}
// Plans and media live in IndexedDB. The campaign list stores only references and totals.
const linkedAd12=id=>id&&adList.find(c=>c.briefRef===id);
const adLinkLabel12=id=>{
 const c=linkedAd12(id);
 if(!c)return t('매체 설정','Ad setup');
 return c.status==='draft'?t('설정 이어쓰기','Resume setup'):cmRecorded(c)?t('성과 보기','View results'):t('검토본 보기','View campaign')
};
function openAd12(c){
 currentAd=c.key;reportTab=0;
 if(c.status==='draft'){campaign=structuredClone(c);step=1;ver=0;returnAd=false;go('campaign')}
 else go('ads')
}
const reviseAd12=(id,cls='soft')=>btn('p12:revise~'+esc(id),t('새 시안 만들기','Make another ad'),cls,'RotateCcw');
async function bindBrief12(c,slot){
 const id=c.briefRef;
 let x=dxCache.get(id);
 if(!x){
  try{
   const d=await dxStore();
   if(d)x=await new Promise((ok,bad)=>{
    const req=d.transaction(dxTable).objectStore(dxTable).get(id);
    req.onsuccess=()=>ok(req.result);req.onerror=()=>bad(req.error)
   });
   if(x&&!dxCache.has(id))dxCache.set(id,x);
  }catch{/* Campaign metrics remain accessible without IndexedDB. */}
 }
 if(!slot.isConnected)return;
 if(!x){
  slot.innerHTML='<p>'+t('이 브라우저에서 원래 계획을 찾지 못했습니다. 캠페인 기록은 여기서 확인할 수 있습니다.','Original plan unavailable in this browser. Your campaign records are still here.')+'</p>'+btn('nav:jobs',t('내 광고 보기','My ads'),'soft','Folder');
  return
 }
 const matched=Number(c.days)===7&&c.goal===(['leads','store','sales','leads'][x.goal]||'leads')
 slot.innerHTML=`<div><small>${t('연결된 계획','Linked plan')} · ${esc(id)}</small><strong>${esc(x.store)} · ${dxGoals()[x.goal]}</strong></div>
 <div class="h12-actions">${btn('dx-view:'+esc(id),t('계획 상세','View plan'),'soft','Folder')}${matched?btn('measure:'+esc(id),t('7일 손익 계산','7-day profit'),'soft','ChartLine'):'<small>'+t('원래 7일 계획과 목표 또는 기간이 다릅니다.','Objective or dates differ from the original 7-day plan.')+'</small>'}${reviseAd12(id)}</div>`
}
let adSessionOnly12=false;
const adSaveWarning12=()=>t('캠페인 변경 사항이 이 창에만 남아 있습니다. 닫기 전에 보고서를 내려받으세요.','Campaign changes are only in this tab. Download your report before closing.');
function persistAds12(){
 adSessionOnly12=!storeIt('campaignPlans9',adList);
 return !adSessionOnly12
}
function saveDraft(status){
 const copy=JSON.parse(JSON.stringify(campaign));copy.status=status;copy.updatedAt=new Date().toISOString();copy.name=copy.name.trim()||copy.brand.trim()||t('새 캠페인','New campaign');
 adList=[copy,...adList.filter(c=>c.key!==copy.key)];currentAd=copy.key;reportTab=0;
 const saved=persistAds12();
 returnAd=false;campaign=structuredClone(copy);go('ads');
 if(!saved)toast(adSaveWarning12());
 return saved
}
const channelMark=p=>`<i class="channel ch${p}" aria-hidden="true">${p==='Meta'?'∞':p==='TikTok'?'♪':'G'}</i>`;
function adInputEl(key,placeholder='',attrs='',v=campaign[key]){
 const label={url:t('광고를 누르면 열릴 주소','Destination URL'),brand:t('가게·브랜드명','Business name'),name:t('캠페인 이름','Campaign name'),area:t('세부 지역','Area')}[key]||placeholder;
 return `<input data-c="${key}" value="${esc(v)}" aria-label="${esc(label)}" placeholder="${esc(placeholder)}" ${attrs}>`
}
const adSelect=(key,items,aria)=>`<select data-c="${key}" aria-label="${aria}">${opts(items,campaign[key])}</select>`;
function variationTabs(){
 return `<div class="variations">${campaign.versions.map((v,i)=>btn('variant:'+i,(t('소재 ','Creative ')+(i?'B':'A')),'pill '+(ver===i?'on':''),'','aria-pressed="'+(ver===i)+'"')).join('')}${campaign.versions.length===1&&step===2?btn('addB',t('B안 추가','Add B'),'link','Plus'):''}${step===2&&ver===1?ib('removeB','Trash2',t('소재 B 삭제','Remove B')):''}</div>`
}

// Local planning only. Market and billing currency are independent.
const cmSearch=c=>c.platform==='Google'&&c.googleFormat==='search';
const cmVideo=c=>c.platform==='TikTok'||(c.platform==='Google'&&c.googleFormat==='youtube');
const cmFormats=()=>[['search',t('검색 · 텍스트','Search · text')],['image',t('디맨드젠 · 이미지','Demand Gen · image')],['youtube',t('YouTube · 영상','YouTube · video')]];
const cmPlaces=()=>[['both','Instagram · Facebook'],['ig','Instagram'],['fb','Facebook']];
const cmFormat=c=>c.platform==='Meta'?cmPlaces().find(p=>p[0]===(c.place||'both'))[1]:c.platform==='Google'?cmFormats().find(p=>p[0]===c.googleFormat)[1]:t('TikTok · 영상','TikTok · video');
const cmCondition=c=>c.platform==='Meta'?t('페이지와 광고 계정 권한을 확인하고, 선택한 지면에서 사진이나 영상이 잘리지 않는지 확인하세요.','Check Page and ad account access, then preview the crop for each placement.'):cmSearch(c)?t('검색어와 제목 3개, 설명 2개를 준비하세요. 광고를 클릭하면 입력한 주소로 이동합니다.','Prepare keywords, three headlines and two descriptions. Clicks lead to your destination URL.'):c.platform==='TikTok'?t('세로 영상을 권장합니다. 다른 사람의 게시물을 광고하려면 사용 승인을 받으세요.','Vertical video works best. Get permission before promoting another creator’s post.'):cmVideo(c)?t('채널과 영상 사용 권한을 확인한 뒤 일반 동영상 캠페인은 Google Ads에서 설정하세요.','Check video rights and channel access. Set up standard Video campaigns in Google Ads.'):t('이미지와 문구를 조합합니다. 검색 광고를 만들려면 설정에서 검색 형식을 선택하세요.','Pair a visual with copy. For a text ad, choose Search in Setup.');
const cmHint=c=>c.platform==='TikTok'?t('광고 그룹의 일예산은 일반적으로 미화 20달러를 넘어야 합니다. 계정 통화와 최소액을 먼저 확인하세요.','A standard ad group needs more than US$20 per day. Verify the minimum in the billing currency.'):c.platform==='Google'?t('일평균 예산은 날짜별 지출과 다를 수 있습니다. 총액을 제한하려면 캠페인 총예산을 설정할 수 있는지 확인하세요.','Daily spend may vary. Verify support for a campaign total budget before setting a cap.'):t('매체에 지불할 광고비 예상액입니다. 제작비와 운영비는 포함하지 않습니다.','Estimated media spend only. Creative and management fees are separate.');
const cmMeta=c=>c.platform==='Meta'?form(t('노출 위치','Placement'),adSelect('place',cmPlaces(),t('노출 위치','Placement'))):c.platform==='Google'?form(t('광고 형식','Ad format'),adSelect('googleFormat',cmFormats(),t('광고 형식','Ad format'))):'';
const cmCompatible=(c,a)=>!!a&&(c.platform==='Meta'||(cmVideo(c)?a.type==='video':a.type==='image'));
const cmNeed=c=>cmVideo(c)?t('영상 소재를 선택하세요.','Choose a video.'):t('이미지 소재를 선택하세요.','Choose an image.');
const cmLabel=c=>({sales:t('구매','Purchases'),leads:t('문의·예약','Leads'),store:t('매장 방문','Store visits'),visits:t('웹사이트 방문','Website visits')})[c.goal];
const cmFields=()=>['keywords','title1','title2','title3','desc1','desc2'];
const cmSearchName=k=>k==='keywords'?t('검색 키워드','Keywords'):k.startsWith('title')?t('제목 ','Headline ')+k.slice(-1):t('설명 ','Description ')+k.slice(-1);
const cmLen=s=>[...s].reduce((n,x)=>n+(/[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7af\uff01-\uff60]/u.test(x)?2:1),0);
const cmMax=k=>k==='keywords'?160:k.startsWith('title')?30:90;
const cmCount=(k,s)=>k==='keywords'?[...s].length:cmLen(s);
function cmSearchPreview(c){
 let f=c.search||{};
 return `<div class="device cm-search">
 <div class="mockhead"><div><b id="mockbrand">${esc(c.brand||t('브랜드명','Brand'))}</b><small id="mockhost">${esc(targetURL(c.url)?.hostname||t('주소 미입력','No destination'))}</small></div><small>${t('광고','Sponsored')}</small></div>
 <b id="mocktitles">${esc(cmTitles(f))}</b><p id="mockcopy">${esc(cmDescriptions(f))}</p></div>`
}
const cmTitles=f=>[f.title1,f.title2,f.title3].filter(Boolean).join(' · ')||t('검색 광고 제목','Search ad headline');
const cmDescriptions=f=>[f.desc1,f.desc2].filter(Boolean).join(' ')||t('서비스의 특징과 혜택을 설명하세요.','Describe the offer and its benefits.');
function cmSearchEditor(c){
 return `<p class="cm-help">${t('제목과 설명은 검색어에 따라 다르게 조합됩니다. 한글은 글자당 2칸으로 미리 계산합니다.','Headlines and descriptions may appear in different combinations. Korean characters count as two units in this draft.')}</p>`+
 cmFields().map(k=>form(cmSearchName(k),`<input type="text" data-c="q_${k}" maxlength="${cmMax(k)}" value="${esc(c.search[k]||'')}" aria-label="${cmSearchName(k)}" placeholder="${k==='keywords'?t('예) 수분 세럼, 보습 세럼','e.g. hydrating serum, face serum'):cmSearchName(k)}"><small class="cm-count" id="cm-${k}">${cmCount(k,c.search[k]||'')} / ${cmMax(k)}</small>`)).join('')
}
function adPreview(){
 const c=campaign,v=cid(),a=get(v.id);
 const title=`<div class="previewTitle"><span class="smallTitle">${ico('Eye',17)}${t('소재 미리보기','Creative preview')}</span><span class="meta">${cmFormat(c)}</span></div>`;
 if(cmSearch(c))return title+cmSearchPreview(c)+`<small class="cm-previewhint">${t('검색 결과의 예시 조합입니다.','One possible search result.')}</small>`;
 const ok=cmCompatible(c,a);
 return `<div class="previewTitle"><span class="smallTitle">${ico('Eye',17)}${t('광고 미리보기','Ad preview')}</span><span class="meta">${cmFormat(c)}</span></div>
 <div class="device"><div class="mockhead">${channelMark(c.platform)}<div><b id="mockbrand">${esc(c.brand||t('브랜드명','Brand'))}</b><small>${t('광고','Sponsored')}</small></div>${ico('Ellipsis')}</div>
 <p id="mockcopy">${esc(v.text||t('광고 문구를 입력하세요.','Your ad copy'))}</p>
 <div class="mediaBox">${ok?media(a,a.ratio==='9:16'?'fit vert':'fit',true):'<span class="cm-missing">'+ico(cmVideo(c)?'Film':'Image',25)+cmNeed(c)+'</span>'}</div>
 <div class="mockfoot"><small id="mockhost">${esc(targetURL(c.url)?.hostname||t('주소 미입력','No destination'))}</small><b id="cta">${cta(c)}</b></div></div>
 ${step===3?'':`<div class="previewControls">${btn('pickAd',t('소재 선택','Choose media'),'mini','Images')}${btn('adStudio',t('스튜디오에서 제작','Create in Studio'),'mini','Clapperboard')}</div>`}`
}
function campaignPage(){
 if(campaign.status!=='draft'){currentAd=campaign.key;route='ads';document.body.dataset.page=route;ads();return}
 campaign.start14??=flight14.tomorrow();
 const c=campaign,labels=[t('설정','Setup'),t('소재','Creative'),t('검토','Review')]; c.search??={};
 let inside='';
 if(step===1){
 inside=`${briefNote9(c)}<div class="channels">${platforms.map(p=>btn('channel:'+p,channelMark(p)+p,c.platform===p?'chosen':'','',`aria-pressed="${c.platform===p}"`)).join('')}</div>
 <div class="duo cm-main">${form(t('광고 목표','Objective'),adSelect('goal',goals(),t('광고 목표','Objective')))}${cmMeta(c)}</div>
 <p class="cm-help">${cmCondition(c)}</p>
 ${form(t('광고를 누르면 열릴 주소','Destination URL'),adInputEl('url','https://example.com','type="url" maxlength="600" autocomplete="off"')+`<div class="urlrow"><small id="urlnote">${t('매체 검토에 필요한 매장, 상품 또는 예약 페이지 주소','Required for review. Use a store, product or booking page.')}</small>${c.briefRef?'':btn('fillExample',t('예시 불러오기','Use example'),'link')}</div>`)}
 <div class="duo">${form(t('가게·브랜드명','Business name'),adInputEl('brand',t('브랜드명','Brand name'),'maxlength="65"'))}${form(t('캠페인 이름','Campaign name'),adInputEl('name',t('선택 · 신제품','Optional'),'maxlength="65"'))}</div>
 <div class="duo">${form(t('노출 국가','Country'),adSelect('market',[['KR',t('대한민국','South Korea')],['US',t('미국','United States')]],t('노출 국가','Country')))}${form(t('세부 지역','Area'),adInputEl('area',t('선택 · 연희동','Optional'),'maxlength="70"'))}</div>
 ${flight14.setup(c)}
 <div class="duo cm-numbers">${form(t('결제 통화','Currency'),adSelect('unit',[['KR','KRW · ₩'],['US','USD · $']],t('결제 통화','Currency')))}${form(t('일예산','Daily budget'),adInputEl('daily',t('일예산','Daily budget'),'type="text" inputmode="numeric" maxlength="12"'))}${form(t('기간 (일)','Days'),adInputEl('days',t('기간','Days'),'type="number" min="1" max="365" inputmode="numeric"'))}</div>
 <div class="cm-cost"><div class="total"><span>${t('예상 매체비','Planned spend')}</span><strong id="total">${amt(c)}</strong></div><small>${cmHint(c)}</small></div>`
 }else if(step===2){
 const a=get(cid().id);
 inside=cmSearch(c)?cmSearchEditor(c):`${variationTabs()}<div class="reference adref"><div class="drop">${cmCompatible(c,a)?media(a):''}</div><section><strong>${cmCompatible(c,a)?esc(nameOf(a)):cmNeed(c)}</strong><span>${cmCompatible(c,a)?`${a.ratio} · ${a.type==='video'?t('영상','Video'):t('이미지','Image')}`:'—'}</span></section>${btn('pickAd',t('변경','Change'),'mini')}</div>
 ${form(t('광고 문구','Ad copy'),`<textarea data-c="copy" maxlength="220" aria-label="${t('광고 문구','Ad copy')}" placeholder="${t('무엇이 특별한지 한 문장으로 적어주세요.','What makes it different?')}">${esc(cid().text)}</textarea>`)}
 <div class="duo">${btn('adStudio',t('소재 편집','Edit creative'),'soft','Clapperboard')}${btn('upload:selectAd',t('직접 업로드','Upload'),'soft','Upload')}</div>
 ${lines([[t('클릭 유도 버튼','Call to action'),cta(c)],[t('연결 도메인','Destination'),esc(targetURL(c.url)?.hostname)],[t('예상 매체비','Planned spend'),amt(c)]])}
 <small>${t('두 소재를 비교할 때는 이미지나 문구 중 한 가지만 바꿔 보세요.','Change one element at a time to compare creative versions.')}</small>`
 }else{
 const assets=cmSearch(c)?cmFields().map(k=>[cmSearchName(k),esc(c.search[k])]):c.versions.map((v,i)=>[t('소재 ','Creative ')+(i?'B':'A'),esc(get(v.id)?nameOf(get(v.id)):t('소재 없음','Missing asset'))+'<br>'+esc(v.text)]);
 inside=`<h2>${esc(c.name.trim()||c.brand.trim())}</h2>${lines([[t('브랜드','Brand'),esc(c.brand)],[t('노출 위치','Placement'),cmFormat(c)],[t('지역','Area'),esc([region(c),c.area].filter(Boolean).join(' · '))],[t('목표','Objective'),goalName(c)],[t('연결 주소','Destination'),esc(c.url)],...assets,[t('일예산 × 기간','Spend × days'),money(+c.daily,c)+' × '+c.days+t('일',' days')]])}
 ${!cmSearch(c)&&c.versions.length>1?variationTabs():''}
 <div class="cm-cost"><div class="total"><span>${t('예상 매체비','Planned spend')}</span><strong>${amt(c)}</strong></div><small>${cmHint(c)}</small></div>
 ${flight14.summary(c)}
 <label class="accept"><input id="accept" type="checkbox"><span>${t('내용을 확인했습니다. 이 브라우저에만 저장하며 광고를 게시하거나 결제하지 않습니다.','Save this plan in this browser only. No ads will run and no payment will be made.')}</span></label>`
 }
 app.innerHTML=`<div class="wrap campaign" data-stage="${step}"><div class="sectionhead">${ib('nav:ads','ArrowLeft',t('캠페인 관리','Campaigns'))}<h2>${t('캠페인 설계','Plan a campaign')}</h2>${btn('draft',t('임시 저장','Save draft'),'soft','Save')}</div>
 <div class="adGrid"><section class="adPanel"><div class="steps">${labels.map((l,i)=>btn(i<step-1?'step:'+(i+1):'noop',`<i>${i<step-1?ico('Check',14):i+1}</i> ${l}`,i===step-1?'current':i<step-1?'past':'','',i>=step-1?'disabled':'')).join('')}</div>
 ${inside}<p id="cm-error" role="alert" hidden></p><div class="adButtons">${ib('showPreview','Eye',t('광고 미리보기','Ad preview'),'soft compactEye')}${step>1?btn('step:'+(step-1),t('이전','Back'),'soft','ArrowLeft'):''}${btn('advance',(step===3?t('저장 후 게시 전 점검','Save & check files'):step===1?t('소재 준비','Prepare creative'):t('설정 검토','Review plan'))+ico('ArrowRight',17),'primary')}</div></section>
 <aside class="adPreview">${adPreview()}</aside></div></div>`
}
function cmProblem(message,key){
 const label=$('#cm-error');
 if(label){label.hidden=false;label.textContent=message}
 const field=key?($('[data-c="'+key+'"]')||$('#'+key)):null;
 if(field){field.setAttribute('aria-invalid','true');field.focus({preventScroll:true});field.scrollIntoView({block:'center'});field.addEventListener('input',()=>field.removeAttribute('aria-invalid'),{once:true})}
 toast(message);return false
}
function adInput(k,v){
 if(route!=='campaign')return;
 if($('#cm-error'))$('#cm-error').hidden=true;
 if(k.startsWith('q_')){
 const f=k.slice(2);if(!cmFields().includes(f))return;
 campaign.search[f]=v;
 const meter=$('#cm-'+f),size=cmCount(f,v);meter.textContent=size+' / '+cmMax(f);meter.classList.toggle('over',size>cmMax(f));
 $('#mocktitles').textContent=cmTitles(campaign.search);$('#mockcopy').textContent=cmDescriptions(campaign.search);return
 }
 if(k==='daily')v=v.trim().replace(/^[0-9]{1,3}(,[0-9]{3})+$/,n=>n.replaceAll(',',''));
 if(k==='unit'){delete campaign.min14;campaign.unit=v;campaign.daily='';draw();$('[data-c=daily]').focus();return}
 if(k==='googleFormat'||k==='place'){campaign[k]=v;draw();$('[data-c="'+k+'"]')?.focus({preventScroll:true});return}

 if(k==='copy'){cid().text=v;$('#mockcopy').textContent=v||t('광고 문구를 입력하세요.','Your ad copy');return}
 campaign[k]=v;
 if(k==='start14'||k==='days')flight14.range(campaign);
 if(k==='url'){
 let u=targetURL(v);
 $('#mockhost').textContent=u?.hostname||t('주소 미입력','No destination');
 $('#urlnote').textContent=u?u.hostname:t('연결할 주소를 입력하세요.','Enter a destination URL.');
 if(!cmSearch(campaign)&&u&&campaign.autoBrand==='BOTO'&&u.hostname!=='bottopia.studio'&&cid().text===example().versions[0].text){cid().text='';$('#mockcopy').textContent=t('광고 문구를 입력하세요.','Your ad copy')}
 if(u&&(!campaign.brand||campaign.brand===campaign.autoBrand)){
 campaign.brand=campaign.autoBrand=u.hostname.replace(/^www\./,'').split('.')[0].toUpperCase().slice(0,48);$('[data-c="brand"]').value=campaign.brand;$('#mockbrand').textContent=campaign.brand
 }
 }else if(k==='brand')$('#mockbrand').textContent=v||t('브랜드명','Brand');
 else if(k==='daily'||k==='days')$('#total').textContent=amt(campaign);
 else if(k==='market'){campaign.area='';$('[data-c=area]').value=''}
 else if(k==='goal'&&$('#cta'))$('#cta').textContent=cta(campaign)
}
function checkSetup(){
 const c=campaign;
 c.url=c.url.trim();
 if(!targetURL(c.url))return cmProblem(t('매체 검토에는 매장·상품·예약 페이지 주소가 필요합니다. 주소 없이 임시 저장할 수 있습니다.','Add a store, product or booking URL for review. You can save a draft without a URL.'),'url');
 if(!c.brand.trim())return cmProblem(t('가게나 브랜드 이름을 입력하세요.','Enter the business name.'),'brand');
 if(!/^\d{1,9}$/.test(String(c.daily))||+c.daily<1)return cmProblem(t('일예산을 1 이상, 9자리 이내의 정수로 입력하세요.','Enter a daily spend of 1–999,999,999 in whole units.'),'daily');
 if(!/^\d{1,3}$/.test(String(c.days))||+c.days<1||+c.days>365)return cmProblem(t('기간은 1~365일입니다.','Enter a duration of 1–365 days.'),'days');
 if(c.platform==='TikTok'&&c.unit==='US'&&+c.daily<=20)return cmProblem(t('TikTok 일반 광고 그룹 일예산은 미화 20달러를 초과해야 합니다.','Enter more than US$20 per day for a standard TikTok ad group.'),'daily');
 if(c.briefRef&&(c.unit!=='KR'||c.days*Number(c.daily)>c.briefLimit))return cmProblem(t('저장한 원화 매체비 이내로 조정하세요. 다른 통화나 한도는 새 캠페인에서 설정합니다.','Stay within the saved KRW budget. For another currency or cap, start a separate campaign.'),c.unit!=='KR'?'unit':'daily');
 if(!flight14.period(c))return cmProblem(t('오늘 이후로 시작일을 지정하세요.','Choose today or a future date.'),'start14');
 c.name=c.name.trim()||c.brand.trim()+' · '+goalName(c);
 c.url=targetURL(c.url.trim()).href;return true
}
function checkCMcreative(){
 if(cmSearch(campaign)){
 const seen=new Set();
 for(const k of cmFields()){
  const s=(campaign.search[k]||'').trim();
  if(!s||!s.replace(/[\s,·]+/g,'')||cmCount(k,s)>cmMax(k))return cmProblem(cmSearchName(k)+t(' 항목과 길이를 확인하세요.',' needs a value within the limit.'),'q_'+k);
  const key=k.replace(/[0-9]/g,'')+'_'+s.toLocaleLowerCase();
  if(seen.has(key))return cmProblem(t('같은 제목이나 설명은 한 번만 사용하세요.','Use distinct headlines and descriptions.'),'q_'+k);
  seen.add(key)
 }
 return true
 }
 for(let [i,v]of campaign.versions.entries()){
  const a=get(v.id);
  if(!cmCompatible(campaign,a)||!v.text.trim()||v.text.length>220){
   ver=i;draw();return cmProblem(!cmCompatible(campaign,a)?cmNeed(campaign):t('광고 문구를 220자 이내로 입력하세요.','Add ad copy within 220 characters.'),'copy')
  }
 }
 const [a,b]=campaign.versions;
 if(b&&a.id===b.id&&a.text.trim()===b.text.trim())return cmProblem(t('B안의 소재 또는 문구를 바꿔 주세요.','Change the media or text for B.'),'copy');
 return true
}
function advance(){
 if(route!=='campaign'||campaign.status!=='draft')return;
 if(!checkSetup()){if(step!==1){step=1;draw(true);checkSetup()}return}
 if(step>1&&!checkCMcreative()){if(step===3){step=2;draw(true);checkCMcreative()}return}
 if(step===3){
 if(!$('#accept')?.checked)return cmProblem(t('저장할 내용을 먼저 확인해 주세요.','Review the plan before saving.'),'accept');
 if(cmSearch(campaign))campaign.versions=[{id:'',text:cmTitles(campaign.search),...stats()}];
 campaign.reviewedAt=new Date().toISOString();campaign.source='none';campaign.launchAuthorized=false;campaign.adAccountConnected=false;
 if(saveDraft('reviewed'))toast(t('검토본을 저장했습니다. 광고는 게재되지 않습니다.','Plan saved. Nothing was published.'));return
 }
 step++;ver=0;draw(true)
}

const adStatus=c=>c.status==='demo'?t('예시 데이터','Sample data'):c.status==='draft'?t('임시 저장','Draft'):c.source==='manual'?t('직접 기록','Manual record'):t('검토본','Reviewed');
const cmRecorded=c=>c.status==='demo'||c.source==='manual';
const ctr=v=>v.views&&v.hits!=null?(v.hits/v.views*100).toFixed(2)+'%':'—';
const cpa=(v,c)=>v.orders?money(v.cost/v.orders,c):'—';
const metricNames=()=>[t('광고비','Spend'),t('노출','Impressions'),t('클릭','Clicks'),t('전환','Conversions')];
const totals=c=>c.versions.reduce((a,v)=>{for(let k in a)a[k]=a[k]==null||v[k]==null?null:a[k]+v[k];return a},stats());
function ads(){
 const c=activeAd(),sample=c.status==='demo',draft=c.status==='draft',recorded=cmRecorded(c),m=totals(c),metrics=[t('사용한 광고비','Spend'),t('노출 수','Impressions'),t('클릭률','CTR'),t('전환당 비용','CPA')],tm=[money(m.cost,c),fmt(m.views),ctr(m),cpa(m,c)];
 const bars=c.versions.map(v=>[v.cost,v.views,v.views?v.hits/v.views*100:0,v.orders?v.cost/v.orders:0][reportTab]);
 const full=Math.max(...bars,1e-8),sumDays=Number(c.days)*Number(c.daily);
 const missingMedia=!cmSearch(c)&&c.versions.some(v=>v.id&&(!get(v.id)||get(v.id).temporary));
 const current=adList.length?`<select id="adSelect" aria-label="${t('캠페인 선택','Select campaign')}">${opts([...adList.map(row=>[row.key,row.name]),['demo',t('예시 데이터','Sample data')]],c.key)}</select>`:'';
 const list=c.versions.map((v,i)=>{
 let a=get(v.id);
 if(cmSearch(c))return `<div class="miniAd cm-searchLog"><section><b>${esc(cmTitles(c.search))}</b><p>${esc(cmDescriptions(c.search))}</p><small>${t('검색어','Keywords')} · ${esc(c.search?.keywords||'—')}</small></section></div>`;
 return `<div class="miniAd"><div class="miniArt">${a?media(a,'fill'):''}</div><section><b>${i?'B':'A'} · ${esc(a?nameOf(a):'—')}</b><p>${esc(v.text)}</p></section><div class="actionBtns">${btn('remix:'+i,t('다음 버전 만들기','Make next version'),'mini','Clapperboard',''+(a?'':'disabled'))}</div></div>`
 }).join('');
 app.innerHTML=`<div class="wrap adroom"><div class="sectionhead"><h2>${t('캠페인 관리','Campaigns')}<span class="dx-tag">${t('오프라인','Offline')}</span></h2>${current}${btn('newAd',t('새 캠페인','New campaign'),'primary','Plus')}</div>
 ${adSessionOnly12?`<div class="h12-warning" role="alert"><span>${adSaveWarning12()}</span>${btn('retryAds12',t('저장 재시도','Retry saving'),'soft','Save')}</div>`:''}
 ${missingMedia?`<p class="h12-warning" role="status">${t('일부 소재가 이 브라우저에 보관되지 않았습니다. 사진이나 영상 원본을 따로 보관하세요.','Some media was not saved in this browser. Keep a separate copy of the original files.')}</p>`:''}
 <section class="adHeader"><div class="adName">${channelMark(c.platform)}<div><h3>${esc(c.name)}</h3><small>${cmFormat(c)} · ${region(c)} · ${goalName(c)}</small></div><span class="status ${c.status}">${adStatus(c)}</span></div>
 <div class="tools">${sample?btn('duplicate',t('이 설정으로 시작','Use these settings'),'soft','Copy'):draft?btn('edit',t('이어서 작성','Resume draft'),'soft','Pencil'):btn('stats',recorded?t('기록 수정','Edit results'):t('성과 기록','Record results'),'soft','Pencil')}${ib('downloadAd','Download',t('설정 및 보고서 저장','Export report'))}</div></section>
 ${c.briefRef?'<section class="h12-plan" aria-live="polite"></section>':''}
 ${recorded?`<div class="measures">${metrics.map((n,i)=>btn('metric:'+i,`<small>${n}</small><b>${tm[i]}</b>`,reportTab===i?'metric active':'metric','','aria-pressed="'+(reportTab===i)+'"')).join('')}</div>`:`<p class="cm-note">${draft?t('저장한 초안입니다. 설정을 마치면 검토본으로 보관할 수 있습니다.','Finish setting up the draft to save a reviewed plan.'):t('광고 계정에 연결되지 않았습니다. 매체 보고서를 확인한 후 성과를 직접 기록하세요.','No ad account is connected. Record results from your platform report when available.')}</p>`}
 <div class="monitor"><div class="panel"><div class="row"><h3>${recorded?t('소재별 성과','Creative breakdown'):t('광고 소재','Creatives')}</h3><small>${sample?t('7일간의 가상 수치','7 days · sample'):recorded?t('직접 입력한 누적 수치','User-entered totals'):t('게재 안 됨','Not published')}</small></div>
 ${!recorded?'':`<div class="barChart" aria-live="polite"><small>${reportTab===0?'':metrics[reportTab]+' · '}${[t('소재별 지출액','Spend by creative'),t('광고가 표시된 횟수','Times shown'),t('클릭 수 ÷ 노출 수','Clicks ÷ impressions'),t('광고비 ÷ 전환 수','Spend ÷ conversions')][reportTab]}</small>${c.versions.map((v,i)=>`<div class="track"><span>${i?'B':'A'}</span><div><i style="width:${bars[i]/full*100}%"></i></div><b>${[money(v.cost,c),fmt(v.views),ctr(v),cpa(v,c)][reportTab]}</b></div>`).join('')}</div>`}
 <div class="creatives">${list}</div></div>
 <div class="panel budget"><h3>${recorded?t('매체비 사용 현황','Media spend'):t('예상 매체비','Planned media spend')}</h3><div class="budgetVal">${recorded?money(m.cost,c)+' <small>/ '+amt(c)+'</small>':amt(c)}</div>
 ${recorded?`<div class="cap"><i style="width:${Math.min(100,sumDays>0?m.cost/sumDays*100:0)}%"></i></div>`:''}
 ${lines([[t('일예산','Daily budget'),money(+c.daily,c)],[t('기간','Duration'),esc(c.days)+t('일',' days')],...(recorded?[[t('클릭','Clicks'),fmt(m.hits)],[t('전환','Conversions'),fmt(m.orders)]]:[]),[t('목표','Objective'),cmLabel(c)],[t('접속 주소','Destination'),esc(targetURL(c.url)?.hostname||'—')]])}
 ${c.updatedAt?`<small class="cm-updated">${t('마지막 저장','Last saved')} · ${new Date(c.updatedAt).toLocaleString(lang==='ko'?'ko-KR':'en-US',{dateStyle:'medium',timeStyle:'short'})}</small>`:''}
 <div class="statusBox">${ico('Info',18)}<small>${sample?t('예시 지표를 눌러 A와 B를 비교해 보세요. 실제 광고 실적은 아닙니다.','Select a metric to compare A and B. All figures are fictional.'):recorded?t('매체에서 검증되지 않은 입력값입니다. 전환을 매장 실매출과 별도로 확인하세요.','These entries are unverified. Reconcile conversions with completed sales.'):cmHint(c)}</small></div>
 ${sample?'':btn('duplicate',c.briefRef?t('캠페인만 복제','Duplicate campaign only'):t('캠페인 복제','Duplicate'),'soft','Copy')}</div></div>
 ${sample&&!adList.length?'':`<div class="logs"><h3>${t('내 캠페인','My campaigns')}</h3>${adList.map(r=>btn('log:'+r.key,`${channelMark(r.platform)}<b>${esc(r.name)}</b><small>${adStatus(r)}</small><span>${amt(r)}</span>${ico('ChevronRight')}`,'log')).join('')}</div>`}</div>`;
 if(c.briefRef)bindBrief12(c,$('.h12-plan'));
 if(!draft&&!sample)flight14.mount(c);
 if(current)$('#adSelect').onchange=e=>adAction('log',e.target.value)
}
function recordResults(){
 const c=activeAd();
 modal(t('누적 성과 입력','Cumulative results'),`<small>${t('소재별 광고비를 입력하세요. 모르는 건수는 비워 두세요. 저장하면 기존 누적값이 교체됩니다.','Enter spend for each creative. Leave unknown counts blank. Saving replaces previous totals.')}</small>`+c.versions.map((v,i)=>`<h3 class="statTitle">${t('소재','Creative')} ${i?'B':'A'}</h3><div class="statInputs">${Object.keys(stats()).map((k,j)=>form(metricNames()[j]+(j?'':((c.unit||c.market)==='KR'?' (₩)':' ($)')),`<input aria-label="${metricNames()[j]}" id="stat${i}${k}" min="0" type="number" step="${k==='cost'&&c.unit==='US'?'0.01':'1'}" value="${c.source==='manual'?(v[k]??''):''}">`)).join('')}</div>`).join('')+`<small class="error" id="err" role="alert"></small><div id="cm-overage" hidden><label class="cm-overage"><input type="checkbox" id="cm-over">${t('예산을 초과한 실제 광고비를 확인했습니다.','I checked the recorded spend above the planned amount.')}</label></div>`+btn('saveStats',t('결과 저장','Save results'),'primary up'))
 for(const field of $$('.statInputs input'))field.oninput=()=>{
  $('#err').textContent='';
  if(field.id.endsWith('cost')){
   $('#cm-over').checked=false;
   const spend=c.versions.reduce((sum,v,i)=>sum+Number($('#stat'+i+'cost').value),0);
   $('#cm-overage').hidden=Math.round(spend*100)<=Number(c.daily)*Number(c.days)*100
  }
 }
}
function saveStats(){
 const c=structuredClone(activeAd());
 for(let [i,v] of c.versions.entries()){
 for(let k in stats()){
 let s=$('#stat'+i+k).value,x=Number(s);
 if(!s.trim()&&k!=='cost'&&!$('#stat'+i+k).validity.badInput){v[k]=null;continue}
 const scale=k==='cost'&&c.unit==='US'?100:1, units=Math.round(x*scale);
 if(!s.trim()||!Number.isSafeInteger(units)||units/scale!==x||x<0){$('#err').textContent=t('광고비는 필수입니다. 건수는 0 이상의 정수로 입력하세요.','Enter spend and use whole numbers for counts. Negative values are not allowed.');return}
 v[k]=x
 }
 }
 if(totals(c).cost>999999999999){$('#err').textContent=t('총 광고비를 999,999,999,999 이하로 입력하세요.','Total spend cannot exceed 999,999,999,999.');return}
 if(Math.round(totals(c).cost*100)>Number(c.daily)*Number(c.days)*100&&!$('#cm-over').checked){$('#cm-overage').hidden=false;$('#err').textContent=t('캠페인 총예산을 초과합니다.','Spend is above the campaign budget.');return}
 c.source='manual';campaign=c;if(saveDraft(c.status))toast(t('직접 입력한 성과를 저장했습니다.','Manual results saved.'))
}
function copyAd(c){
 let copy=structuredClone(c);
 if(c.status==='demo')copy.examples14={brand:c.brand,url:c.url,copy:c.versions[0].text};
 // The original keeps the one-to-one link to its plan and seven-day ledger.
 delete copy.briefRef;delete copy.briefGoal;delete copy.briefLimit;delete copy.note14;delete copy.focusTime14;delete copy.focusDay14;delete copy.min14;
 copy.name=(copy.name+t(' 사본',' copy')).slice(0,65);copy.key=uid();copy.status='draft';copy.source='none';delete copy.reviewedAt;delete copy.updatedAt;
 copy.start14=flight14.tomorrow();
 copy.area??='';copy.unit??=copy.market;copy.place??='both';copy.googleFormat??='image';copy.search??={};
 copy.versions.forEach(v=>Object.assign(v,stats()));return copy
}
function adAction(a,v){
 if(a==='retryAds12'){
  if(persistAds12()){draw();toast(t('캠페인을 이 브라우저에 저장했습니다.','Campaigns saved in this browser.'))}
  else toast(adSaveWarning12())
 }
 else if(a==='showPreview'){modal(t('광고 미리보기','Ad preview'),'<div class="popupView">'+$('.device').outerHTML+'</div>')}
 else if(a==='newAd')startAd('serum');
 else if(a==='adAsset')startAd(v);
 else if(a==='channel'&&platforms.includes(v)){campaign.platform=v;draw();$('.channels .chosen')?.focus({preventScroll:true})}
 else if(a==='variant'){
 let yes=$('#accept')?.checked;ver=Number(v);draw();if(yes&&$('#accept'))$('#accept').checked=true
 }
 else if(a==='addB'){campaign.versions.push({...cid()});ver=1;draw()}
 else if(a==='removeB'){campaign.versions.pop();ver=0;draw()}
 else if(a==='adStudio'){
 const item=get(cid().id)||get('serum');if(item.recipe&&get(item.recipe.id))work={...item.recipe};else{newAsset(item);work.brand=campaign.brand}
 returnAd=true;go('studio')
 }
 else if(a==='pickAd')choose('selectAd');
 else if(a==='selectAd'&&route==='campaign'&&campaign.status==='draft'){
 if(cmSearch(campaign))return toast(t('검색 광고는 문구만 사용합니다.','Search uses text in this preview.'));
 cid().id=v;if(step===3)step=2;draw();
 }
 else if(a==='fillExample'){
 const eg=example(),seed=campaign.examples14??={};
 const blanks=cmSearch(campaign)?cmFields().filter(k=>!campaign.search[k]):[];
 for(const k of ['url','name','brand'])if(!campaign[k]||campaign[k]===eg[k])seed[k]=eg[k];
 if(!cid().text||cid().text===eg.versions[0].text)seed.copy=eg.versions[0].text;
 for(const k of ['url','name','brand'])if(!campaign[k])campaign[k]=eg[k];
 if(!cid().text)cid().text=eg.versions[0].text;
 if(cmSearch(campaign))cmFields().forEach((k,i)=>campaign.search[k]||=(lang==='ko'?['수분 세럼, 보습 세럼','BOTO 수분 세럼','아침부터 촉촉하게','신제품 살펴보기','가볍게 바르는 데일리 세럼을 만나보세요.','성분과 사용법을 확인해 보세요.']:['face serum, daily serum','BOTO face serum','A fresh start every morning','Explore our latest serum','Meet the lightweight serum for your daily routine.','Check ingredients and directions.'])[i]);
 for(const k of blanks)seed[k]=campaign.search[k];
 draw()
 }
 else if(a==='step'){step=Number(v);ver=0;draw(true)}
 else if(a==='advance')advance();
 else if(a==='draft')saveDraft('draft');
 else if(a==='edit'||a==='duplicate'){campaign=a==='duplicate'?copyAd(activeAd()):structuredClone(activeAd());ver=0;step=1;go('campaign')}

 else if(a==='log'){currentAd=v;reportTab=0;if(route==='ads')draw(true);else go('ads')}
 else if(a==='metric'){reportTab=Number(v);draw();$('[data-a="metric:'+reportTab+'"]')?.focus({preventScroll:true})}
 else if(a==='downloadAd'){
 const c=activeAd();dump({...c,simulation:true,adAccountConnected:false,launchAuthorized:false,placement:cmFormat(c),source:c.status==='demo'?'fictional':c.source,versions:c.versions.map(v=>cmRecorded(c)?{...v,creative:get(v.id)?nameOf(get(v.id)):'',ctr:ctr(v),cpa:cpa(v,c)}:{id:v.id,text:v.text}),total:cmRecorded(c)?totals(c):null},'BOTTOPIA-ads')
 }
 else if(a==='stats'&&activeAd().status==='reviewed')recordResults();
 else if(a==='saveStats'&&activeAd().status==='reviewed'&&$('#stat0cost'))saveStats();
 else if(a==='remix'){
 const c=activeAd(),item=c.versions[Number(v)],src=get(item.id);campaign=copyAd(c);
 const compare=[money(item.cost,c),fmt(item.views),'CTR '+ctr(item),'CPA '+cpa(item,c)][reportTab];
 lastCreative14={key:campaign.key,text:item.text,metric:(c.status==='demo'?t('예시 · ','Example · '):'')+t('기존 소재 ','Original ')+(Number(v)?'B':'A')+(cmRecorded(c)?' · '+compare:'')};
 campaign.versions=[{...item,...stats()},{...item,...stats()}];ver=1;step=2;
 if(src.recipe&&get(src.recipe.id))work={...src.recipe};else{newAsset(src);work.brand=c.brand}
 returnAd=true;go('studio')
 }
}
