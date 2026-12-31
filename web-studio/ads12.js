// Advertising preview. No URL fetch, account connection, ad delivery, or charge.
const p12=(()=>{
 const L=()=>cinema10.mark('brand'), names=()=>t(['사진 중심','브랜드 중심','문구 중심'],['Photo','Brand','Headline']);
 let session=null,paint=null,changeKey=0,photoKey=0,pending=null,frame;
 const langSet=()=>t(['반려동물','미용실','뷰티','사진관','카페','베이커리','러닝','음식점','꽃집'],['Pets','Salon','Beauty','Photo','Café','Bakery','Fitness','Dining','Florist']);
 const region=()=>t(['서울 성수동','서울 연희동','전국','제주 애월읍','서울 망원동','서울 연남동','서울 잠실동','서울 을지로','서울 서촌'],['Seongsu, Seoul','Yeonhui, Seoul','Korea','Aewol, Jeju','Mangwon, Seoul','Yeonnam, Seoul','Jamsil, Seoul','Euljiro, Seoul','Seochon, Seoul']);
 const stages=()=>t(['광고 시안','예산 설정','계획 검토'],['Creative','Budget','Review']);
 function landing(draft){
   const item=(key,icon,txt)=>btn(key,txt,'',icon),extra=!!dxState;
   const items=[6,1,5,2,4,8,7,0,3],controls=(k,i,name)=>ib('nine:ads~'+k,i,name,'h9-'+k,'aria-controls="h9-ads"');
   return `<div class="p12">
    <section class="p12-lead">
     <h1>${t('가게 이름 하나로','One business name.')}<br><span>${L()}${t('광고 시안 세 가지','Three ad concepts.')}</span></h1>
     <p>${t('사진 한 장으로 15초 광고 영상까지 만들어 보세요.','Turn a photo into a 15-second video ad.')}</p>
     <small class="p12-local">${t('이 기기에서만 제작합니다. 광고 게시와 결제는 없습니다.','Made on this device. No publishing or charges.')}</small>
     <div class="p12-input">${ico('Globe',21)}<input id="a9-name" type="text" maxlength="350" enterkeyhint="go" spellcheck="false" autocapitalize="off" autocomplete="off" value="${esc(draft)}" placeholder="${t('가게 이름 또는 웹사이트 주소','Business name or website')}" aria-label="${t('가게 이름 또는 웹사이트 주소','Business name or website')}" aria-describedby="a9-note">${btn('nine:begin',t('시안 보기','Start')+ico('ArrowRight',18),'p12-primary')}</div>
     <div id="a9-note" role="alert"></div>
     <div class="p12-links">${item('p12:upload','ImagePlus',t('사진으로 시작','Use a photo'))}${item('p12:example~5','Play',t('예시로 체험','Try an example'))}${extra?item('p12:resume','RotateCcw',t('이어서 작성','Resume')):item('v6:quote','ReceiptText',t('비용 안내','Pricing'))}</div>
     <input type="file" hidden id="p12-file" accept="image/png,image/jpeg,image/webp">
    </section>
    <section id="p12-strip" aria-label="${t('업종별 시안','Ad examples')}">
     <div id="h9-ads">${items.map(i=>`<button data-a="v6:example-${i}" aria-label="${esc(dxAds()[i][2])}">${edition.poster(i)}<span>${langSet()[i]} ${ico('ArrowUpRight',17)}</span></button>`).join('')}</div>
     <div class="p12-pager">${controls('prev','ArrowLeft',t('이전 시안','Previous'))}<div></div>${controls('next','ArrowRight',t('다음 시안','Next'))}</div>
    </section>
    <div class="p12-guide">
      <div><h2>${t('어디까지 도와주나요?','What can I do here?')}</h2><small>${dxDemo()}</small></div>
      ${[
        ['nav:batch',t('사진 한 장으로 직접 만들기','Design from a photo'),t('문구를 바꾸고 피드와 스토리용 이미지 6장을 저장하세요.','Edit the copy and save six images for feed and stories.')],
        ['nine:manual',extra?t('작성 중인 계획 열기','Resume your plan'):t('광고 운영 계획 세우기','Plan a campaign'),t('직접 운영과 운영 지원 비용을 비교하고 매체와 예산을 정하세요.','Compare self-managed and managed options, then set a channel and budget.')],
        ['dx-report',t('성과 보고서 예시 보기','Explore a sample report'),t('광고비를 회수하려면 매장에 몇 명이 더 와야 하는지 확인하세요.','See how many extra visits would cover your spending.')]
      ].map(([key,name,note])=>`<button data-a="${key}"><div><strong>${name}</strong><span>${note}</span></div>${ico('ArrowUpRight',21)}</button>`).join('')}
      <footer>${btn('nine:salon',t('미용실 운영 예시','Salon plan'),'')}${extra?btn('v6:quote',t('비용 안내','Pricing'),''):''}${btn('nav:jobs',t('내 광고','My ads'),'','Folder')}</footer>
    </div></div>`
 }
 function mount(){
  const row=$('#h9-ads');let raf=0
  function pos(){
   const center=row.clientWidth/2+row.scrollLeft
   for(const c of row.children){
     const d=Math.max(-1,Math.min(1,(c.offsetLeft+c.clientWidth/2-center)/(row.clientWidth/2)))
     c.style.setProperty('--arc',String(d*d));c.style.setProperty('--roll',String(d))
   }
   const track=$('.p12-pager>div');if(track)track.style.setProperty('--fraction',String(row.scrollLeft/Math.max(1,row.scrollWidth-row.clientWidth)))
  }
  const sync=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(pos)}
  const resize=new ResizeObserver(sync);resize.observe(row);row.addEventListener('scroll',sync,{passive:true});pos()
  row.addEventListener('keydown',e=>{if(!['ArrowRight','ArrowLeft'].includes(e.key))return;e.preventDefault();let n=e.key==='ArrowRight'?e.target.nextElementSibling:e.target.previousElementSibling;if(n){n.focus({preventScroll:true});n.scrollIntoView({inline:'center',block:'nearest'})}})
  const before=clean;clean=()=>{resize.disconnect();cancelAnimationFrame(raf);before?.()}
 }
 function guess(str){
   const rules=[/pet|애견|동물|반려|강아지/i,/hair|미용|헤어|살롱|커트|salon/i,/beauty|serum|뷰티|세럼|코스메|화장품/i,/photo|사진관|스냅/i,/cafe|café|coffee|커피|카페|라테/i,/bread|bak|빵|베이커|제과|크루아상|levain/i,/run|fitness|러닝|운동|헬스|필라테스/i,/deli|bistro|pasta|레스토랑|식당|파스타|국수|분식|고깃집|한식/i,/flower|flor|꽃|플라워/i];
   return rules.findIndex(r=>r.test(str))
 }
 // A headline edit belongs to one design. Keep the other suggestions in sync.
 function suggest(lines){
  const x=session.x;
  x.lines=lines.map((line,i)=>session.customLines.has(i)?x.lines[i]:line)
 }
 function changeStyle(i,update=true){
  const x=session.x,d=btMeeting.defaults(i);x.template=i;x.sample=x.photo?-1:i;x.isExample=!x.photo||session.exampleSource
  if(!session.customProduct)x.sector=d.sector;
  if(!session.customGoal)x.goal=d.goal;
  x.industry=d.industry;
  suggest(session.customProduct?copyFor(x):d.lines);
  if(update){
   session.edited.add('industry');session.retained.delete('industry')
   adfilm14.reset(session,true);session.neutral=false;studio()
  }
 }
 function start(base,n=-1,example=false,photo=''){
   let x=structuredClone(base),fromLink='',rev=Number.isInteger(x.template)&&x.template>=0&&x.template<9;
   if(!x.store&&dxLink(x.link)){const host=new URL(x.link).hostname.replace(/^www\./,'');if(!/(?:naver|naver\.me|kakao|instagram|facebook|google|coupang|tiktok|youtube|linktr|shopify|maps|goo|me2)\./i.test(host)){x.store=dxTxt(host.split('.')[0].replace(/[-_]+/g,' '),60);fromLink=host}}
   const inferred=guess([x.store,x.link,x.industry,x.sector].join(' ')),index=n>=0?n:rev?x.template:inferred<0?4:inferred,d=btMeeting.defaults(index)
   if(example){x.store=d.store;x.region=region()[index];x.sector=d.sector;x.goal=d.goal}
   if(photo)x.photo=photo;
   if(!x.photo&&dxImg(x.image)&&!rev&&!x.isExample)x.photo=x.image
   const existing=x.lines?.length===3,custom=!!x.sector&&!example
   session={editing:true,x,fromLink,explicitSample:example||!!base.isExample,edited:new Set(),retained:new Set(),exampleSource:!!x.photo&&!!x.isExample,customGoal:[0,1,2].includes(x.goal)&&!example,customProduct:custom,customLines:new Set(existing?[0,1,2]:[]),language:lang,original:base.id,message:'',neutral:!example&&!rev&&inferred<0&&!x.sector}

   changeStyle(index,false)
   if(session.neutral){
     x.sector='';x.lines=t(['오늘의 추천','지금 만나보세요','당신을 위한 선택'],['Today’s pick','Discover something new','Picked for you'])
   }
   if(!['A','B','C'].includes(x.design))x.design='B'
   dxState=base;dxStep=0;go('admaker')
 }
 function copyFor(x){
   const s=dxTxt(x.sector,33)
   return t([s+' 이야기',s,(x.goal===2?'직접 만나보세요':x.goal===0?'지금 예약해 보세요':'가까이에서 만나요')],['Discover '+s,s,x.goal===0?'Book your spot':x.goal===2?'Take a closer look':'Come by today'])
 }
 function launch(fn){
  if((dxState&&[dxState.store,dxState.link,dxState.sector,dxState.image,dxState.region].some(Boolean))||session&&session.original===dxState?.id){
   pending=fn;modal(t('새 시안으로 시작할까요?','Start a new creative?'),`<p>${t('작성 중인 내용이 바뀝니다. 내 광고에 저장한 계획은 유지됩니다.','The current draft will be replaced. Saved plans are kept.')}</p><div class="a9-options">${btn('close',t('취소','Cancel'))}${btn('p12:confirm',t('새로 시작','Start over'),'primary')}</div>`);return
  }
  fn()
 }
 const styleNames=()=>dxAds().map(a=>a[2]);
 // Keep the previous values editable, but distinguish example data from
 // confirmed business information when the example photo is replaced.
 function inherited(){
  const {x,retained}=session
  const label=t(['상호','업종','상품','지역','문구'],['Name','Industry','Product','Area','Headline'])
  const i='ABC'.indexOf(x.design)
  return ['store','industry','sector','region','copy'].flatMap((k,j)=>{
   if(!retained.has(k)||k==='copy'&&(session.customLines.has(i)||session.customProduct))return []
   return [[k,label[j],k==='copy'?x.lines[i]:x[k]]]
  })
 }
 function showRetained(){
  const el=$('#p12-review');if(!el)return
  const fields=inherited()
  el.hidden=!fields.length
  el.innerHTML=fields.length?esc(t('예시에서 가져온 항목','From the example')+' · '+fields.map(r=>r[1]).join(', '))+' '+btn('p12:review',t('확인·수정','Review'),'','Pencil'):''
 }
 function review(transfer=false){
  const fields=inherited()
  modal(t('예시 정보가 남아 있어요','Review example details'),`<div class="p12-confirm">
   <p>${t('올린 사진에 맞는 정보인지 확인하세요. 바꿀 항목을 누르면 편집할 수 있습니다.','Check these details against your photo. Select a field to edit it.')}</p>
   ${fields.map(([k,name,v])=>btn('p12:field~'+k,'<span>'+name+'</span><strong>'+esc(v)+'</strong>'+ico('Pencil',15),'')).join('')}
   ${btn('p12:retain~'+Number(transfer),transfer?t('확인 후 예산 설정','Confirm and set budget'):t('확인한 정보 사용','Keep these details'),'p12-primary')}
   </div>`,'p12-dialog')
 }
 function studio(){
   if(!session||session.original!==dxState?.id){route='promote';try{history.replaceState(navRecord(),'','#promote')}catch{}draw(true);return}
   const x=session.x;session.editing=true;
   if(dxState.p12&&!session.seenOrder){session.seenOrder=true;for(const k of ['budget','margin','channel','service','memo','link','day','time'])x[k]=dxState[k]}
   if(session.language!==lang){adfilm14.reset(session,true);const d=btMeeting.defaults(x.template);if(!session.customProduct&&!session.neutral)x.sector=d.sector;suggest(session.neutral?t(['오늘의 추천','지금 만나보세요','당신을 위한 선택'],['Today’s pick','Discover something new','Picked for you']):session.customProduct?copyFor(x):d.lines);x.industry=d.industry;session.language=lang}
   const input=(id,label,ph,max=60)=>`<label><span>${label}</span><input data-p12="${id}" value="${esc(x[id])}" maxlength="${max}" placeholder="${ph}" autocomplete="off"></label>`;
   const chosen='ABC'.indexOf(x.design)
   app.innerHTML=`<div class="p12-edit">
     <div class="p12-top">${btn('nav:promote',ico('ArrowLeft',17)+'Boto Ads','')}<span>${stages().map((s,i)=>`<b>${i+1}　${s}</b>`).join(ico('ChevronRight',14))}</span><small>${t('시뮬레이션','Simulation')}</small></div>
     <div class="p12-studio"><section class="p12-form">
     <div class="p12-row"><h2>${t('가게 정보','Your business')}</h2>${btn('p12:upload',t(x.photo?'사진 변경':'내 사진','Your photo'),'','ImagePlus')}</div>
     <input type="file" hidden id="p12-file" accept="image/png,image/jpeg,image/webp">
     ${x.link?`<small class="p12-host">${ico('Link',14)}${dxLink(x.link)?esc(new URL(x.link).hostname):t('예산 설정에서 주소를 확인하세요','Check the URL in Budget')} · ${t('도착 주소로만 사용','Destination only')}</small>`:''}
     ${input('store',t('상호 또는 브랜드','Name or brand'),t('가게 이름','Business name'),65)}
     <label><span>${t('업종별 스타일','Industry style')}</span><select id="p12-kind">${opts(styleNames().map((s,i)=>[i,s]),x.template)}</select></label>
     ${input('sector',t('홍보할 상품 또는 서비스','Product or service'),t('예) 아침에 구운 식빵','e.g. Fresh sourdough'),64)}
     ${input('region',t('지역','Market area'),t('동네, 도시 또는 전국','City, area or nationwide'),65)}
     <div class="p12-field">${t('목표','Goal')}</div><div class="p12-opt">${t(['예약','매장 방문','구매'],['Bookings','Visits','Sales']).map((s,i)=>btn('p12:goal~'+i,s,'','','aria-pressed="'+(i===x.goal)+'"')).join('')}</div>
     <button type="button" class="p12-converse" aria-label="${t('보토에게 요청하기','Ask Boto')}" data-a="p12:ask">${L()}<span>${t('보토에게 요청하기','Ask Boto')}</span>${ico('ChevronRight',15)}</button>
     </section>
     <section class="p12-proof">
      <div class="p12-row"><h1>${t('광고 시안을 고르세요','Choose an ad')}</h1><div class="p12-opt">${['4:5','9:16'].map((s,i)=>btn('p12:ratio~'+i,s,'','','aria-pressed="'+(!!i===x.tall)+'"')).join('')}</div></div>
      <p>${x.isExample?t('예시 사진입니다. 내 사진으로 바꿔 볼 수 있어요.','Sample photo. Replace it with your own.') :t('올려 주신 사진에 세 가지 디자인을 적용했습니다.','Three layouts using your photo.')} ${session.fromLink?t('주소에서 추정한 이름을 확인하세요.','Check the name suggested from the URL.'):''}<span id="p12-review" role="status" hidden></span></p>
      <div class="p12-cards" data-tall="${x.tall}">${names().map((title,i)=>`<button type="button" data-a="p12:pick~${i}" aria-pressed="${i===chosen}"><div><canvas width="560" height="700" aria-hidden="true"></canvas><b>${ico('Check',15)}</b></div><span>${'ABC'[i]}　${title}</span></button>`).join('')}</div>
      <div class="p12-tools"><label><span>${t('선택한 시안의 문구','Selected headline')}</span><div>${ico('Pencil',16)}<input id="p12-copy" maxlength="60" value="${esc(x.lines[chosen])}"></div></label>
      ${ib('p12:zoom','Expand',t('크게 보기','Expand'))}${btn('p12:download','PNG','f14-png','Download','aria-label="'+t('선택 시안 PNG 저장','Save this design as PNG')+'"')}${btn('p12:film',t('15초 영상','15s video'),'f14-launch','Clapperboard','aria-haspopup="dialog"')}</div>
      <div id="p12-err" role="alert"></div>
      <div class="p12-next"><div><b id="p12-goal"></b><p id="p12-guidance"></p></div>${x.local15?btn('local:back',t('매장으로','Back to Local')+ico('ArrowRight',17),'p12-primary'):btn('p12:budget',t('예산 설정','Set budget')+ico('ArrowRight',17),'p12-primary')}</div>
     </section></div></div>`
   const wrap=$('.p12-edit');wrap.oninput=e=>{
     const el=e.target,key=el.dataset.p12
     if(key){session.edited.add(key);session.retained.delete(key);x[key]=el.value;if(key==='sector'){session.customProduct=true;session.neutral=false;suggest(copyFor(x));$('#p12-copy').value=x.lines['ABC'.indexOf(x.design)]}}
     else if(el.id==='p12-copy'){const i='ABC'.indexOf(x.design);x.lines[i]=el.value;session.customLines.add(i)}
     else return
     adfilm14.reset(session);showRetained();error('');queue()
   }
   $('#p12-kind').onchange=e=>changeStyle(+e.target.value)
   refresh();loadProof();adfilm14.actionState(x)
 }
 function refresh(){
  const x=session.x,i='ABC'.indexOf(x.design);$('#p12-copy').value=x.lines[i];showRetained()
  $$('.p12-cards button').forEach((el,k)=>el.setAttribute('aria-pressed',String(k===i)))
  $$('.p12-form .p12-opt button').forEach((el,k)=>el.setAttribute('aria-pressed',String(k===x.goal)))
  $('#p12-goal').textContent=dxGoals()[x.goal]
  const guidance=[t('예약을 마친 손님의 실제 방문을 확인합니다.','Count visits after booking.'),t('쿠폰 사용이나 매장 결제로 방문을 확인합니다.','Check coupon use or in-store payments.'),t('취소와 반품을 제외한 주문을 확인합니다.','Track purchases after returns.')][x.goal]
  $('#p12-guidance').textContent=x.local15?t('LOCAL 소재 작업 · 광고 집행과 결제는 없습니다.','Local creative only. No launch or billing.'):[x.day&&dxDays()[x.day],x.time&&dxTimes()[x.time],guidance].filter(Boolean).join(' · ')
 }
 function error(msg){let e=$('#p12-err')||$('#a9-note');if(e)e.textContent=msg}
 function values(){let x=session.x;return {...x,store:dxClean(x.store)||t('우리 가게','Your brand'),sector:dxClean(x.sector)||t('상품명','Product'),lines:x.lines.map(v=>dxClean(v)||t('문구를 입력하세요','Add your headline'))}}
 async function loadProof(){
   const key=++changeKey,el=$('.p12-cards');paint=null
   try{const draw=await btMeeting.proof12(values());if(key!==changeKey||!el?.isConnected)return;paint=draw;paintAll()}catch{if(el?.isConnected)error(t('사진을 열 수 없습니다. 다른 파일을 선택하세요.','Could not load this photo. Please try another.'))}
 }
 function paintAll(){if(!paint||route!=='admaker')return;let s=values();$$('.p12-cards canvas').forEach((c,i)=>paint(c,s,i,580))}
 function queue(){cancelAnimationFrame(frame);frame=requestAnimationFrame(paintAll)}
 function proof(stamp=false){if(!paint)return;let c=document.createElement('canvas');paint(c,values(),'ABC'.indexOf(session.x.design),1080,stamp);return c}


 function ask(){
   const examples=t(['평일 오후 예약을 늘리고 싶어요','주말 매장 방문을 늘리고 싶어요','제품 구매로 연결하고 싶어요'],['Get more weekday afternoon bookings','Bring more people in on weekends','Increase product sales'])
   modal(t('보토에게 요청하기','Ask Boto'),`<div class="p12-ask"><p>${t('원하는 목표와 요일, 시간대를 적어 주세요. 요청에서 찾은 조건만 제안합니다.','Describe your goal, preferred days or time. Boto matches these details locally.')}</p><textarea id="p12-request" maxlength="210" placeholder="${examples[0]}">${esc(session.message)}</textarea><div>${examples.map((s,i)=>btn('p12:tip~'+i,s,'')).join('')}</div><output id="p12-result"></output>${btn('p12:apply',t('제안 적용','Apply changes'),'p12-primary')}</div>`,'p12-dialog')
   const input=$('#p12-request'),out=$('#p12-result'),use=$('[data-a="p12:apply"]')
   const update=()=>{
    const s=dxClean(input.value),p={}
    const match=(key,rules,offset=0)=>{const f=rules.map((re,i)=>re.test(s)?i+offset:-1).filter(i=>i>-1);if(f.length===1)p[key]=f[0]}
    match('goal',[/예약|book|appointment/i,/방문|방문객|visit|bring more people|foot traffic/i,/구매|판매|매출|sales?|orders?/i])
    match('day',[/평일|weekday/i,/주말|weekend/i],1);match('time',[/아침|오전|morning/i,/점심|lunch/i,/오후|afternoon/i,/저녁|evening/i],1)
    if(/하지 않|말고|제외|except|instead|don't|not |no |avoid/i.test(s))for(const key of Object.keys(p))delete p[key]
    const items=Object.entries(p).map(([k,i])=>({goal:dxGoals(),day:dxDays(),time:dxTimes()})[k][i]);use.disabled=!items.length
    out.textContent=items.join(' · ')||t('예약, 매장 방문, 구매 중 원하는 목표를 알려주세요.','Try bookings, visits or sales.')
    session.proposal=p;session.message=s
   }
   input.oninput=update;update();input.focus()
 }
 async function filePick(el,dropped){
   const file=dropped||el?.files?.[0];if(!file||!el?.isConnected)return;el.value=''
   const key=++photoKey,active=()=>el.isConnected&&key===photoKey
   el.setAttribute('aria-busy','true')
   try{
    if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>2e7)throw Error()
    const im=await createImageBitmap(file),c=document.createElement('canvas'),r=Math.min(1,1600/Math.max(im.width,im.height))
    if(!active()){im.close();return}
    c.width=Math.max(1,Math.round(im.width*r));c.height=Math.max(1,Math.round(im.height*r))
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close();const url=c.toDataURL('image/webp',.93)
    if(route==='promote'){
      const value=dxClean($('#a9-name').value),base=dxNew()
      if(value){
       const parsed=front9.parseEntry(value)
       if(parsed.error)return error(parsed.error)
       base[parsed.key]=parsed.value
      }
      return launch(()=>start(base,-1,false,url))
    }
    if(route==='admaker'){
     if(session.explicitSample&&session.x.isExample){
      session.retained=new Set(['store','industry','sector','region','copy'].filter(k=>!session.edited.has(k)))
     }
     adfilm14.reset(session,true);Object.assign(session.x,{sample:-1,photo:url,isExample:false});session.exampleSource=false;studio()
    }
   }catch{if(active())error(t('20MB 이하의 JPG, PNG, WebP를 선택하세요.','Choose a JPG, PNG or WebP under 20 MB.'))}
   finally{if(active())el.removeAttribute('aria-busy')}
 }
 document.addEventListener('change',e=>{if(e.target.id==='p12-file')filePick(e.target)})
 function validate(download=false){
   const x=session.x,index='ABC'.indexOf(x.design)
   for(const [key,label] of [['store',t('가게 이름','business name')],['sector',t('상품이나 서비스','product or service')],['region',t('지역','area')],['copy',t('선택한 문구','headline')]]){
    if((download&&(key==='region'||key==='sector'&&x.design==='B'))||dxClean(key==='copy'?x.lines[index]:x[key]))continue
    const el=key==='copy'?$('#p12-copy'):$('[data-p12="'+key+'"]');el.focus();error(t(label+' 항목을 입력해 주세요.','Enter your '+label+'.'));return
   }
   return true
 }
 function finish(){
   if(!validate())return
   if(inherited().length)return review(true)
   const x=session.x,index='ABC'.indexOf(x.design)
   const c=proof();if(!c)return error(t('사진을 확인한 뒤 다시 시도하세요.','Check the photo and try again.'))
   const y=structuredClone(x)
   for(const k of ['store','region','sector'])y[k]=dxClean(y[k])
   Object.assign(y,{lines:y.lines.map(dxClean),headline:dxClean(y.lines[index]),image:c.toDataURL('image/jpeg',.92),reference:'',p12:true})
   session.editing=false;session.seenOrder=false;dxState=y;dxStep=0;go('order')
 }
 function act12(action){
  const [k,arg]=action.split('~'),i=Number(arg),x=session?.x
  if(k==='mp4')return adfilm14.download(dxState)
  if(k==='upload')return $('#p12-file')?.click()
  if(k==='confirm'){const next=pending;pending=null;closePop();return next?.()}
  if(k==='example'&&dxAds()[i])return launch(()=>start(dxNew(),i,true))
  if(k==='revise'){
   const saved=dxCache.get(arg);if(!saved)return
   return launch(()=>{const fresh=dxNew();for(const field in fresh)if(!['id','createdAt','previous'].includes(field)&&Object.hasOwn(saved,field))fresh[field]=structuredClone(saved[field]);fresh.previous=saved.id;start(fresh)})
  }
  if(k==='resume'){if(session?.original===dxState?.id&&session&&dxState&&session.editing)return go('admaker');return dxOpen()}
  if(k==='redo'&&dxState){
    if(session?.original===dxState.id){session.seenOrder=false;return go('admaker')}
    return start(dxState)
  }
  if(!x||route!=='admaker')return
  if(k==='review')return review()
  if(k==='field'){
   closePop()
   const el=arg==='industry'?$('#p12-kind'):arg==='copy'?$('#p12-copy'):$('[data-p12="'+arg+'"]')
   el?.focus();el?.select?.();return
  }
  if(k==='retain'){closePop();session.retained.clear();showRetained();if(i)finish();return}
  if(k==='ask')return ask()
  if(k==='tip'){const el=$('#p12-request');el.value=$('[data-a="p12:tip~'+i+'"]').textContent;el.oninput();return}
  if(k==='apply'){
   if('goal' in session.proposal){if(x.goal!==session.proposal.goal)adfilm14.reset(session);session.customGoal=true;if(session.customProduct)suggest(copyFor({...x,...session.proposal}))}
   Object.assign(x,session.proposal);closePop();refresh();queue()
   return
  }
  if(k==='goal'){if(x.goal!==i)adfilm14.reset(session);x.goal=i;session.customGoal=true;if(session.customProduct)suggest(copyFor(x));refresh();queue()}
  if(k==='pick'){if(x.design!=='ABC'[i])adfilm14.reset(session);x.design='ABC'[i];refresh();error('')}
  if(k==='ratio'){x.tall=!!i;$('.p12-cards').dataset.tall=x.tall;$$('.p12-proof .p12-opt button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));queue()}
  if(['download','budget','zoom','film'].includes(k)&&$('#p12-file')?.hasAttribute('aria-busy'))return error(t('사진을 여는 중입니다. 잠시 후 다시 시도하세요.','Please wait for your photo to finish loading.'))
  if(k==='budget'&&!x.local15)return finish()
  if(k==='film')return adfilm14.open(session)
  if(k==='zoom'||k==='download'){
   if(k==='download'&&!validate(true))return
   const c=proof(k==='download');if(!c)return error(t('사진이 열리면 다시 시도하세요.','Try again when the photo is ready.'))
   if(k==='zoom'){
     modal(t('시안 ','Design ')+x.design+' · '+(x.tall?'9:16':'4:5'),'<div class="p12-full"></div>','p12-dialog');$('.p12-full').append(c);return
   }
   const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download='Bottopia-'+x.design+'-'+c.width+'x'+c.height+'.png';a.click()
  }
 }
 function resumeEntry(x,link){if(!session||!session.editing||session.original!==x?.id||!x)return false;return session.x.store===link||session.x.link===link}
 return {fromLocal:base=>launch(()=>start(base,1)),landing,mount,studio,start,act:act12,drop:file=>filePick($('#p12-file'),file),resumeEntry,hasDraft:x=>!!session&&session.editing&&session.original===x?.id}
})()


function pricePanel12(x){
 const choose=(k,label,values)=>`<label class="dx-field"><span>${label}</span><select data-dx="${k}">${opts(values.map((s,i)=>[i,s]),x[k])}</select></label>`;
 return `<section class="dx-box p9-fields">
 <div class="p12-recap"><button data-a="dx-zoom:${x.id}" aria-label="${t('소재 크게 보기','Expand ad')}">${dxVisual(x)}</button><div><small>${esc(x.store)} · ${esc(x.region)} · ${x.tall?'9:16':'4:5'}${x.isExample?t(' · 예시 사진',' · Sample photo'):''}</small><h2>${esc(x.headline)}</h2><p>${dxGoals()[x.goal]} · ${esc(x.sector)}</p>${btn('p12:redo',t('시안과 가게 정보 수정','Edit creative and details'),'','Pencil')}${adfilm14.get(x)?btn('p12:mp4',t('15초 영상 ','15s video ')+x.film14.variant+' · MP4','f14-redo','Download'):''}</div></div>
 <div class="p9-group">${planChannelBar(x)}</div>
 <label class="dx-field p9-url"><span>${t('광고를 눌렀을 때 열릴 주소','Where should people land?')}</span><div>${ico('Link',18)}<input type="url" id="dx-link" data-dx="link" value="${esc(x.link)}" maxlength="350" autocomplete="off" placeholder="https://…"></div></label>
 <small id="p9-destination">${esc(planDestination(x))}</small>
 <details class="dx-more p9-extra" ${x.memo||x.time||x.day?'open':''}><summary>${t('홍보 일정과 요청 사항','Schedule and requests')}<small>${t('선택','Optional')}</small>${ico('ChevronDown',17)}</summary>
 <div class="dx-pair">${choose('day',t('요일','Days'),dxDays())}${choose('time',t('시간대','Time'),dxTimes())}</div>
 <label class="dx-field"><span>${t('요청 사항','Notes')}</span><textarea data-dx="memo" maxlength="350" placeholder="${t('행사 기간, 가격, 피해야 할 문구 등','Dates, pricing, words to avoid')}">${esc(x.memo)}</textarea></label></details></section>`
}
