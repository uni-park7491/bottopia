/* Customer navigation and editorial home. All actions are local. */
function topbar(){edition.bar()}
function landing(){edition.home()}
const edition=(()=>{
 let activeFilter='all',search='',dense=false,category=null,hovered=false;
 const brand=()=>`<button data-a="nav:local" class="bt-mark" aria-label="Bottopia Studio · ${t('홈','Home')}">
 ${cinema10.mark('brand')}<strong>Bottopia</strong></button>`;
 function menus(){return {
  image:[[t('이미지 만들기','Create image'),'Image','v6:image'],[t('이미지 둘러보기','Explore images'),'Images','v6:images']],
  video:[[t('영상 만들기','Create video'),'Film','v6:video'],[t('사진을 영상으로','Animate a photo'),'ImagePlus','v6:animate'],[t('영상 둘러보기','Explore videos'),'CirclePlay','v6:videos']],
  ads:[[t('광고 시안 만들기','Create an ad'),'Send','nav:promote'],[t('광고 이미지 6종','Six ad images'),'Layers','nav:batch'],[t('업종별 광고 예시','Ads by industry'),'LayoutGrid','v6:jump'],[t('성과 예시','Sample results'),'ChartLine','dx-report'],[t('캠페인 관리','Campaign manager'),'Megaphone','nav:ads'],[t('광고 스튜디오','Ad Studio'),'ChartNoAxesCombined','member:ads']],
  canvas:[[t('노드 캔버스','Node canvas'),'Workflow','nav:canvas'],[t('회원 창작 도구','Member tools'),'Layers','member:tools'],[t('이미지·영상 생성','Generate media'),'Image','member:canvas'],[t('시나리오 · 샷리스트','Story & shots'),'FileText','member:scenes'],[t('음성 합성 · TTS','Speech · TTS'),'AudioLines','member:audio']]
 }}
 let heldKey=null;
 bar.addEventListener('pointerdown',e=>{heldKey=e.target.closest('.bt-navitem')?.dataset.key||null},true);
 document.addEventListener('pointermove',e=>{
   if(heldKey&&e.target.closest('.bt-navitem')?.dataset.key!==heldKey)heldKey=null
 },true);
 function barUI(){
  watchCovers?.disconnect();document.documentElement.lang=lang;category=null;cinema10.bulletin();
  const section=({studio:work.mode,batch:'ads',admaker:'ads',promote:'ads',campaign:'ads',order:'ads',jobs:'ads'})[route]||route;
  const links=[['local',t('매장','Local')],['home',t('창작실','Studio')],['image',t('이미지','Image')],['video',t('영상','Video')],['canvas',t('캔버스','Canvas')],['ads',t('광고','Ads')],['explore',t('둘러보기','Explore')]];
  const title=links.find(([key])=>key===section)?.[1]||t('보관함','Library');
  document.title=route==='home'?'Bottopia Studio':title+' · Bottopia Studio';
  const m=menus();
  const main=links.map(([id,name])=>`<div class="bt-navitem" data-key="${id}">${btn(m[id]?m[id][0][2]:'nav:'+id,name,'bt-navlink','',id===section?'aria-current="page"':'')}${m[id]?ib('v6:menu-'+id,'ChevronDown',name+t(' 메뉴',' menu'),'ten-dropdown','aria-expanded="false" aria-controls="bt-'+id+'"')+`<div class="bt-dropdown" id="bt-${id}" hidden>${id==='canvas'?'':samples11(id)}${m[id].map(([text,icon,action],i)=>btn(action,ico(icon,18)+'<span>'+text+'</span>'+(id==='ads'&&i===4?`<small>${t('모의','Demo')}</small>`:''),'bt-option')).join('')}${id==='canvas'?'':shortcut11(id)}</div>`:''}</div>`).join('');
  bar.innerHTML=`<div class="bt-bar">${brand()}
  <div role="navigation" aria-label="${t('주요 메뉴','Main menu')}" class="bt-nav">${main}<div class="bt-navitem h9-wide">${btn('nine:models',t('모델','Models'),'bt-navlink')}</div>
  ${btn('ten:updates',t('새 소식','Updates')+'<i></i>','ten-news')}</div><div class="bt-end">
  ${ib("nine:find","Search",t("도구, 작품, 모델 검색","Search tools, work and models"),"h9-find")}
  ${btn('lang',ico('Globe',16)+'<span>'+lang.toUpperCase()+'</span>','bt-lang','','aria-label="한국어 / English"')}
  ${btn('nav:jobs',ico('ChartNoAxesCombined',16)+'<span>'+t('내 광고','My ads')+'</span>','bt-jobs','','aria-label="'+t('내 광고','My ads')+'" '+(route==='jobs'?'aria-current="page"':''))}
  ${btn(route==='local'?'local:bot':['home','studio','canvas','explore','library'].includes(route)?'boto:toggle':'guide9',boto7.face(30)+'<span>'+t('보토','Boto')+'</span>','v6-bot','','aria-label="'+t('보토','Boto')+'" title="'+t('보토 열기','Open Boto')+'" aria-expanded="false"')}
  ${ib('nav:library','Folder',t('보관함','Library'),'bt-lib',route==='library'?'aria-current="page"':'')}
  ${profileMenu.header()}
  </div></div>`;
  for(const cell of $$('.bt-navitem[data-key]',bar)){
   const key=cell.dataset.key;
   if(!m[key])continue;
   cell.onpointerenter=e=>{if(e.pointerType==='mouse'&&!profileMenu.open()&&category!==key&&heldKey!==key)menu(key,false,true)};
   cell.onpointerleave=e=>{if(e.pointerType==='mouse'&&category===key&&(!cell.contains(document.activeElement)||!document.activeElement.matches(':focus-visible')))hideMenu()};
  }
 }
  function hideMenu(focus=false){
  if(!category)return;const trigger=$('.ten-dropdown[aria-expanded="true"]',bar);
  if(trigger){trigger.setAttribute('aria-expanded','false');trigger.nextElementSibling.hidden=true;if(focus)trigger.focus()}
  category=null
 }
 function menu(id,last=false,hover=false){
  if(category===id&&hovered&&!hover){hovered=false;if(document.activeElement.matches(':focus-visible'))$$('.bt-option',$('#bt-'+id,bar)).at(last?-1:0)?.focus();return}
  const same=category===id;hideMenu();if(same)return;hovered=hover;
  const panel=$('#bt-'+id,bar);if(!panel)return;category=id;panel.hidden=false;panel.previousElementSibling.setAttribute('aria-expanded','true');
  panel.style.setProperty('--nudge','0px');const box=panel.getBoundingClientRect();
  panel.style.setProperty('--nudge',Math.min(Math.max(12-box.left,0),document.documentElement.clientWidth-12-box.right)+'px');
  if(!hover&&document.activeElement.matches(':focus-visible'))$$('button',panel).at(last?-1:0).focus()
 }
 document.addEventListener('click',e=>{if(!e.target.closest('.ten-dropdown[aria-controls]'))hideMenu()},true);
 document.addEventListener('focusin',e=>{if(category&&e.target.closest('.bt-navitem')?.dataset.key!==category)hideMenu()});
 bar.addEventListener('keydown',e=>{
  if(e.key==='Escape')return hideMenu(true);
  if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)&&e.target.matches('.bt-navlink')){
   e.preventDefault();let items=$$('.bt-navlink',bar).filter(x=>x.getClientRects().length),i=items.indexOf(e.target);
   hideMenu();items[e.key==='Home'?0:e.key==='End'?items.length-1:(i+items.length+(e.key==='ArrowRight'?1:-1))%items.length].focus();return
  }
  if(!['ArrowDown','ArrowUp'].includes(e.key))return;
  const trigger=e.target.closest('.bt-navitem');if(!trigger?.querySelector('.bt-dropdown'))return;
  e.preventDefault();const down=e.key==='ArrowDown';
  if(!category)menu(trigger.dataset.key,!down);
  else {const items=$$('.bt-option',trigger).filter(x=>x.getClientRects().length),pos=items.indexOf(e.target);
   const next=pos<0?(down?0:items.length-1):(pos+(down?1:items.length-1))%items.length;
   items[next]?.focus()}
 });
 window.addEventListener('resize',()=>hideMenu());
 const themes=()=>[['all',t('전체','All')],['food',t('카페·음식','Food & drink')],['beauty',t('뷰티','Beauty')],['life',t('라이프스타일','Lifestyle')],['class',t('클래스','Classes')]];
 const edits=[
  [6,'class','Pace Club'],
  [1,'beauty','Maison Avril'],
  [5,'food','Levain'],
  [2,'beauty','Boto Skin'],
  [0,'life','Walk Club'],
  [8,'life','Fleur'],
  [4,'food','Mellow'],
  [3,'life','Sol.'],
  [7,'food','Pasta Bar']
 ];
 function poster(n){
  const [,,sector,,,tag]=dxAds()[n];
  return `<div class="bt-cover"><canvas role="img" data-cover="${n}" width="640" height="800" aria-label="${sector} · ${tag}"></canvas></div>`
 }
 let watchCovers=null;
 function paint(root){
  const paintOne=async c=>{if(!c.isConnected)return;const n=Number(c.dataset.cover);
   const done=await btMeeting.cover(n,c).catch(()=>false);
   if(!done&&c.isConnected){let im=new Image();im.alt=dxAds()[n][2];im.src=raw[n===0?'walk':n===2?'serum':dxAds()[n][1]];c.replaceWith(im)}
  };
  const cards=$$('canvas[data-cover]',root);
  if(root===pop||!window.IntersectionObserver)return cards.forEach(paintOne);
  watchCovers?.disconnect();
  watchCovers=new IntersectionObserver((entries,io)=>{for(const entry of entries)if(entry.isIntersecting){io.unobserve(entry.target);paintOne(entry.target)}},{rootMargin:'320px 260px'});
  cards.forEach(c=>watchCovers.observe(c))
 }
 function refreshStars(){
  $$('.bt-save').forEach(el=>{const on=bookmarks.includes(el.dataset.a.split(':')[1]);el.setAttribute('aria-pressed',String(on));el.title=el.ariaLabel=on?t('저장 취소','Unsave'):t('원본 북마크','Bookmark source')})
 }
 function rail(){
  $('#bt-tabs').innerHTML=themes().map(([id,text])=>btn('v6:filter-'+id,text,'bt-tab','','aria-pressed="'+(activeFilter===id)+'"')).join('');
  const items=edits.filter(([n,group,name])=>(activeFilter==='all'||group===activeFilter)&&[name,...dxAds()[n].slice(2)].join(' ').toLowerCase().includes(search.toLowerCase().trim()));
  const board=$('#bt-shops');board.classList.toggle('compact',dense);
  board.innerHTML=items.map(([n,group,name])=>{
   const [skin,ref,sector,,,tag]=dxAds()[n],id=n===0?'walk':n===2?'serum':ref;
   return `<article class="bt-example"><button class="bt-demo" data-a="v6:example-${n}" aria-label="${sector} · ${tag}"><div class="bt-sub"><div><b>${sector}</b><span>${tag}</span></div>${ico('ArrowUpRight',19)}</div>${poster(n)}</button>${ib('star:'+id,'Bookmark',t('저장','Save'),'bt-save')}</article>`
  }).join('')+(activeFilter==='all'&&!search?`<button class="bt-endcard" data-a="nav:promote">${ico('Plus',28)}<strong>${t('다른 업종이신가요?','Have a different business?')}</strong><span>${t('광고 시작하기','Plan an ad')} ${ico('ArrowUpRight',16)}</span></button>`:'');
  if(!items.length)board.innerHTML=`<div class="bt-nothing">${t('일치하는 예시가 없습니다.','No matching examples.')}${btn('v6:reset',t('전체 보기','Show all'),'soft')}</div>`;
  refreshStars();paint(board)
 }
 function showExample(n){
  const [,ref,sector,note,goal,tag]=dxAds()[n],id=n===0?'walk':n===2?'serum':ref;
  modal(sector+' · '+tag,`<div class="bt-view"><div class="bt-vposter">${poster(n)}</div><section>
   <span>${t('목표','Goal')} · ${dxGoals()[goal]}</span><h2>${tag}</h2><p>${note}</p>
   ${route==='promote'?btn('p12:example~'+n,t('이 스타일로 시안 3개 보기','Try three variations')+ico('ArrowRight',17),'primary'):''}
   ${btn('v6:sample-'+n,t('직접 만들기','Make it yourself')+ico('ArrowUpRight',18),route==='promote'?'soft':'primary')}
   ${btn('dx-like:'+n,t('이 예시로 광고 시작','Plan a similar ad')+ico('ArrowUpRight',18),'soft')}
   ${btn('reuse:'+id,t('원본 사진으로 편집','Edit original photo'),'outline','SlidersHorizontal')}
   <small>${t('직접 편집하거나 이 예시의 사진과 목표로 광고 계획을 세워 보세요.','Edit the copy and photo yourself, or send this example and its goal to the request form.')}</small>
  </section></div>`,'wide bt-detail');paint(pop)
 }
 function info(){
  modal(t('Meta 7일 운영 예시','7 days on Meta'),`<div class="ft-quote">${[
  [t('제작·운영비','Creative & management'),t('120,000원','120,000 KRW'),t('시안 3종을 피드와 스토리 크기로 총 6장 제작합니다. 한 매체에서 7일간 광고를 운영한 후 성과를 정리합니다.','Get three creative concepts in two sizes, a seven-day campaign on one channel and a results summary.')],
  [t('매체비 한도','Media budget'),t('120,000원','120,000 KRW'),t('광고가 노출되는 매체에 쓰는 예산입니다. 광고 계획에서 예산을 바꿀 수 있습니다.','This budget pays for ad placement. Edit this budget in your ad plan.')],
  [t('총 예상 비용','Estimate'),t('240,000원','240,000 KRW'),t('운영을 의뢰하는 경우의 예시입니다. 직접 운영 시 대행료는 없으며 소재 제작비는 별도입니다.','Managed service example. Self-managed ads exclude creative costs and incur no management fee.')]
  ].map(([title,price,desc])=>`<section><h3>${title} <b>${price}</b></h3><p>${desc}</p></section>`).join('')}
  ${btn(route==='promote'?'nine:manual':'dx-start',t('내 예산으로 견적 보기','Adjust my budget')+ico('ArrowRight',18),'primary')}</div>`,'ft-modal')
 }
 function home(){
  app.innerHTML=`<div class="bt-front">
  ${front9.intro()}
  <section id="bt-browse"><div class="bt-browsebar"><h2>${t('업종별 광고 예시','Ads by industry')}</h2><div id="bt-tabs" role="group" aria-label="${t('업종 선택','Filter by industry')}"></div>
   <div class="bt-viewtools">${ib('v6:search','Search',t('예시 검색','Search samples'),'','aria-controls="bt-search" aria-expanded="'+!!search+'"')}${ib('v6:dense','LayoutGrid',t('작게 보기','Compact grid'),'','aria-pressed="'+dense+'"')}</div></div>
   <div id="bt-search" ${search?'':'hidden'}>${ico('Search',18)}<input type="search" value="${esc(search)}" placeholder="${t('업종이나 상품을 검색하세요','Search for a business or product')}" aria-label="${t('예시 검색','Search examples')}">${ib('v6:reset','X',t('닫기','Close'),'')}</div><div id="bt-shops"></div>
  </section>
  <section class="ft-more"><div><h2>${t('사진 한 장으로 광고 여섯 장','Six ads from one photo')}</h2><p>${t('사진과 로고를 넣으면 시안 3종을 피드와 스토리 크기로 저장할 수 있습니다.','Add your photo and logo, then export three designs for feeds and stories.')}</p></div>
  <div>${btn('nav:batch',t('광고 이미지 6종','Six ad images'),'soft','Layers')}${btn('nav:promote',t('광고 시작하기','Plan an ad'),'primary','ArrowUpRight')}</div></section>
  <footer>${brand()}${btn('nav:jobs',t('내 광고','My ads'),'')}${btn('nav:library',t('보관함','Library'),'')}${btn('about',t('이용 안내','Studio guide'),'')}</footer></div>`;
  front9.mount();rail();
  $('#bt-search input').oninput=e=>{search=e.target.value;rail()};
 }

 function action(key){
  const [op,v]=key.split('-');if(op==='menu')return menu(v);
  hideMenu();
  if(op==='quote')return info();
  if(op==='filter'){activeFilter=v;rail();$('#bt-tabs [aria-pressed="true"]').focus({preventScroll:true})}
  if(op==='example')showExample(+v);
  if(op==='sample'){if(btMeeting.applySample(+v))go('batch')}
  if(op==='allwork'){filter=cfKind;query='';go('explore');return}
  if(op==='jump'){go('promote');$('#p12-strip').scrollIntoView({block:'center'});return}

  if(['image','video','animate'].includes(op)){
   const mode=op==='image'?'image':'video';
   returnAd=false;setStudioMode(mode);
   go('studio');if(op==='animate')choose('selectRef')
  }
  if(['images','videos'].includes(op)){filter=op.slice(0,-1);query='';go('explore');$('.explore').scrollIntoView({block:'start'})}
  if(op==='search'||op==='reset'){
   const x=$('#bt-search'),b=$('[data-a="v6:search"]');x.hidden=op==='reset'||!x.hidden;
   b.setAttribute('aria-expanded',String(!x.hidden));
   if(!x.hidden)$('input',x).focus();
   else {if(op==='reset')activeFilter='all';search='';$('input',x).value='';rail();b.focus()}
  }
  if(op==='dense'){dense=!dense;$('#bt-shops').classList.toggle('compact',dense);$('[data-a="v6:dense"]').setAttribute('aria-pressed',String(dense))}
 }
 return {bar:barUI,home,action,refreshStars,paint,poster}
})();
