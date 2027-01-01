import {adTypes,openAd,practiceAd,sampleHooks,hooks,differentHeadlines,review,plusDays,channelLink} from './logic.js'
const num=n=>n.toLocaleString('ko-KR')
const day=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
const csvCell=s=>'"'+(/^[\s]*[=+\-@]/.test(String(s))?"'":'')+String(s).replaceAll('"','""')+'"'
// Uncompressed ZIP. Each PNG already has internal compression.
export async function bundle(entries){
 const local=[],central=[],enc=new TextEncoder()
 let at=0,size=0
 for(const [name,blob] of entries){
  const n=enc.encode(name),d=new Uint8Array(await blob.arrayBuffer())
  let crc=-1
  for(const b of d){crc^=b;for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  const head=(dir)=>{
   const h=new Uint8Array((dir?46:30)+n.length),v=new DataView(h.buffer)
   const p=(i,x)=>v.setUint16(i,x,true),q=(i,x)=>v.setUint32(i,x,true)
   q(0,dir?0x02014b50:0x04034b50);p(4,20);
   const j=dir?6:4;p(j,20);p(j+2,2048);p(j+8,33);q(j+10,~crc);q(j+14,d.length);q(j+18,d.length);p(j+22,n.length)
   if(dir)q(42,at)
   h.set(n,dir?46:30);return h
  }
  const h=head(false),c=head(true);local.push(h,d);central.push(c);at+=h.length+d.length;size+=c.length
 }
 const v=new DataView(new ArrayBuffer(22));v.setUint32(0,0x06054b50,true)
 for(const i of [8,10])v.setUint16(i,entries.length,true)
 v.setUint32(12,size,true);v.setUint32(16,at,true)
 return new Blob([...local,...central,v],{type:'application/zip'})
}
function render(img,config,i,format,width=1080){
 const c=document.createElement('canvas'),ctx=c.getContext('2d')
 const h=format==='story'?1920:1350
 c.width=width;c.height=h*width/1080;ctx.scale(width/1080,width/1080)
 if(img){
  const scale=Math.max(1080/img.naturalWidth,h/img.naturalHeight)*config.zoom/100
  const a=img.naturalWidth*scale,b=img.naturalHeight*scale
  ctx.drawImage(img,(1080-a)*config.x/100,(h-b)*config.y/100,a,b)
  const g=ctx.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#06060699');g.addColorStop(.32,'#00000005');g.addColorStop(1,'#060606f7')
  ctx.fillStyle=g;ctx.fillRect(0,0,1080,h)
 }else{
  ctx.fillStyle='#131416';ctx.fillRect(0,0,1080,h)
  ctx.fillStyle='#d1fa4b';ctx.fillRect(75,h*.155,62,9)
  ctx.fillStyle='#424347';ctx.fillRect(75,h*.86,930,2)
 }
 const font=(size,weight)=>weight+' '+size+'px -apple-system,"Apple SD Gothic Neo",sans-serif'
 const print=(str,y,px,color,bold=700)=>{
  do{ctx.font=font(px--,bold)}while(ctx.measureText(str).width>922&&px>22)
  ctx.fillStyle=color;ctx.fillText(str,75,y,922)
 }
 const headline=(i===-1?config.product:config.lines[i]).trim()
 const body=i===-1?config.price:config.cta
 const top=i===-1||headline===config.product?'':config.product
 print(config.brand,h*.11,48,'white')
 let lines=[],size=img?91:122
 do{
  lines=[''];ctx.font=font(size,830)
  for(const char of headline){
   if(ctx.measureText(lines.at(-1)+char).width>920)lines.push(char.trimStart())
   else lines[lines.length-1]+=char
  }
  if(lines.length<=3)break
  size-=3
 }while(size>32)
 const y=img?h*.735:h*.67
 print(top,y-size*(lines.length-1)*1.18-size*.94-12,44,'#d1fa4b')
 lines.forEach((str,j)=>print(str,y-size*(lines.length-1-j)*1.18,size,'white',830))
 print(body,img?y+94:h*.925,48,img?'white':'#d1fa4b',560)
 if(config.practice)print('SAMPLE    /    연습용',h-36,25,'#eee',500)
 return c
}
const png=c=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('저장 실패')),'image/png'))
// Ads are browser-local. Guests have a tab-scoped draft, members a separate slot per account.
// Store text, layout and photo fingerprint only. Never persist the image or an auth token.
const guestKey='bottopia.ads.guest.v1',handoffKey='bottopia.ads.login.v1'
export function discardAdDraft(){
 try{sessionStorage.removeItem(handoffKey)}catch{}
}
export async function mountAds(root,{esc,download,toast,member,order,active=()=>true,adPreset,go}){
 if(!active())return
 const signed=typeof member?.id==='string'&&member.id.length>0
 const key=signed?'bottopia.ads.member.v1.'+member.id:guestKey
 let storage,baseline=null,initial=null,loadFailed=false,transferred=false
 try{
  storage=signed?localStorage:sessionStorage
  baseline=storage.getItem(key)
  if(baseline!==null){
   initial=JSON.parse(baseline)
   if(!initial||typeof initial!=='object'||Array.isArray(initial))throw Error()
  }
 }catch{initial=null;loadFailed=true}
 if(signed){
  try{
   const until=Number(sessionStorage.getItem(handoffKey))
   discardAdDraft()
   if(until>Date.now()){
    const guest=JSON.parse(sessionStorage.getItem(guestKey))
    if(guest&&typeof guest==='object'&&!Array.isArray(guest)&&(!initial||confirm('로그인 전 광고를 열까요? 직접 저장하기 전까지 이 계정의 저장본은 유지됩니다.'))){
     initial=guest;transferred=true
    }
   }
  }catch{}
 }
 let v=openAd(initial,adPreset),img=null,version=0
 let tab='make',demo=false,rows=v.rows,needsPhoto=!!v.custom,original=null
 v.custom=false
 function save(thenLogin=false){
  try{
   const now=storage.getItem(key)
   if((loadFailed||now!==baseline)&&!confirm('저장된 버전이 변경됐거나 읽을 수 없습니다. 현재 편집 내용으로 저장본을 교체할까요?'))return
   const data=JSON.stringify({...v,custom:v.custom||needsPhoto})
   storage.setItem(key,data)
   baseline=data;loadFailed=false
   if(thenLogin){
    sessionStorage.setItem(handoffKey,String(Date.now()+15*60*1000))
    go('login')
    return
   }
  }catch{
   toast('브라우저에 저장할 수 없습니다. 저장 공간과 사이트 설정을 확인해 주세요.')
   return
  }
  if(transferred){
   try{sessionStorage.removeItem(guestKey)}catch{}
   transferred=false
  }
  toast(signed?'이 브라우저에 작업을 저장했습니다.':'이 탭에 임시 저장했습니다. 탭을 닫기 전에 필요한 파일을 내려받으세요.')
 }
 const $=sel=>root.querySelector(sel),all=sel=>[...root.querySelectorAll(sel)]
 const f=(id,label,max=30,kind='text',hint='')=>`<label>${label}<input type="${kind}" data-field="${id}" maxlength="${max}" placeholder="${esc(hint)}" value="${esc(v[id])}"></label>`
 const names=['A','B','C'],metric=['views','clicks','paid','cost']
 const details=()=>adTypes[v.type]
 const suggestions=()=>v.practice?sampleHooks(v.product,v.round):hooks(v.product,v.round,v.type)
 function paint(){
  const holder=$('.renders')
  if(!holder)return
  const visible=!!img||[v.brand,v.product,v.cta,...v.lines].some(t=>t.trim())
  holder.hidden=!visible
  if($('#ad-blank'))$('#ad-blank').hidden=visible
  if(!visible){holder.replaceChildren();return}
  holder.replaceChildren(...names.map((letter,i)=>{
   const div=document.createElement('div')
   const title=document.createElement('span');title.textContent=letter+'  /  '+(v.lines[i]||'문구 미입력')
   const canvas=render(img,v,i,v.format,480)
   canvas.setAttribute('aria-label',letter+'안 '+[v.brand,v.product,v.lines[i],v.cta].filter(Boolean).join(' · '))
   div.append(canvas,title);return div
  }))
 }
 async function practice(){
  const n=++version,b=$('#ad-sample'),sample=new Image()
  b.disabled=true
  try{
   sample.src=new URL('./meal.jpg',import.meta.url).href;await sample.decode()
   if(!active()||n!==version)return
   original={v,img,needsPhoto,tab}
   v=practiceAd();img=sample;needsPhoto=false;rows=v.rows;demo=false;tab='make';show()
  }catch{toast('예시 사진을 열지 못했습니다. 다시 시도하세요.')}finally{b.disabled=false}
 }
 function done(){
  version++
  ;({v,img,needsPhoto,tab}=original)
  original=null;rows=v.rows;demo=false;show()
 }
 function show(){
  root.innerHTML=`<section class="wrap adstudio"><div class="row adhead"><h1>광고 작업실</h1><div class="actions">${v.practice?'<button id="ad-return" class="primary">내 작업으로 돌아가기</button>':'<button id="ad-sample">예시로 연습</button><button id="save">'+(signed?'이 기기에 저장':'임시 저장')+'</button>'}</div></div>
  <div class="switch adsteps">${[['make','소재 제작'],['ready','집행 준비'],['learn','성과와 교체']].map(([k,n])=>`<button data-tab="${k}" aria-pressed="${tab===k}" class="${tab===k?'sel':''}">${n}</button>`).join('')}</div>
  ${v.practice?'':'<p class="ad-storage">'+(signed?'작업은 이 브라우저에 계정별로 저장됩니다. 원본 사진은 저장되지 않습니다.':'임시 저장한 내용은 이 탭에만 남습니다. 원본 사진은 저장되지 않습니다. <button id="ad-login">저장 후 로그인 ↗</button>')+'</p>'}
  <p id="photo-note" class="warn">${v.practice?'연습용 예시입니다. 여기서 바꾼 내용은 내 작업에 저장되지 않습니다.':needsPhoto?'원본 사진을 다시 선택해 주세요. 지금은 문구만 표시됩니다.':''}</p><div id="step"></div></section>`
  if(v.practice)$('#ad-return').onclick=done
  else{
   $('#ad-sample').onclick=practice
   $('#save').onclick=()=>save()
   if(!signed)$('#ad-login').onclick=()=>save(true)
  }
  all('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;show()})
  if(tab==='make')make();if(tab==='ready')ready();if(tab==='learn')learn()
 }
 function next(){tab=tab==='make'?'ready':'learn';show();scrollTo(0,0)}
 function invalidate(){v.checks=[];v.picked=null}
 function resetResults(){
  if(v.rows.some(row=>Object.values(row).some(n=>n>0))){
   if(!confirm('저장한 성과는 이전 회차로 보관하고 새 실험을 시작할까요?'))return false
   archive()
  }
  invalidate();return true
 }
 function archive(){
  v.history=[{round:v.round,lines:[...v.lines],platform:v.platform,format:v.format,rows:v.rows,picked:v.picked},...v.history].slice(0,30)
  v.round++;v.rows=[{},{},{}];rows=v.rows;demo=false;invalidate()
 }
 function bind(){
  all('[data-field]').forEach(el=>el.oninput=()=>{
   const k=el.dataset.field,val=el.type==='range'?Number(el.value):el.value
   if(!resetResults()){show();return}
   if(k.startsWith('h.'))v.lines[Number(k[2])]=val;else v[k]=val
   paint()
  })
 }
 async function file(file){
  if(!file)return
  const n=++version,url=URL.createObjectURL(file)
  try{
   if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15*1024*1024)throw Error()
   const image=new Image();image.src=url;await image.decode()
   if(image.width*image.height>40000000)throw Error()
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('')
   if(n!==version||!active()||v.practice||(v.photoDigest!==digest&&!resetResults()))return
   v.photoDigest=digest;img=image;v.custom=true;needsPhoto=false;show()
  }catch{toast('15MB 이하의 JPG, PNG, WebP를 선택하세요.')}finally{URL.revokeObjectURL(url)}
 }
 function brief(){
  const goal=[v.product,v.price,v.cta,...v.lines,tab==='ready'?({meta:'Meta',google:'Google',tiktok:'TikTok'})[v.platform]:'',v.area,v.url].filter(Boolean).join(' / ')
  const timelineBudget=[v.start,v.end,v.budget?num(+v.budget)+'원':''].filter(Boolean).join(' / ')
  order({brand:v.brand,goal,service:'제작과 집행',timelineBudget})
 }
 function make(){
  const kind=details()
  $('#step').innerHTML=`<div class="adtypes" role="group" aria-label="광고 유형">${Object.entries(adTypes).map(([k,t])=>`<button data-ad-type="${k}" aria-pressed="${v.type===k}">${t.label}</button>`).join('')}</div>
   <div class="layout adlayout">
    <div class="workbench adpreview">
     <div class="row"><h2>시안 미리보기</h2><div class="switch small">${['feed','story'].map((k,i)=>`<button aria-pressed="${v.format===k}" class="${v.format===k?'sel':''}" data-ratio="${k}">${['4:5','9:16'][i]}</button>`).join('')}</div></div>
     ${v.practice?'':`<label class="drop${img?' loaded':''}"><input type="file" accept="image/jpeg,image/webp,image/png" id="upload" aria-label="광고 사진 선택"><span id="ad-blank"><svg viewBox="0 0 48 48" width="42" height="42" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><rect x="5" y="8" width="38" height="32" rx="5"/><path d="m6 34 10-10q2-2 4 0l8 8m-4-4 7-8q2-2 4 0l7 7"/><circle cx="16" cy="17" r="3"/></svg><b>사진을 놓거나 문구부터 써 보세요</b><small>사진 없이도 글자만으로 광고를 만들 수 있어요.</small></span><strong>${img?'사진 바꾸기':'사진 선택'}</strong> JPG · PNG · WebP · 최대 15MB</label>`}
     <div class="renders"></div>
     ${img?`<div class="ranges">${['zoom','x','y'].map((k,i)=>`<label>${['확대','좌우','상하'][i]}<input type="range" min="${i?0:100}" max="${i?100:250}" data-field="${k}" value="${v[k]}"></label>`).join('')}</div>`:''}
     ${v.custom?'<div class="row"><p>사진은 이 기기에서만 편집됩니다.</p><button id="ad-remove">사진 빼기</button></div>':needsPhoto?'<button id="ad-no-photo">사진 없이 계속</button>':''}
     <div class="adexports"><div class="actions"><button id="zip" class="primary">6장 저장 · ZIP</button><button id="menu">${kind.card} 1장 저장</button><button id="ad-copy">문구 저장 · TXT</button></div>
     <p>ZIP에는 문구별로 피드와 스토리가 들어갑니다. 4:5 ${kind.card}에는 브랜드와 ${kind.subject}, ${kind.detail} 항목이 들어갑니다.</p></div>
     <div class="actions">${v.practice?'':'<button id="ad-brief">제작·운영 의뢰</button>'}<button id="next">집행 준비 →</button></div>
    </div>
    <div class="panel form adfields"><h2>${kind.label} 광고</h2>
     ${f('brand','브랜드 또는 상호',22)}${f('product',kind.subject,24)}
     <div class="two">${f('price',kind.detail,24)}${f('cta','행동 유도 문구',24,'text',kind.cta)}</div>
     <div class="row"><h2>첫 문구</h2><button id="lines">문구 3개 제안</button></div>
     ${names.map((l,i)=>`<label class="adheadline"><span>${l}</span><input aria-label="첫 문구 ${l}" data-field="h.${i}" placeholder="직접 입력" maxlength="36" value="${esc(v.lines[i])}"></label>`).join('')}
    </div></div>`
  bind();paint()
  if(!v.practice){
   $('#upload').onchange=e=>file(e.target.files[0])
   $('.drop').ondragover=e=>e.preventDefault();$('.drop').ondrop=e=>{e.preventDefault();file(e.dataTransfer.files[0])}
   $('#ad-brief').onclick=brief
   const dropPhoto=$('#ad-remove,#ad-no-photo')
   if(dropPhoto)dropPhoto.onclick=()=>{
    if(!resetResults())return
    version++;img=null;v.custom=false;needsPhoto=false;delete v.photoDigest;show()
   }
  }
  all('[data-ad-type]').forEach(b=>b.onclick=()=>{
   if(b.dataset.adType===v.type)return
   v.type=b.dataset.adType
   show()
  })
  all('[data-ratio]').forEach(b=>b.onclick=()=>{if(b.dataset.ratio!==v.format&&resetResults()){v.format=b.dataset.ratio;show()}})
  $('#lines').onclick=()=>{
   if(!v.product.trim())return toast(kind.subject+' 항목을 먼저 입력하세요.')
   const next=suggestions()
   if(v.lines.some((l,i)=>l.trim()&&l!==next[i])&&!confirm('직접 입력한 문구를 포함해 첫 문구 3개를 교체할까요?'))return
   if(resetResults()){v.lines=suggestions();show()}
  }
  $('#next').onclick=next
  $('#ad-copy').onclick=()=>{
   const text=[v.brand,v.product,v.price,...v.lines.map((l,i)=>l.trim()?names[i]+' · '+l:''),v.cta].filter(s=>s.trim()).join('\r\n')
   if(!text)return toast('저장할 문구를 입력하세요.')
   download(new Blob(['\uFEFF',text],{type:'text/plain;charset=utf-8'}),v.practice?'SAMPLE-copy.txt':'ad-copy.txt')
  }
  const controls=[$('#zip'),$('#menu')]
  function busy(saving){for(const el of controls)el.disabled=saving}
  function readyForNext(){setTimeout(()=>busy(false),1150)}
  $('#menu').onclick=async()=>{
   if(needsPhoto)return toast('원본 사진을 다시 선택해 주세요.')
   if(!v.product.trim()||(v.type==='food'&&(!v.brand.trim()||!v.price.trim())))return toast(v.type==='food'?'상호, 메뉴명과 가격을 입력해 주세요.':kind.subject+' 항목을 입력하세요.')
   busy(true)
   const name=(v.practice?'SAMPLE-':'')+(v.type==='food'?'menu':v.type)+'.png'
   try{const result=await png(render(img,v,-1,'feed'));if(active())download(result,name)}catch{toast('이미지 저장에 실패했습니다.')}finally{readyForNext()}
  }
  $('#zip').onclick=async e=>{
   if(needsPhoto)return toast('원본 사진을 다시 선택해 주세요.')
   if(!v.brand.trim()||!v.product.trim()||!differentHeadlines(v.lines))return toast('브랜드, '+kind.subject+' 및 서로 다른 문구 3개를 입력하세요.')
   const b=e.currentTarget;busy(true)
   const files=[],source=img,config=structuredClone(v)
   try{
    for(const [i,l] of names.entries())for(const fmt of ['feed','story']){
     const name=(config.practice?'SAMPLE-':'')+l+'-'+fmt+'.png'
     b.textContent=`저장 준비 ${files.length+1}/6`
     files.push([name,await png(render(source,config,i,fmt))])
    }
    const output=await bundle(files);if(active())download(output,(config.practice?'SAMPLE-':'')+'Bottopia-6.zip')
   }catch{toast('이미지 저장에 실패했습니다.')}finally{readyForNext();b.textContent='6장 저장 · ZIP'}
  }
 }
 function ready(){
  const platforms={meta:'Meta',tiktok:'TikTok',google:'Google'}
  const checks=['사진 사용권과 광고 내용을 확인했습니다.','광고 계정, 대상 지역과 예산을 승인받았습니다.','연결 주소와 전환 기록을 시험했습니다.']
  $('#step').innerHTML=`<div class="layout"><div class="workbench"><h2>같은 조건에서 문구만 비교하세요</h2><p>한 매체에서 같은 대상과 기간, 같은 화면비로 비교합니다. 6장은 문구 3개를 각각 두 가지 비율로 만든 파일입니다.</p>
  <div class="renders"></div><p id="guide"></p><p>${!v.custom?'집행 준비표는 내 사진을 첨부한 후에 저장할 수 있어요.':''}</p><button data-tab="make" id="ad-edit">소재 수정</button></div>
  <div class="panel form"><h2>운영 계획</h2><label>매체<select id="platform">${Object.entries(platforms).map(([k,n])=>`<option value="${k}" ${k===v.platform?'selected':''}>${n}</option>`).join('')}</select></label>
  ${f('url',details().link,500,'url')}<div class="two">${f('area','대상 지역',60)}${f('budget','테스트 총예산 (원)',10,'number')}</div>
  <div class="two">${f('start','테스트 시작',10,'date')}${f('end','테스트 종료',10,'date')}</div>
  ${checks.map((l,i)=>`<label class="tick"><input type="checkbox" data-check="${i}" ${v.checks[i]?'checked':''}>${l}</label>`).join('')}
  <button id="csv" class="primary">집행 준비표 저장 · CSV</button><button id="order">이 내용으로 운영 의뢰</button><button id="next">성과 입력 →</button><p>매체 계정에는 아무것도 게시하지 않습니다. CSV는 담당자가 확인할 작업표입니다.</p></div></div>`
  paint();bind()
  $('#platform').onchange=e=>{if(resetResults())v.platform=e.target.value;show()}
  $('#guide').textContent={meta:'Meta · 캠페인 목표 → 광고 세트의 위치·예산·전환 이벤트 → 광고별 소재와 연결 주소를 확인하세요.',tiktok:'TikTok · 세로 소재를 권장합니다. 비교할 두 소재를 선택해 광고 그룹의 분할 테스트를 설정하고, 세 번째는 다음 비교에 쓰세요.',google:'Google · 캠페인 유형과 게재면별 형식을 확인하세요. 이미지 6장만으로 모든 광고 유형에 게재할 수는 없습니다.'}[v.platform]
  all('[data-check]').forEach(el=>el.onchange=()=>{v.checks[Number(el.dataset.check)]=el.checked})
  all('[data-field]').forEach(el=>el.addEventListener('input',()=>{all('[data-check]').forEach(c=>c.checked=false)}))
  $('#next').onclick=next
  $('#ad-edit').onclick=()=>{tab='make';show()}
  $('#order').onclick=brief
  if(v.practice){$('#order').disabled=true;$('#csv').disabled=true}
  $('#csv').onclick=()=>{
   try{
    if(v.practice||!v.custom||needsPhoto||!checks.every((_,i)=>v.checks[i])||!v.area?.trim()||!Number.isSafeInteger(+v.budget)||+v.budget<=0||!v.start||!v.end||v.start>v.end||!v.brand.trim()||!v.product.trim()||!differentHeadlines(v.lines))throw Error('사진, 브랜드와 주제, 서로 다른 문구 3개, 지역, 기간, 예산과 확인 항목을 모두 채워 주세요.')
    const records=[['매체','회차','시안','첫 문구','화면비','지역','시작','종료','테스트 총한도(공통)','연결 주소','상태'],...names.map((l,i)=>[v.platform,v.round+1,l,v.lines[i],v.format,v.area,v.start,v.end,i===0?v.budget:'',channelLink(v.url,v.platform,v.round+1,l,v.format),'미게시'])]
    download(new Blob(['\uFEFF'+records.map(row=>row.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),'plan.csv')
   }catch(e){toast(e.message)}
  }
 }
 function learn(){
  if(!demo)rows=v.rows
  $('#step').innerHTML=`<div class="workbench"><div class="row"><h2>${demo?'가상 데이터로 연습 중':'성과 직접 입력'} · ${esc(v.round+1)}회차</h2><button id="demo">${demo?'실제 기록으로':'예시 결과 보기'}</button></div>
  <p>${v.platform.toUpperCase()} · ${v.format==='feed'?'4:5':'9:16'} · 같은 기간의 누적 수치를 입력하세요. 첫 결제는 클릭 후 취소·환불을 제외한 구매·예약 결제입니다.</p>
  <div class="scores">${names.map((l,i)=>`<div class="panel form"><b>${l} · ${esc(v.lines[i])}</b><div class="two">${metric.map((m,j)=>`<label>${['노출','클릭','첫 결제','지출 (원)'][j]}<input data-index="${i}" data-metric="${m}" value="${esc(rows[i][m]??'')}" min="0" step="1" type="number"></label>`).join('')}</div><output id="score${i}"></output></div>`).join('')}</div>
  <div class="two"><label>목표 첫 결제당 비용 (원)<input id="cap" type="number" value="${esc(v.cap)}"></label><label>채택 후 운영 시작일<input id="run-day" type="date" value="${esc(v.day)}"></label></div>
  <p>검토 기준 예시 · 문구마다 노출 500회 이상과 지출이 있고, 첫 결제 3건 이상인 안 중 목표 단가 이하를 비교합니다. 1·3·7일에 추이를 보고 차이가 10% 안쪽이면 계속 비교하세요. 통계적 유의성을 판정하지 않습니다.</p>
  <h2 id="decision" aria-live="polite"></h2><div class="actions"><button id="choose" class="primary">14일 운영 계획에 추가</button><button id="renew">다음 문구 준비</button></div>
  <p id="follow"></p><div>${v.history.map(h=>`<p>${esc(h.round+1)}회차 · ${esc(h.platform)} · ${h.picked?esc(h.lines[h.picked.index])+' · 교체일 '+esc(h.picked.replace):'비교 종료'}</p>`).join('')}</div></div>`
  let cap=demo?10000:v.cap,run=demo?day():v.day;if(demo){$('#cap').value=10000;$('#run-day').value=run}
  function compute(){
   const result=review(rows.map(r=>Object.fromEntries(metric.map(k=>[k,r[k]??0]))),cap)
   const pick=result.index
   names.forEach((l,i)=>{const a=result.data?.[i];$('#score'+i).textContent='클릭률 '+(a?.ctr!=null?(a.ctr*100).toFixed(2)+'%':'—')+' · 첫 결제당 '+(a?.cpa!=null?num(Math.round(a.cpa))+'원':'—')})
   const over=!!(!demo&&+v.budget&&result.total>+v.budget)
   $('#decision').textContent=(demo?'예시 · ':'')+(cap===''?'목표 첫 결제당 비용을 입력하세요':over?'예산 초과 · 지출을 먼저 확인하세요':({invalid:'입력값을 확인하세요',hold:'목표 단가를 충족한 안이 없습니다',close:'차이가 작습니다. 비교를 이어가세요',collect:'비교할 데이터를 더 모아 주세요',candidate:names[pick]+'안 · 14일 운영 후보'})[result.status])
   $('#choose').disabled=over||demo||pick===undefined||!run;$('#renew').disabled=demo
   $('#choose').onclick=()=>{v.picked={index:pick,start:run,replace:plusDays(run,14)};compute()}
   const follow=v.picked&&!demo?v.picked:demo&&pick!==undefined&&run?{start:run,replace:plusDays(run,14),index:pick}:null
   $('#follow').textContent=follow?names[follow.index]+'안 · '+[1,3,7].map(n=>plusDays(follow.start,n)).join(' / ')+' 점검 · '+follow.replace+' 교체'+(day()>=follow.replace?' 예정일 도달':''):''
  }
  all('[data-metric]').forEach(el=>el.oninput=()=>{rows[+el.dataset.index][el.dataset.metric]=Number(el.value);if(!demo)v.picked=null;compute()})
  $('#cap').oninput=e=>{cap=e.target.value===''?'':+e.target.value;if(!demo){v.cap=cap;v.picked=null}compute()}
  $('#run-day').oninput=e=>{run=e.target.value;if(!demo){v.day=run;v.picked=null}compute()}
  $('#demo').onclick=()=>{demo=!demo;rows=demo?[2,7,3].map((paid,i)=>({views:2200,clicks:[92,74,65][i],paid,cost:30000})):v.rows;learn()}
  $('#renew').onclick=()=>{if(!confirm('현재 회차를 기록하고 새 문구로 바꿀까요?'))return;archive();v.lines=suggestions();tab='make';show()}
  compute()
 }
 show()
}
