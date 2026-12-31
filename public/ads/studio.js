'use strict'
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const ico=(k,n=18)=>'<svg width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+window.icons[k]+'</svg>'
const money=x=>x.toLocaleString('ko-KR')+'원', pair=['A','B']
const sample={brand:'보토 헤어',area:'서울 동대문구 회기역',category:'미용실',offer:'브라운 염색',price:89000,goal:'화~목 오후 2~5시, 첫 방문 고객 6명 예약',sellingPoint:'어깨선까지 89,000원 · 커트 별도',budget:140000,days:7,photo:'sample',demo:true}
const stages=['매장과 목표','상권 분석','광고 소재','집행 전 검토','성과 실험']
const main=$('#main'),modal=$('#modal')
const btn=(act,title,icon='',cl='',end='')=>`<button type="button" class="${cl}" data-do="${act}">${icon?ico(icon):''}${title}${end?ico(end):''}</button>`
const btnGo=(n,t)=>btn('step'+n,t,'','primary','ArrowRight')
const title=(t,s='',side='')=>`<div class="title"><div><h1>${t}</h1>${s?'<p>'+s+'</p>':''}</div>${side}</div>`
const point=(t,v)=>`<div class="point"><small>${t}</small><strong>${v}</strong></div>`
const row=(key,val)=>`<div class="row"><small>${key}</small><div>${val}</div></div>`
const modalShow=(head,content)=>{modal.innerHTML=`<div class="space"><h2>${head}</h2>${btn('close','<span class="sr">닫기</span>','X','quiet')}</div>${content}`;modal.showModal();modal.scrollTop=0}
let d=null,step=0,busy=false,progress='',error='',own=[],messageTimer,edit=structuredClone(sample),sim=null
function alertUser(s){let el=$('#status');el.hidden=false;el.textContent=s;clearTimeout(messageTimer);messageTimer=setTimeout(()=>el.hidden=true,4300)}
function chrome(){
 const ready=!!d?.done,navIcons=['Store','MapPinned','Clapperboard','ClipboardCheck','ChartLine']
 $('header').innerHTML=`<a class="logo" href="/" aria-label="Bottopia 홈"><i></i>Bottopia</a>
  <div class="links" role="navigation" aria-label="Bottopia"><a href="/">매장</a><a href="/#home">창작실</a><a href="/#canvas">캔버스</a><a href="/#explore">둘러보기</a><a href="/#promote">광고 편집</a><a href="/#ads">캠페인</a><a href="/#jobs">내 광고</a><span aria-current="page">광고 스튜디오</span></div>
  <div class="right"><span class="state ${step===4?'sim':''}">${step===4?'가상 데이터':'공개 데모'} · 실제 지출 0원</span>${btn('log','데모 안내','CircleHelp','quiet')}${btn('new','새 캠페인','Plus','outline')}</div>`
 $('#side').innerHTML=`<nav aria-label="광고 스튜디오 단계">${stages.map((s,n)=>`<button type="button" data-do="step${n}" class="${step===n?'current':''}" ${step===n?'aria-current="step"':''} ${(busy&&n!==1)||(!ready&&n>0)?'disabled':''}>${ico(navIcons[n],17)}<span>${s}</span></button>`).join('')}</nav>`
}
function field(k,t,v,n=30,type='text',min=1){
 return `<label>${t}<input autocomplete="off" name="${k}" value="${esc(v)}" type="${type}" ${type==='number'?'min="'+min+'" max="'+n+'" step="1"':'maxlength="'+n+'"'} ${k==='sellingPoint'?'':'required'}></label>`
}
function intro(){
 const b=edit
 main.innerHTML=`${title('어떤 손님을 만나고 싶으세요?','같은 상품으로 만든 광고 2편을 비교하고, 어느 쪽에 예산을 더 쓸지 정해 보세요.',btn('example','예시 불러오기','RotateCcw','quiet'))}
 <div class="split intro"><form id="brief" class="card">
 <div class="space"><h2>매장 정보</h2>${btn('clear','직접 입력','Pencil','quiet')}</div>
 <div class="fields"><div class="cols">${field('brand','매장명',b.brand,24)}${field('category','업종',b.category,24)}</div>
 ${field('area','위치',b.area,36)}
 <div class="cols">${field('offer','홍보할 상품',b.offer,28)}${field('price','판매가 (원)',b.price,99999999,'number')}</div>
 ${field('sellingPoint','조건 또는 강점',b.sellingPoint,70)}
 <label class="goal">이번 광고의 목표<textarea name="goal" maxlength="160" rows="2" placeholder="언제, 어떤 고객을 몇 명 유치할까요?" required>${esc(b.goal)}</textarea></label></div>
 <details><summary>${ico('SlidersHorizontal',16)}<span id="budgetLabel"></span>${ico('ChevronDown',16)}</summary>
 <div class="cols">${field('budget','계획 예산 (원)',b.budget,99999999,'number',0)}${field('days','집행 기간 (일)',b.days,45,'number')}</div></details>
 <button class="primary wide" type="submit">${ico('Sparkles')}광고 2편 만들기${ico('ArrowRight')}</button></form>
 <section class="assets"><div class="art" id="art"></div>
 <div class="photo-actions">${btn('upload','내 사진 추가','ImageUp','outline')}${btn('text','사진 없이 제작','Type','quiet')}</div>
 <div class="scope">${ico('Info',16)}<div>보토 헤어는 미리 제작한 예시입니다. 직접 입력하면 이 기기에서 템플릿으로 무음 영상을 만듭니다. 성과는 가상 수치로 계산합니다.</div></div>
 <div class="draft"><label><input type="checkbox" id="keepDraft" ${remember?'checked':''}>이 탭에서 이어 쓰기</label><small id="draftNote">${draftNote()}</small></div></section></div>`
 const f=$('#brief')
 $('#keepDraft').onchange=e=>{
   remember=e.target.checked
   if(remember){saveDraft();if(remember&&location.search)history.replaceState(null,'',location.pathname)}
   else forgetDraft()
   updateDraftNote()
 }
 f.oninput=e=>{
   const k=e.target.name;const old=edit[k];if(d){d=null;sim=null;chrome()};edit[k]=e.target.value
   if(k==='price')firstMargin=null
   if(['price','budget','days'].includes(k))edit[k]=Number(edit[k])
   if(['brand','area','category','offer','price','sellingPoint'].includes(k)&&edit[k]!==old){
    if(edit.photo==='sample')edit.photo='none'
    if(['offer','category','price'].includes(k)&&(edit.sellingPoint===sample.sellingPoint||edit.sellingPoint===seedTerms)){edit.sellingPoint='';f.elements.sellingPoint.value=''}
   }
   saveDraft();drawArt()
 }
 f.onsubmit=e=>{e.preventDefault();start().catch(fail)}
 f.addEventListener('invalid',e=>{if(e.target.closest('details'))e.target.closest('details').open=true},true)
 drawArt()
}
function drawArt(){
 updateDraftNote()
 const b=edit,art=$('#art'),src=b.photo==='sample'?'look4.jpg':b.photo==='own'&&own[0]?own[0].src:''
 $('#budgetLabel').textContent='총 '+money(b.budget)+' · '+b.days+'일　예산과 기간 수정'
 art.className='art '+(src?'':'plain')
 art.style.backgroundImage=src?'url("'+src+'")':''
 art.innerHTML=`<div class="space"><span class="badge">${b.photo==='sample'?'가상 매장 · 예시 사진':src?'매장 사진 '+own.length+'장':'글자 중심 영상'}</span><span>9:16　/　15 s</span></div><div class="cover"><span>${esc(b.area||'LOCATION')}</span><strong>${esc(b.offer||'홍보할 상품')}</strong><p>${esc(b.brand||'매장명')}　/　${money(b.price)}</p></div>`
}
function freePhotos(){for(const x of own)URL.revokeObjectURL(x.src);own=[]}
function reset(blank=false){
 forgetDraft()
 if(location.search||location.hash)history.replaceState(null,'',location.pathname)
 firstMargin=null;d=null;sim=null;error='';edit=structuredClone(sample);freePhotos()
 if(blank)Object.assign(edit,{brand:'',category:'',area:'',offer:'',price:'',goal:'',sellingPoint:'',photo:'none',demo:false})
 view(0)
}
async function loadImage(src){let im=new Image();im.src=src;await im.decode();if(im.naturalWidth*im.naturalHeight>36000000)throw Error('사진 해상도를 3,600만 화소 이내로 줄여주세요.');return im}
$('#pics').onchange=async e=>{
 const files=[...e.target.files];e.target.value='';if(!files.length)return
 if(files.length>2||files.some(f=>f.size>18e6||!['image/jpeg','image/png','image/webp'].includes(f.type)))return alertUser('18MB 이하의 JPG, PNG, WebP 사진을 두 장까지 선택하세요.')
 const paths=files.map(f=>URL.createObjectURL(f))
 try{let arr=await Promise.all(paths.map(loadImage));if(step||busy)throw Error();freePhotos();own=arr;edit.photo='own';d=null;chrome();saveDraft();drawArt()}catch{paths.forEach(u=>URL.revokeObjectURL(u));alertUser('사진을 열지 못했습니다. 다른 파일을 선택하세요.')}
}
const fonts=()=>Promise.all(['550 16px Pre','800 16px DM','italic 600 36px Bodoni','italic 800 40px Barlow'].map(f=>document.fonts.load(f)))
function spec(i){const {brief:b,ai:a}=d;return {brand:b.brand,area:b.area,offer:b.offer,price:money(b.price),hook:a['hook'+i],detail:a.detail,cta:a.cta,variant:i,sample:b.demo,period:d.plan.period,goal:b.goal,angle:a['angle'+i]}}
const demoCopy={"insight": "비교 매장 4곳의 기본 예약가는 64,000~80,000원, 어깨선 아래 추가금은 10,000~32,000원입니다. 이용 장면과 가격 중 어느 쪽을 먼저 보여줄 때 화~목 오후 첫 방문 예약 수가 더 많은지 비교합니다.", "audience": "회기역 근처에서 화~목 오후 공강을 활용하려는 대학생", "rationale": "공강에 방문할 학생이 예약 전에 한눈에 확인할 수 있도록 페이스북 피드 첫 화면에 상품 사진과 가격을 보여줍니다.", "hookA": "햇살에 비친 브라운 빛", "hookB": "어깨까지 오는 머리는 얼마일까?", "detail": "어깨선까지 적용 · 커트 별도", "cta": "예약 문의하기", "angleA": "햇살 속 색감", "angleB": "기장별 비용", "channel": "fb"}
const samples=[[{"name": "살롱인숲 회기역점", "priceKRW": 64000, "evidence": "베이직 전체염색 · 20% 할인 표기 · 60분 · 커트 별도 · 어깨선 아래 +30,000원", "url": "https://mamedene.com/shops/11884/products/440793/infos"}, {"name": "이즈헤어 본점", "priceKRW": 70000, "evidence": "전체염색 · 60분 · 커트 별도 · 어깨선 아래 +10,000원", "url": "https://mamedene.com/shops/4566/products/182600/infos"}, {"name": "나비헤어 회기역점", "priceKRW": 80000, "evidence": "전체염색 · 150분 · 커트 포함 · 어깨선 아래 +30,000원", "url": "https://mamedene.com/shops/7902/products/310878/infos"}, {"name": "SM헤어 경희대점", "priceKRW": 80000, "evidence": "여성 베이직 염색 · 20% 할인 표기 · 120분 · 커트 별도 · 어깨선 아래 +32,000원", "url": "https://mamedene.com/shops/2578/products/75184/infos"}], [{"name": "헤어더뷰 홍대입구역점", "priceKRW": 165000, "evidence": "톤업·톤앤톤 전체염색 · 90분", "url": "https://mamedene.com/shops/7716/products/315877/infos"}, {"name": "준오헤어 홍대1호점", "priceKRW": 207000, "evidence": "여성 맞춤 전체염색 · 60분", "url": "https://mamedene.com/shops/3664/products/136060/infos"}], [{"name": "에이치브라운헤어 강남역점", "priceKRW": 99000, "evidence": "여성 전체염색·두피보호제·샴푸 · 60분", "url": "https://mamedene.com/shops/1997/products/48553/infos"}, {"name": "살롱더무드 강남역점", "priceKRW": 100000, "evidence": "전체염색 · 90분", "url": "https://mamedene.com/shops/8412/products/325753/infos"}, {"name": "무로 강남점", "priceKRW": 108000, "evidence": "여성 전체염색 · 90분", "url": "https://mamedene.com/shops/18156/products/602187/infos"}]]
// Only keep a bounded list of plain form fields and numbers when explicitly enabled.
const draftKey='bottopia-ad-brief-v1'
const textLimits={brand:24,category:24,area:36,offer:28,sellingPoint:70,goal:160}
const cleanField=(value,max)=>typeof value==='string'?value.replace(/[\x00-\x1f\x7f]/g,' ').slice(0,max):''
const validAmount=(n,min=0,max=99999999)=>Number.isSafeInteger(n)&&n>=min&&n<=max
let remember=false,missingPhoto=false
function draftNote(){
 if(missingPhoto&&edit.photo==='none')return '사진은 저장하지 않습니다. 다시 선택해 주세요.'
 return remember?'입력값과 예산 저장 중 · 사진 제외 · 해제하면 삭제':'매장 정보와 예산만 저장합니다. 사진은 제외됩니다.'
}
function updateDraftNote(){
 if($('#draftNote'))$('#draftNote').textContent=draftNote()
 if($('#keepDraft'))$('#keepDraft').checked=remember
}
function forgetDraft(){
 remember=false;missingPhoto=false
 try{sessionStorage.removeItem(draftKey)}catch{}
}
function saveDraft(){
 if(!remember)return
 const data={price:edit.price,budget:edit.budget,days:edit.days,margin:firstMargin,photo:edit.photo}
 for(const [k,n] of Object.entries(textLimits))data[k]=cleanField(edit[k],n)
 try{sessionStorage.setItem(draftKey,JSON.stringify(data))}
 catch{forgetDraft();updateDraftNote();alertUser('이 브라우저에서는 임시 저장이 제한됩니다.')}
}
function readDraft(){
 try{
  const data=JSON.parse(sessionStorage.getItem(draftKey))
  if(!data||!Object.keys(textLimits).every(k=>typeof data[k]==='string'))return
  for(const [k,n] of Object.entries(textLimits))edit[k]=cleanField(data[k],n)
  edit.price=validAmount(data.price,1)?data.price:''
  edit.budget=validAmount(data.budget)?data.budget:0
  edit.days=validAmount(data.days,1,45)?data.days:7
  firstMargin=validAmount(data.margin)?data.margin:null
  edit.photo=data.photo==='sample'?'sample':'none'
  missingPhoto=data.photo==='own';remember=true
 }catch{}
}
const query=new URLSearchParams(location.search)
const integer=(key,min=1)=>/^\d{1,8}$/.test(query.get(key))&&Number(query.get(key))>=min?Number(query.get(key)):null
let firstMargin=integer('margin',0)
edit.budget=integer('budget',0)??edit.budget
if(integer('price')&&integer('price')!==sample.price){
 edit.price=integer('price')
 edit.sellingPoint='어깨선까지 '+money(edit.price)+' · 커트 별도'
}
const store=new URLSearchParams(location.hash.slice(1))
const hasStore=Object.keys(textLimits).some(k=>store.get(k)?.trim())
if(hasStore){
 for(const [key,max] of Object.entries(textLimits))edit[key]=cleanField(store.get(key),max).trim()
 edit.category=edit.category||sample.category
 edit.photo='none'
 edit.price=integer('price')||''
 history.replaceState(null,'',location.pathname+location.search)
}else if(!['budget','price','margin'].some(k=>query.has(k)))readDraft()
const seedTerms=edit.sellingPoint
function info(){
 modalShow('광고 스튜디오 데모',`<p>실제 결제나 게시 없이 캠페인의 흐름을 살펴보세요.</p>
 ${row('상권 분석','회기역·경희대, 홍대입구, 강남역 미용실의 전체 염색 가격을 비교합니다. 공개 메뉴에서 수집한 당시 가격입니다.')}
 ${row('광고 소재','보토 헤어는 가상 매장입니다. 기본 예시는 미리 제작한 영상입니다. 입력을 바꾸면 브라우저에서 규칙과 템플릿으로 무음 광고를 구성합니다.')}
 ${row('성과 실험','예시 수치를 바꾸면 다음 회차에 사용할 예산을 계산합니다. 매체 집행이나 수익 예측은 포함하지 않습니다.')}
 ${row('입력 정보','‘이 탭에서 이어 쓰기’를 켜면 매장 정보와 예산만 이 탭에 저장합니다. 체크를 해제하거나 새 캠페인을 시작하면 삭제됩니다. 사진, 소재, 성과 실험은 저장하지 않습니다.')}
 <small>예시 사진 · Unsplash / @nazinamari · Tile Merchant Ireland</small>`)
}
function fail(){busy=false;alertUser('미리보기를 준비하지 못했습니다. 새로고침 후 다시 시도해 주세요.');chrome()}
async function start(){
 if(busy)return
 const originalInput=JSON.stringify(edit),b={...edit}
 for(const k of ['area','category','brand','offer','goal','sellingPoint']){
  b[k]=b[k].trim()
  if(!b[k]&&k!=='sellingPoint'){alertUser('매장 정보와 목표를 입력해 주세요.');return $('#brief').elements[k].focus()}
 }
 busy=true
 const submit=$('#brief button[type=submit]')
 submit.disabled=true
 try{
  const example=['brand','category','area','offer','price','sellingPoint','goal','photo'].every(k=>b[k]===sample[k])
  b.demo=b.photo==='sample'
  const zone=/회기|경희대/.test(b.area)?0:/홍대/.test(b.area)?1:/강남역/.test(b.area)?2:-1
  const rows=/헤어|미용|살롱/.test(b.category)&&/염색|컬러/.test(b.offer)&&!/뿌리|부분/.test(b.offer)?samples[zone]||[]:[]
  const market={rows,scope:rows.length?['회기역·경희대','홍대입구','강남역'][zone]+' · 전체 염색 '+rows.length+'곳':'우리 매장',mode:'snapshot',source:'마메드네 공개 예약 메뉴',asOf:'2026-12-31'}
  const intent=Engine.rules(b,{channel:'ig',audience:''})
  const prices=rows.map(r=>r.priceKRW)
  const compare=rows.length?`비교 매장 ${rows.length}곳의 가격은 ${money(Math.min(...prices))}~${money(Math.max(...prices))}입니다. `:''
  const ai=example?{...demoCopy}:{channel:'ig',angleA:'상품 먼저',angleB:'가격 먼저',
   hookA:b.offer,hookB:money(b.price)+'에 만나는 '+b.offer,cta:({예약:'예약 문의하기',구매:'상품 보러 가기',문의:'문의하기',방문:'매장 위치 보기'})[intent.kind],
   insight:compare+'첫 장면에 상품을 보여줄 때와 가격을 먼저 알릴 때, 어느 쪽에서 '+intent.kind+'까지 이어지는지 비교합니다.',
   detail:b.sellingPoint||b.brand, audience:b.area+' 근처에서 '+b.offer+'에 관심 있는 '+(/첫|신규/.test(b.goal)?'첫 방문 ':'')+'고객',
   rationale:'세로 화면에 상품과 가격을 먼저 담고 마지막에 '+intent.kind+' 방법을 안내합니다. 검토 단계에서 지면과 타겟을 수정할 수 있습니다.'}
  await fonts()
  const imgs=b.photo==='sample'?await Promise.all(['look4.jpg','look7.jpg'].map(loadImage)):b.photo==='own'?own:[]
  if(JSON.stringify(edit)!==originalInput||!submit.isConnected) return alertUser('수정한 내용으로 다시 만들어 주세요.')
  d={brief:b,market,example,ai,plan:Engine.rules(b,ai),done:true,imgs}
  sim=null;busy=false;view(1)
 }finally{submit.disabled=false;busy=false}
}
const movie=i=>`<video controls playsinline preload="metadata" src="${i}.mp4" poster="${i}.jpg" aria-label="${i}안 미리보기"></video>`
const canvasPlayer=i=>`<button type="button" class="clip" data-do="play${i}"><canvas width="720" height="1280"></canvas><span>▶ ${i} 재생</span></button>`
const player=i=>d.example?movie(i):canvasPlayer(i)
let active=null,frameId=0
function paint(key,params){
 for(const i of key?[key]:pair){
  const el=$('[data-do="play'+i+'"]')
  if(!el)continue
  el.spec=params||spec(i)
  Film.draw(el.querySelector('canvas'),38,el.spec,d.imgs)
 }
}
function stopPreview(){
 cancelAnimationFrame(frameId)
 if(active){active.querySelector('span').textContent='▶ 재생';active=null}
}
function playPreview(i){
 const el=$('[data-do="play'+i+'"]'),canvas=el.querySelector('canvas'),label=el.querySelector('span')
 const pause=active===el
 stopPreview();if(pause)return
 active=el
 const t=performance.now()-(el.elapsed||0)
 let last=-1
 function render(now){
  if(!el.isConnected)return stopPreview()
  el.elapsed=now-t
  const frame=Math.min(359,Math.floor(Math.max(0,el.elapsed)*.024))
  if(frame!==last){Film.draw(canvas,frame,el.spec,d.imgs);last=frame;label.textContent='Ⅱ '+Math.floor(frame/24)+' / 15초'}
  if(el.elapsed>=15000){el.elapsed=0;return stopPreview()}
  frameId=requestAnimationFrame(render)
 }
 render(performance.now())
}
modal.addEventListener('close',()=>{if(!modal.open){modal.querySelectorAll('video').forEach(v=>v.pause());if(active&&modal.contains(active))stopPreview()}})
function analysis(){
 const {market:m,brief:b,ai:a,plan:p}=d,rows=m?.rows||[],top=Math.max(...rows.map(r=>r.priceKRW),b.price)
 const evidence=(r,ours=false)=>`<article class="shop ${ours?'ours':''}"><div class="space"><b>${ours?esc(b.brand)+' <em>우리 매장</em>':'<a target="_blank" rel="noopener noreferrer" href="'+esc(r.url)+'">'+esc(r.name)+ico('ArrowUpRight',15)+'</a>'}</b><strong>${money(r.priceKRW)}</strong></div><div class="bar"><i style="width:${r.priceKRW/top*100}%"></i></div><small>${esc(r.evidence)}</small></article>`
 main.innerHTML=title(rows.length?'이 동네에서 무엇을 강조할까요?':m?'매장 정보로 정한 광고 방향':'매장 조건을 살펴보고 있습니다',esc(b.goal),btn('step0','입력 다시 보기','ArrowLeft','quiet'))+`
 <div class="split"><section class="card market"><div class="space"><h2>${esc(m?.scope||'공개 메뉴 조회')}</h2><em>${!m?'조회 중':!rows.length?'비교 제외':m.mode==='live'?'실시간 조회':m.mode==='snapshot'?'저장 자료':'일부 저장 자료'}</em></div>
 ${rows.map(r=>evidence(r)).join('')||'<p class="hint">'+(m?'현재 비교할 수 있는 공개 메뉴가 없습니다. 매장 정보만으로 기획합니다.':'공개 가격과 서비스 조건을 가져오고 있습니다.')+'</p>'}
 ${evidence({priceKRW:b.price,evidence:b.offer+' · '+(b.sellingPoint||'세부 조건 미입력')},true)}
 ${rows.length?'<small class="source">'+esc(m.source)+' · '+esc(m.asOf)+'<br>기본 길이와 할인 조건이 다릅니다. 상호를 누르면 원문이 열립니다.</small>':''}</section>
 <section class="stack"><div class="card focus"><div class="kicker">${ico('Sparkles')} 광고 방향 · 규칙 기반</div>
 ${a?`<h2>${esc(a.angleA)} <small>vs</small> ${esc(a.angleB)}</h2><p>${esc(a.insight)}</p>`:'<h2>두 가지 광고 방향 찾기</h2><p>가격 조건과 목표 고객을 함께 검토합니다.</p>'}</div>
 ${a?`<div class="card facts">${point('먼저 공략할 고객',esc(a.audience))}${point('첫 시험 지면',Engine.channel[p.channel].name)}<p>${esc(a.rationale)}</p></div>`:''}
 <div class="run ${error?'err':''}">${busy?'<i class="spinner"></i>':ico(error?'CircleAlert':'CircleCheckBig')}<div id="progress">${esc(error||progress||(d.example?'예시 광고 2편 준비 완료':'입력한 내용으로 광고 2편 구성 완료'))}</div></div>
 ${error?btn('retry','다시 만들기','RefreshCw','outline'):''}${d.done?btnGo(2,'광고 두 편 보기'):''}</section></div>`
}
function made(){
 const {ai:a,brief:b}=d
 main.innerHTML=title('첫 3초, 어떤 장면이 더 설득력 있을까요?',d.example?'같은 상품과 가격, 다른 첫 장면. 미리 제작한 광고를 재생해 보세요.':'입력한 내용으로 구성한 15초 무음 미리보기입니다. 눌러서 재생하세요.',btnGo(3,'집행 전 검토'))+`
 <div class="pair">${pair.map(i=>`<article class="card movie">
 ${player(i)}
 <div class="sidecopy"><div class="kicker"><b class="letter">${i}</b>${esc(a['angle'+i])}</div>
 <h2>${esc(a['hook'+i])}</h2><div class="stamps">00:03 — 00:10</div><p>${esc(b.offer)}<br>${money(b.price)}<br>${esc(a.detail)}</p>
 <div class="stamps">00:10 — 00:15</div><p>${d.plan.period!=='영업시간 내'?esc(d.plan.period)+'<br>':''}${esc(a.cta)}</p></div></article>`).join('')}</div>
 <div class="space caption"><span>${ico('CheckCircle2')}720 × 1280　·　24 fps　·　15초</span><span>${b.demo?'가상 매장 · 예시 소재':'매장 입력 기반'}　/　${Engine.channel[d.plan.channel].name}</span></div>`
 paint()
 $$('video').forEach(v=>v.onplay=()=>$$('video').filter(w=>w!==v).forEach(w=>w.pause()))
}
function review(){
 const {brief:b,plan:p,ai:a}=d,c=Engine.channel[p.channel]
 const chk={pending:['도착 페이지와 전환 추적 확인','소재 사용권 및 광고 문구 확인','광고 계정 연결과 최종 승인']}
 main.innerHTML=title('광고주 승인 전 마지막 검토',`${esc(b.brand)}　·　시연용 계획 · 게재되지 않습니다`,btn('step2','소재 다시 보기','ArrowLeft','quiet'))+`
 <div class="split"><section class="card checklist"><div class="space"><h2>타겟과 집행 조건</h2>${btn('edit','수정','Pencil','quiet')}</div>
 ${row('매장 목표',esc(b.goal))}${row('노출 지역',esc(p.region))}${row('소재 타겟',esc(p.description))}
 ${row('방문 희망 시간',esc(p.period))}${row('첫 시험 지면',c.network+'　/　'+c.name)}
 ${row('매체 목표','도착 페이지 유입 → '+p.kind+' 및 결제 대조')}
 ${row('예정 기간',p.start+' — '+p.end+'　('+p.days+'일)')}
 ${row('예산 상한',`<strong>${money(p.budget)}</strong>　·　${p.budget?'초기 A/B 균등 배분':'광고비 없는 게시물 시험'}`)}
 <div class="fine">고객상은 광고 문구를 정하는 가설입니다. 매체의 실제 타겟 옵션과 추적 설정은 계정에서 확인해야 합니다.</div></section>
 <section class="stack"><div class="card checks"><div class="space"><h2>광고 세트 2개</h2></div>
 ${pair.map((i,n)=>`<div class="set"><b class="letter">${i}</b><div><strong>${esc(a['hook'+i])}</strong><small>세로형 · 15초</small></div><b>${money(n?Math.floor(p.budget/2):Math.ceil(p.budget/2))}</b></div>`).join('')}</div>
 <div class="card pending"><h2>${ico('Clock3')} 집행 전 확인할 사항</h2><p>광고 계정 미연결 · 매체 초안 생성 및 게시 전</p>
 ${chk.pending.map(x=>`<div>${ico('Circle',15).replace('undefined','<circle cx="12" cy="12" r="9"/>')}${esc(x)}</div>`).join('')}</div>
 <div class="actions">${btnGo(4,'성과 시뮬레이션')}</div></section></div>`
}
function editPlan(){
 const p=d.plan
 modalShow('집행 조건 수정',`<p>변경한 조건으로 가상 성과가 초기화됩니다. 영상은 유지됩니다.</p><form id="tweak" class="fields">
 <label>지면<select name="channel">${Object.entries(Engine.channel).map(([k,c])=>`<option value="${k}" ${k===p.channel?'selected':''}>${c.name}</option>`).join('')}</select></label>
 ${field('region','노출 지역',p.region,60)}${field('description','소재 타겟',p.description,170)}
 <div class="cols">${field('budget','예산 (원)',p.budget,99999999,'number',0)}${field('days','기간 (일)',p.days,45,'number')}</div>
 ${field('start','시작일',p.start,10,'date')}
 <button class="primary" type="submit">적용하기</button><p id="formerror"></p></form>`)
 $('#tweak input[name=start]').min=Engine.today()
 $('#tweak').onsubmit=async e=>{
 e.preventDefault();const f=Object.fromEntries(new FormData(e.target))
 try{
 if(!f.region.trim()||!f.description.trim()||!/^\d{4}-/.test(f.start)||f.start>'9998-12-31')throw Error('지역, 타겟과 날짜를 확인해 주세요.')
 d.plan={...p,...f,budget:+f.budget,days:+f.days,end:Engine.addDays(f.start,+f.days-1)}
 Object.assign(edit,{budget:+f.budget,days:+f.days}); Object.assign(d.brief,{budget:+f.budget,days:+f.days});saveDraft();sim=null;modal.close();view(3)
 }catch(err){$('#formerror').textContent=err.message}}
}
const cases=['B안 우세','A안 우세','둘 다 손실','추적 누락','목표 달성']
function setCase(n){
 const budget=d.plan.budget,spent=Math.floor(budget/4)
 const A={spent,clicks:132,leads:2,paid:1},B={spent,clicks:65,leads:3,paid:3}
 if(n===2)A.paid=B.paid=0
 if(n===4){
   const t=d.plan.target||6;A.paid=A.leads=0
   B.leads=t;B.clicks=Math.max(t,B.clicks);B.paid=d.plan.countBy==='paid'?t:Math.min(3,t)
 }
 sim={n,rows:n===1?[B,A]:[A,B],margin:Number.isSafeInteger(sim?.margin)&&sim.margin>=0&&sim.margin<=d.brief.price?sim.margin:(firstMargin!==null&&firstMargin<=d.brief.price?firstMargin:Math.min(30000,Math.round(d.brief.price*.4))),tracked:n!==3,applied:false}
}
function caseLabels(p){
 return d.brief.price>=30000&&p.budget>=4&&sim.margin*3>Math.floor(p.budget/4)&&sim.margin<=d.brief.price&&(!p.target||p.target>(p.countBy==='paid'?4:5))?cases:['B 결제 3건','A 결제 3건','결제 0건','추적 누락','목표 달성']
}
function simulation(){
 if(!sim)setCase(0)
 const p=d.plan
 if(!p.budget){
  main.innerHTML=title('광고비 없이 먼저 시험해 보세요.','현재 계획 예산은 0원입니다. 매체에 광고를 집행하지 않습니다.',btn('step3','검토안으로','ArrowLeft','quiet'))+`<div class="split"><section class="card"><h2>두 편을 번갈아 올려 보세요</h2>${row('첫 번째 주','A안을 매장 소식이나 소셜 계정에 게시하세요.') }${row('두 번째 주','같은 요일과 시간대에 B안을 게시하세요.') }${row('비교 방법','게시물마다 다른 문의 문구를 쓰고, 실제 결제로 이어진 건수를 기록하세요.')}<div class="actions">${btn('step2','두 편 다시 보기','Film','outline')}</div></section><section class="card focus"><h2>유료 광고도 비교해 볼까요?</h2><p>검토안에서 예산을 1원 이상으로 변경하면 가상 지출과 전환을 입력해 다음 배분을 시험할 수 있습니다.</p><div class="actions">${btn('edit','가상 예산 설정','Pencil','primary')}</div></section></div>`
  return
 }
 const labels=caseLabels(p)
 main.innerHTML=title('클릭이 많으면 예산도 늘릴까요?','가상 실험입니다. 값을 바꾸면 결제 비용과 남은 예산 배분이 바뀝니다.',btn('step3','검토안으로','ArrowLeft','quiet'))+`
 <div class="simbar"><div class="tabs">${labels.map((s,n)=>n===4&&!p.target?'':btn('case'+n,s,'',sim.n===n?'chosen':'')).join('')}</div><b>가상 예산　${money(p.budget)}</b></div>
 <div class="split lab"><div class="card"><div class="space"><h2>소재별 가상 성과</h2><em>직접 수정 가능</em></div>
 <div class="metrics"><small>입력 항목</small>${pair.map(i=>`<b><span class="letter">${i}</span>${esc(d.ai['angle'+i])}</b>`).join('')}
 ${[['spent','사용액 (원)'],['clicks','클릭'],['leads',p.countBy==='paid'?'주문·신청':p.kind],['paid','결제 고객']].map(([k,t])=>`<span>${t}</span>`+sim.rows.map((r,n)=>`<input aria-label="${pair[n]}안 ${t}" type="number" min="0" max="99999999" data-n="${n}" data-key="${k}" value="${r[k]}">`).join('')).join('')}
 <span>결제당 비용</span><strong id="cac0"></strong><strong id="cac1"></strong><span>광고비 차감 후</span><strong id="net0"></strong><strong id="net1"></strong></div>
 <label class="margin">결제 1명당 공헌이익 (원)<input aria-label="결제 1명당 공헌이익" id="margin" type="number" min="0" max="99999999" value="${sim.margin}"></label>
 <small>광고비를 빼기 전 판매가에서 재료비 등 변동비를 뺀 가정값입니다. 고정비는 제외합니다.</small>
 </div><div class="stack" id="decision" aria-live="polite"></div></div>`
 $('.lab').oninput=e=>{const inp=e.target;if(inp.id==='margin')sim.margin=inp.valueAsNumber;else sim.rows[inp.dataset.n][inp.dataset.key]=inp.valueAsNumber;sim.n=-1;sim.applied=false;$$('.tabs button').forEach((x,n)=>{x.classList.remove('chosen');x.textContent=caseLabels(p)[n]});recommend()}
 recommend()
}
function recommend(){
 const p=d.plan,el=$('#decision');let r
 try{
 if(sim.margin>d.brief.price)throw Error('건당 공헌이익이 판매가를 초과합니다.')
 r=Engine.optimize(sim.rows,sim.margin,p.budget,sim.tracked,p.target,p.countBy)
 }catch(e){el.innerHTML='<div class="card error">'+esc(e.message)+'</div>';for(const n of [0,1])$('#cac'+n).textContent=$('#net'+n).textContent='—';return}
 r.stats.forEach((s,n)=>{$('#cac'+n).textContent=!sim.tracked||s.cac==null?'—':money(s.cac);$('#net'+n).textContent=sim.tracked?(s.net>0?'+':'')+money(s.net):'—';$('#net'+n).className=!sim.tracked?'':s.net>0?'positive':'negative'})
 const win=pair.includes(r.decision),name=win?r.decision+'안에 70% 배정해 재시험':({KEEP:'같은 비율로 추가 시험',TRACK:'추적 복구까지 보류',STOP:'두 편 모두 중단',GOAL:'목표 도달 · 지출 중단',CAP:'예산 소진 · 중단',WAIT:'추가 자료 확인'})[r.decision]
 const bar=(a,b)=>`<div class="allocation"><i style="width:${a}%"></i><i style="width:${b}%"></i></div>`
 el.innerHTML=`<section class="card focus"><div class="kicker">${ico('ChartSpline')} ${sim.applied?'다음 회차 · 가상 배분 적용됨':'다음 집행 제안'}</div>
 <h2>${name}</h2><p>${esc(r.why)}</p>
 <div class="space budget"><span>남은 가상 예산</span><strong>${money(r.left)}</strong></div>
 ${bar(...r.allocation.map(v=>r.left?v/r.left*100:0))}
 <div class="space amounts"><b>A　${money(r.allocation[0])}</b><b>B　${money(r.allocation[1])}</b></div>
 ${r.unspent?'<div class="hold">보류액　'+money(r.unspent)+'</div>':''}</section>
 <section class="card test"><div class="space"><strong>${p.kind} ${p.countBy==='paid'?r.paid:r.leads}건${p.target?' / 목표 '+p.target+'건':''}</strong><strong>${p.countBy==='paid'?'주문·신청 '+r.leads:'결제 '+r.paid}건</strong></div>
 <p>${win?'다음 소재는 ‘'+esc(d.ai['angle'+r.decision])+'’ 방향을 유지하고 도입 문구만 바꿉니다. 표본이 작아 결과는 잠정적입니다.':'시뮬레이션의 결정은 원본 집행안에 반영되지 않습니다.'}</p>
 ${sim.applied?`<div class="next"><b>가상 누적 예산</b><div class="space"><span>A　${money(r.stats[0].spent+r.allocation[0])}</span><span>B　${money(r.stats[1].spent+r.allocation[1])}</span></div></div>`:''}
 <div class="space">${btn('rules','판단 기준','Info','quiet')}${sim.applied?(win?btn('retest'+r.decision,r.decision+'2 도입부 만들기','Film','outline'):btn('undo','가상 적용 취소','RotateCcw','quiet')):btn('apply',win||r.decision==='KEEP'?'가상 배분 적용':'가상 집행 중단','','primary','Check')}</div></section>`
}
function view(n){stopPreview();
 for(const v of $$('video'))v.pause()
 step=n;chrome();[intro,analysis,made,review,simulation][step]();window.scrollTo(0,0)
}
document.addEventListener('play',e=>{if(e.target.tagName==='VIDEO')$$('video').forEach(v=>{if(v!==e.target)v.pause()})},true)
async function onAction(k){
 if(k==='close')return modal.close()
 if(k==='log'){stopPreview();for(const v of $$('video'))v.pause();return info()}
 if(k.startsWith('play'))return playPreview(k.slice(4))
 if(busy)return alertUser('제작이 끝나면 열 수 있습니다.')
 if(k.startsWith('step')){if(k==='step0'&&d){edit=structuredClone(d.brief);if(edit.photo==='own'&&!own.length)edit.photo='none'}return view(Number(k.slice(-1)))}
 if(k==='clear'||k==='new'||k==='example')return reset(k!=='example')
 if(k==='upload')return $('#pics').click()
 if(k==='text'){d=null;chrome();freePhotos();edit.photo='none';saveDraft();return drawArt()}
 if(k==='retry'){if(edit.photo==='own'&&!own.length)return view(0);return start().catch(fail)}
 if(k==='edit')return editPlan()
 if(k.startsWith('case')){setCase(Number(k.slice(-1)));return simulation()}
 if(k==='rules')return modalShow('시뮬레이션 판단 기준',`<p>이번 실험에서 설정한 보수적인 규칙입니다. 실제 매체 학습이나 수익 예측은 포함하지 않습니다.</p>
 ${row('결제당 비용','소재별 사용액 ÷ 결제한 고객 수')}${row('광고비 차감 후','결제 고객 수 × 건당 공헌이익 − 사용액')}
 ${row('중단 및 보류','추적 누락, 예산 소진, 목표 달성, 한쪽 지출 없음 또는 25클릭 미만, 양쪽 모두 손익 0 이하, 합계 결제 4건 미만 순으로 확인합니다.')}
 ${row('다음 시험','광고비 1원당 결제 건수가 상대보다 20% 넘게 높으면 이익이 남는 쪽에 잔액의 70%를 배분합니다. 그 외에는 균등 배분합니다.')}<p>광고 노출 외의 요인과 자연 유입은 통제하지 않았습니다.</p>`)
 if(k.startsWith('retest'))return retest(k.slice(-1))
 if(k==='undo'){sim.applied=false;recommend()}
 if(k==='apply'){
 sim.applied=true;recommend()
 }
}
document.addEventListener('click',e=>{let k=e.target.closest('[data-do]')?.dataset.do;if(k)onAction(k).catch(err=>alertUser(err.message))})
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}})
view(0)
async function retest(winner){
 const base=spec(winner),key=winner+'2',b=d.brief
 const terms=/기장|어깨|가격|비용|금액|얼마|요금/.test(base.hook+base.angle)
 const time=d.plan.period==='영업시간 내'?'':d.plan.period
 const suggestion=terms?(/어깨선까지/.test(base.detail)?'어깨선까지 '+base.price+(/커트 별도/.test(base.detail)?' · 커트 별도':''):base.offer+' '+base.price):
 /브라운/.test(base.offer)?'빛을 따라 달라지는 브라운':(time?time+'의 ':'')+base.offer
 const text=suggestion.length<=26?suggestion:base.offer.slice(0,25)
 const unavailable=b.photo==='own'&&!own.length
 modalShow(key+' · 다음 광고 시험',`<p>가상 성과를 바탕으로 기존 ${winner}안의 첫 문장만 교체합니다. 기존 광고와 예산은 그대로 유지됩니다.</p>
 <div class="trial"><div id="retake"><canvas id="trialPreview" width="720" height="1280"></canvas></div>
 <div>${point('기존 도입부',esc(base.hook))}<p>${terms?'비용에 관한 관심을 바로 확인할 수 있게 가격을 첫 장면에 제시합니다.':'기존의 상품과 분위기를 유지하고 첫 문장에 변화를 줍니다.'}</p>
 <label>새 도입부<input maxlength="28" id="trialHook" value="${esc(text)}"></label><small>가격과 조건을 확인하고 제작하세요.</small>
 <button class="primary wide" id="renderTrial" type="button" disabled>15초 영상 만들기</button>
 <div id="trialStatus">${unavailable?'새로고침 후에는 기존 매장의 원본 사진을 다시 불러와야 합니다.':''}</div>
 </div></div>`)
 if(unavailable)return
 const canvas=$('#trialPreview'),inp=$('#trialHook'),go=$('#renderTrial'),status=$('#trialStatus'),target=$('#retake')
 const imgs=d.imgs
 if(!canvas.isConnected||!modal.open)return
 const draw=()=>{const hook=inp.value.trim();Film.draw(canvas,38,{...base,hook},imgs);go.disabled=!hook||hook===base.hook}
 inp.oninput=draw;draw()
 go.onclick=async()=>{
  if(!inp.value.trim()||inp.value.trim()===base.hook)return
  inp.disabled=true;go.disabled=true
  try{
   const ready=d.example&&key==='B2'&&inp.value.trim()===text
   target.innerHTML=ready?movie('B2'):canvasPlayer(key)
   if(!ready)paint(key,{...base,hook:inp.value.trim()})
   status.textContent=ready?'미리 제작한 B2 예시 · 15초':'입력 문구 반영 · 15초 무음 미리보기'
   go.disabled=false;go.textContent='도입부 다시 수정';go.onclick=()=>{modal.close();retest(winner)}
  }catch(err){inp.disabled=false;go.disabled=false;go.textContent='다시 제작';status.textContent=err.message}
 }
}
