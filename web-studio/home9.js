/* Home, ad entry and cross-product navigation. No remote calls. */
const front9=(()=>{
 let kind='all',draft='', paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const finder=()=>[[t('이미지 만들기','Create an image'),'Image','v6:image'],[t('영상 만들기','Create a video'),'Film','v6:video'],[t('노드 캔버스','Node canvas'),'Workflow','nav:canvas'],[t('광고 시작하기','Start advertising'),'Megaphone','nav:promote'],[t('광고 소재 만들기','Design ads'),'Layers','nav:batch'],[t('내 광고','My ads'),'ChartLine','nav:jobs'],[t('내 보관함','My library'),'Folder','nav:library'],[t('작품 둘러보기','Explore work'),'LayoutGrid','openGallery']];
 function find(only=false){
  if(only)return shelf.open('browse');
  modal(t('검색','Search'),`<section class="h9-search"><label>${ico('Search',19)}<input autocomplete="off" type="search" maxlength="120" aria-label="${t('검색어','Search query')}" placeholder="${t('도구, 작품, 모델 검색','Tools, work and models')}"></label>
  <div class="h9-matches"></div></section>`,'h9-dialog');
  const input=$('.h9-search input'),rows=$('.h9-matches');
  const refresh=()=>{
   const q=shelf.clean(input.value.trim()),matches=v=>shelf.clean(v).includes(q);
   const tools=finder().filter(([name,,a])=>matches(name+(a==='nav:promote'?' 메타 인스타그램 페이스북 틱톡 구글 광고 견적 광고비 meta facebook instagram tiktok google ads budget quote':''))),art=creativePool().filter(x=>matches(nameOf(x)+' '+(x.e||'')+' '+(x.k||''))).slice(0,q?14:3);
   const models=models11.lookup(input.value);
   const group=(label,entries)=>entries.length?`<h3>${label}</h3>${entries.join('')}`:'';
   rows.innerHTML=group(t('도구','Tools'),tools.map(([n,i,a])=>btn('nine:go~'+a.replace(':','~'),ico(i)+'<span>'+n+'</span>'+ico('ArrowUpRight',16),'h9-result')))+group(t('작품','Work'),art.map(a=>btn('inspect:'+a.id,`${thumb(a)?'<img alt="" src="'+thumb(a)+'">':ico('Film')}<span>${esc(nameOf(a))}</span>${ico('ChevronRight',16)}`,'h9-result')))+
    group(t('모델','Models'),models.map(m=>btn('nine:pick~'+m.id,shelf.mark(m)+'<span>'+esc(m.name)+'</span><small>'+esc(m.company)+' · '+(m.kind==='image'?t('이미지','Image'):t('영상','Video'))+'</small>'+ico('ArrowUpRight',15),'h9-result')));
   if(!rows.innerHTML)rows.innerHTML='<p>'+t('일치하는 결과가 없습니다. 다른 단어를 입력해 보세요.','No matches. Try a different search.')+'</p>';rows.scrollTop=0;
  };
  input.oninput=refresh; input.onkeydown=e=>{if(!e.isComposing&&['Enter','ArrowDown'].includes(e.key)){e.preventDefault();const el=$('button',rows);if(e.key==='Enter')el?.click();else el?.focus()}};
  refresh();input.focus()
 }
 const arrow=(axis,side)=>ib('nine:'+axis+'~'+side,side==='prev'?'ChevronLeft':'ChevronRight',side==='prev'?t('이전','Previous'):t('다음','Next'),'h9-arr h9-'+side);
 const thumb=(a)=>(a.poster?.startsWith('data:image')||a.poster?.startsWith('/boto/'))?a.poster:null;
 const clip=(a)=>a.type==='video'&&thumb(a)?`<video class="fill" data-play9="${esc(a.id)}" muted loop playsinline preload="none" poster="${a.poster}"></video>`:media(a);
 function intro(){
  return cinema10.intro()+`<section class="h9-section h9-gallery"><div class="h9-line"><h2>${t('리믹스 스튜디오','Remix Studio')}</h2><div id="h9-tabs"></div>${btn('nine:all',t('전체 보기','View all')+ico('ChevronRight',16),'h9-link')}</div><div id="h9-feed"></div></section>`+cinema10.tools();
 }
 function feed(){
  const board=$('#h9-feed');if(!board)return;
  $('#h9-tabs').innerHTML=['all','image','video','saved'].map((k,i)=>btn('nine:kind~'+k,[t('전체','All'),t('이미지','Images'),t('영상','Videos'),t('저장됨','Saved')][i],'','','aria-pressed="'+(kind===k)+'"')).join('');
  const pool=['55','166','city','110','90','16','night','123','111','186','sky','27','37','31','4','demo','11'].map(get).filter(Boolean);
  const items=(kind==='saved'?bookmarks.map(get).filter(Boolean):pool.filter(a=>kind==='all'||kind===a.type)).slice(0,12);
  board.dataset.kind=kind;
  board.innerHTML=items.map(a=>`<article class="h9-work"><button data-a="inspect:${a.id}" class="art" aria-label="${esc(nameOf(a))}">${clip(a).replace('<img ','<img loading="lazy" decoding="async" ').replace('preload="metadata"','preload="none"')}${a.type==='video'?`<span class="h9-time">${ico('Play',13)} ${clock8(a.duration)}</span>`:''}</button>${ib('star:'+a.id,'Bookmark',t('저장','Save'),'bt-save')}<button data-a="reuse:${a.id}" class="h9-remix"><span>${esc(nameOf(a))}</span><em>${t('리믹스','Remix')}</em>${ico('ArrowUpRight',16)}</button></article>`).join('')||`<div class="h9-empty">${t('작품 위의 북마크를 누르면 여기에 모입니다.','Bookmark a work to find it here.')}${btn('nine:kind~all',t('작품 보기','See work'),'soft')}</div>`;
  edition.refreshStars();
 }
 function track(id){
  const reel=$('#h9-'+id); if(!reel)return;
  const prev=$('.h9-prev',reel.parentElement),next=$('.h9-next',reel.parentElement);
  const sync=()=>{prev.disabled=reel.scrollLeft<3;next.disabled=reel.scrollWidth-reel.clientWidth-reel.scrollLeft<3};
  const ob=new ResizeObserver(sync);ob.observe(reel);reel.onscroll=sync;sync();
  const before=clean;clean=()=>{ob.disconnect();before?.()}
 }
 function mount(){feed();track('reel');cinema10.mount()}


 function promo(){
  app.innerHTML=p12.landing(draft);p12.mount();
  const input=$('#a9-name');input.oninput=()=>{draft=input.value;$('#a9-note').textContent='';input.removeAttribute('aria-invalid')};input.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'){e.preventDefault();begin()}};edition.paint(app);track('ads')
 }
 function parseEntry(value){
  const error=message=>({error:message})
  const url=/^https?:|:\/\/|www\.|^[^\s]+\.[a-z]{2,}(?:[/?#]|$)/i.test(value);
  const link=/^https:\/\//i.test(value)?value:'https://'+value;
  if(url&&(!dxLink(link)||link.length>350||value.includes('://')&&!/^https:\/\//i.test(value)))return error(t('물음표나 # 뒤의 내용을 뺀 공개 HTTPS 주소를 입력해 주세요.','Use a public HTTPS link without a query or fragment.'));
  if(!url&&(value.length>65||/[@<>]/.test(value)))return error(t('상호를 65자 이내로 적어 주세요.','Use a business name up to 65 characters.'));
  return {key:url?'link':'store',value:url?link:value}
 }
 function begin(manual=false){
  const input=$('#a9-name'),value=dxClean(input.value);
  const error=s=>{input.setAttribute('aria-invalid','true');$('#a9-note').textContent=s;input.focus()};
  if(!value)return error(t('가게 이름이나 공개 링크를 입력해 주세요.','Enter a name or public URL, or choose Enter details.'));
  const parsed=parseEntry(value);
  if(parsed.error)return error(parsed.error);
  if(!manual&&p12.resumeEntry(dxState,parsed.value)){draft='';return go('admaker')}
  if(dxState&&(p12.hasDraft(dxState)||dxState.store||dxState.link||dxState.image||dxState.region||dxState.sector||dxState.goal!==-1)&&dxState[parsed.key]!==parsed.value){
   return modal(t('새 광고 계획을 시작할까요?','Start a new plan?'),`<p>${t('아직 저장하지 않은 계획이 있습니다. 새로 시작하면 작성 중인 내용이 사라집니다.','Starting over replaces unsaved changes to your current plan.')}</p><div class="a9-options">${btn('p12:resume',t('이어서 작성하기','Resume plan'))}${btn(manual?'nine:resetForm':'nine:reset',t('새로 시작하기','Start over'),'primary')}</div>`)
  }
  if(!dxState)dxState=dxNew();
  dxState[parsed.key]=parsed.value;
  draft='';if(manual)return dxOpen();p12.start(dxState);
 }
 function act9(key){
  const [cmd,id,arg]=key.split('~');
  if(cmd==='kind'){kind=id;feed();$('#h9-tabs [aria-pressed=true]')?.focus({preventScroll:true});return}
  if(cmd==='all'){if(kind==='saved'){thumbMode='saved';go('library');return}filter=kind;query='';go('explore');return}
  if(cmd==='go'){closePop();return act(id+(arg?':'+arg:''))}
  if(cmd==='models'||cmd==='find')return find(cmd==='models');
  if(cmd==='pick'){const m=catalog7.find(o=>o.id===id);if(!m)return;models11.pick(m,$('#pop.h9-dialog .h9-search input')?.value||'');return}
  if(cmd==='reel'||cmd==='ads'){
   const el=$('#h9-'+cmd);if(!el)return;const width=el.children[1].offsetLeft-el.firstElementChild.offsetLeft;
   el.scrollBy({left:(id==='prev'?-1:1)*width,behavior:paused?'instant':'smooth'});return
  }
  if(cmd==='manual'){closePop();if(p12.hasDraft(dxState))return p12.act('resume');if(dxClean(draft))return begin(true);return dxOpen()}
  if(cmd==='reset'||cmd==='resetForm'){dxState=null;closePop();return begin(cmd==='resetForm')}
  if(cmd==='salon'){if(dxState)return directAct('dx-salon');return directAct('dx-sample-again')}
  if(cmd==='begin')return begin()
 }
 document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='k'&&(e.metaKey||e.ctrlKey)&&!e.isComposing&&!pop.open&&!e.target.matches('textarea, input, [contenteditable=true]')&&route!=='canvas'){e.preventDefault();find()}});
 return {intro,mount,promo,parseEntry,act:act9,feed,star:()=>{if(kind==='saved')feed()}}
})();

/* Carry a saved plan into channel configuration without publishing or inflating spend. */
let movingPlan9=false;
async function campaignFrom9(id){
 const x=dxCache.get(id); if(!x||movingPlan9||x.status!=='received')return;
 // A saved draft or report belongs to this plan. Only an explicit copy starts a second one.
 const prior=linkedAd12(id);
 if(prior)return openAd12(prior);
 const origin=route, dialog=pop.open,old=pop.firstChild;
 const safe=()=>route===origin&&(!dialog||(pop.open&&pop.firstChild===old));
 const ch=planChannel(x),budget=Number(x.budget);
 let art='';
 movingPlan9=true;
 try{
  const film=adfilm14.get(x),source=film?.src||x.image;
  if((ch!=='google'||film)&&source&&(dxImg(source)||dxVideo(source))){
   const type=dxVideo(source)?'video':'image';
   art=personal.find(a=>a.planAsset===id&&a.type===type&&a.filmVariant===film?.variant)?.id||catalogue.find(a=>a.src===source)?.id||'';
   if(!art){
    const blob=await (await fetch(source)).blob();
    if(!safe())return;
    art=await put(blob,{name:x.store+' · '+(film?'15s · '+t('도입 ','Opening ')+film.variant:x.sector),prompt:x.reference||'',planAsset:id,sample14:x.isExample,filmVariant:film?.variant,type,duration:film?.duration||6,ratio:film||x.tall?'9:16':'4:5'});
   }
  }
  if(!safe())return;
  const platform={google:'Google',meta:'Meta',tiktok:'TikTok'}[ch];
  const goal=['leads','store','sales','leads'][x.goal]||'leads';
  const text=(film&&ch!=='google'?film.hooks[film.variant==='A'?0:1]:x.headline)?.trim()||x.sector;
  const search={};
  if(ch==='google'){
   if(cmCount('keywords',x.sector)<=cmMax('keywords'))search.keywords=x.sector;
   if(cmCount('title1',text)<=cmMax('title1'))search.title1=text;
   else if(cmCount('desc1',text)<=cmMax('desc1'))search.desc1=text;
  }
  campaign={key:uid(),briefRef:id,briefLimit:budget,briefGoal:x.goal,focusDay14:String(x.day),focusTime14:String(x.time),note14:dxTxt(x.memo||'',350),brand:x.store,market:'KR',area:x.region,unit:'KR',goal,platform,googleFormat:ch==='google'?'search':film?'youtube':'image',place:'both',search,name:dxTxt(x.store+' · '+x.sector,65),autoBrand:'',url:x.link||'',daily:budget>=7?Math.floor(budget/7):'',days:7,status:'draft',source:'none',launchAuthorized:false,versions:[{id:art,text,...stats()}]};
  step=1;ver=0;returnAd=false;go('campaign')
 }catch{toast(t('소재를 가져오지 못했습니다. 계획은 보관됩니다.','Could not load the asset. Your plan is safe.'))}finally{movingPlan9=false}
}
function briefNote9(c){
 if(!c.briefRef)return '';
 const budgetNote=c.briefLimit<7?t('7일로 설정하려면 7원 이상이 필요합니다. 기간을 줄이거나 계획을 복사해 예산을 바꾸세요.','A 7-day plan needs at least 7 KRW. Shorten the duration or copy the plan to adjust its budget.'):t('하루 예산은 원 단위로 내렸습니다.','Daily budget rounded down to whole KRW.');
 return `<div class="h9-limit">${ico('ClipboardList',19)}<div><b>${t('저장한 광고 계획','Saved ad plan')} · ${esc(c.briefRef)}</b><p>${dxGoals()[c.briefGoal]} · ${t('7일 매체비','7-day budget')} ${dxWon(c.briefLimit)}. ${budgetNote}</p></div></div>`
}

/* Advertising assistant. Local rules only. All estimates are reviewable. */
function adBoto9(){
 const editable=route==='order'&&dxStep===0&&!!dxState;
 const plan=route==='order'?(dxStep===2?dxReceipt:dxState):null;
 const local=plan?{...plan}:dxNew();
 const current=route==='campaign'?campaign:route==='ads'?activeAd():null;
 const which=current?current.platform.toLowerCase():planChannel(local);
 const channel=k=>planChannels()[k]||planChannels().meta;
 const questions=[t('어디에 광고할까요?','Which channel fits?'),t('본전을 찾으려면요?','When do I break even?'),t('무엇을 준비할까요?','What should I prepare?'),t('무엇을 기록할까요?','What should I track?')];
 modal(boto7.face(31)+t('보토 · 광고 도우미','Boto · Ad guide'),`<section class="h9-helper"><p>${t('광고 목표와 예산에 맞춰 준비할 일을 알려드려요.','Get a checklist for your goal and budget.')}</p>
 <div class="h9-questions">${questions.map((q,i)=>`<button data-ask9="${i}" aria-pressed="false">${q}</button>`).join('')}</div>
 <div id="h9-answer" aria-live="polite"></div>
 <div class="h9-compose"><textarea rows="2" aria-label="${t('광고 관련 질문','Ad question')}" placeholder="${t('예) 구글 검색 광고 준비물','Try “Google Search setup”')}"></textarea><button aria-label="${t('질문하기','Ask')}">${ico('ArrowUp',20)}</button></div>
 <small>${t('이 화면의 정보와 채널별 안내를 사용합니다.','Based on this page and saved setup guides.')}</small></section>`,'h9-dialog');
 const a=$('#h9-answer'),input=$('.h9-compose textarea'),qs=$$('.h9-questions button');
 Prompt9.controls(input,input.parentElement);
 let suggested=null;
 const show=(index,k=which)=>{
  const m=channel(k),point=t('직접 입력한 광고 계획 기준','Based on your plan'),note=plan?point:t('예시 · 7일간 매체비 12만 원과 운영비 12만 원','Example · 7 days, ₩120K spend plus ₩120K service');
  qs.forEach((b,j)=>b.setAttribute('aria-pressed',String(index===j)));
  if(index===0){
   const use=plan?planInfo({...local,channel:'auto'}):null;
   a.innerHTML=`<h3>${use?t('추천 채널','Suggested channel')+' · '+use.name:t('먼저 한 곳에서 시작하세요','Start with one channel')}</h3><p>${use?use.why:t('검색하는 손님은 Google, 매장을 보여줄 땐 Instagram과 Facebook, 세로 시연 영상이 있다면 TikTok을 검토하세요.','Consider Google for search intent, Instagram and Facebook for local discovery, or TikTok for vertical demos.')}</p>`;
  }else if(index===1){
   a.innerHTML=`<h3>${note}</h3><label>${t('한 건에 남는 금액 (원)','Margin per sale (KRW)')}<input id="h9-margin" inputmode="numeric" maxlength="9" value="${esc(local.margin||'30000')}"></label><p id="h9-math"></p>${editable?'<button id="h9-use" class="soft">'+t('이 금액을 계획에 적용','Apply margin to plan')+'</button>':''}`;
   const v=$('#h9-margin'),use=$('#h9-use'),calc=()=>{suggested=v.value;$('#h9-math').innerHTML=planBreak({...local,margin:v.value});if(use)use.disabled=!/^[1-9]\d{0,8}$/.test(v.value)||!dxMoney(local)};
   v.oninput=calc;calc();
   if(use)use.onclick=()=>{if(dxState?.id!==local.id||dxStep!==0||!/^[1-9]\d{0,8}$/.test(suggested))return;dxState.margin=suggested;closePop();orderPage();const input=$('[data-dx=margin]');if(input){const det=input.closest('details');if(det)det.open=true;input.focus()}};
  }else if(index===2||index===3){
   const gVideo=current&&k==='google'&&!cmSearch(current);
   a.innerHTML=`<h3>${gVideo?cmFormat(current):m.name}</h3><p>${index===3?m.measure:gVideo?cmCondition(current):m.setup}</p><p>${index===3?t('클릭과 결제는 따로 세고, 취소와 환불은 빼세요.','Count clicks separately from payments. Remove cancellations and refunds.'):gVideo?t('매체 설정에서 형식과 게재 위치를 확인하세요.','Check format and placements in campaign setup.'):m.process}</p>`
  }else a.innerHTML=`<p>${t('채널 선택, 손익분기점, 준비물, 측정 중에서 질문을 골라 주세요.','Choose a topic above to check the channel, margin, setup or results.')}</p>`
 };
 const send=()=>{const v=input.value.trim();if(!v)return;
  const k=/틱톡|tiktok/i.test(v)?'tiktok':/구글|google/i.test(v)?'google':/meta|instagram|facebook|메타|인스타|페이스북/i.test(v)?'meta':which;
  show(/손익|본전|마진|비용|가격|회수|break.?even|cost|margin/i.test(v)?1:/측정|성과|전환|기록|실적|track|result|measure|conversion/i.test(v)?3:/추천|어디|무슨|어떤|which|where/i.test(v)?0:/준비|등록|연동|준비물|매체|채널|구글|틱톡|메타|인스타|페이스북|google|tiktok|meta|instagram|facebook|prepare|setup/i.test(v)?2:-1,k);
 };
 qs.forEach((b,i)=>b.onclick=()=>show(i));$('.h9-compose button').onclick=send;input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.shiftKey){e.preventDefault();send()}};
 show(current?2:0)
}
