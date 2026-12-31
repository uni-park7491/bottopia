/* Cinema home. Motion uses self-contained film excerpts only. */
const cinema10=(()=>{
 let uid=0,manage=null;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let stop=readStore('motion10',null)??reduced.matches;
 function mark(type){
  const id='ten-logo-'+(++uid),lite=type==='brand';
  const shape='M12 34Q15 15 37 13L63 12Q83 11 88 31L92 55Q94 74 72 79L57 82L45 94Q39 99 36 90L34 84Q8 84 9 61Z';
  return `<svg viewBox="0 0 100 102" aria-hidden="true" class="ten-sign">
  <defs><linearGradient id="${id}" x1=".2" x2=".82" y1="0" y2=".96"><stop stop-color="#fff"/><stop offset=".22" stop-color="#efffc8"/><stop offset=".44" stop-color="#b5ea36"/><stop offset=".65" stop-color="#f8ffea"/><stop offset=".86" stop-color="#9ad12b"/><stop offset="1" stop-color="#deff8b"/></linearGradient>
  <radialGradient id="${id}b" cx=".42" cy=".38" r=".65"><stop stop-color="#101309"/><stop offset=".57" stop-color="#21281a"/><stop offset=".82" stop-color="#536e21"/><stop offset="1" stop-color="#c5fb4a"/></radialGradient></defs>
  <g transform="rotate(-9,50,50)"><path d="${shape}" fill="${lite?'#d6ff63':'url(#'+id+'b)'}" stroke="${lite?'#d6ff63':'url(#'+id+')'}" stroke-width="${lite?6:4}"/>
  <g stroke="${lite?'#111214':'white'}" stroke-width="${lite?11:8}" stroke-linecap="round" class="ten-eyes"><path d="M38 41v14M61 41v14"/></g></g></svg>`
 }
 function bulletin(){
  document.getElementById('ten-note')?.remove();
  if(route!=='home'||readStore('note10',false))return;
  bar.insertAdjacentHTML('beforebegin',`<div id="ten-note">${btn('nav:canvas',ico('Workflow',16)+'<strong>Canvas</strong><span>'+t('우클릭으로 노드를 추가하고 가로·세로로 정리하세요.','Right-click to add nodes and arrange them across or down.')+'</span><b>'+t('캔버스 열기','Open canvas')+ico('ArrowUpRight',14)+'</b>','ten-promo')}${ib('ten:dismiss','X',t('안내 닫기','Dismiss'),'ten-x')}</div>`)
 }
 const slides=()=>[
  ['city','cityStill','Bottopia Studio',t('직접 만들기','Start creating'),'v6:image',t('광고 만들기','Create an ad'),'nav:promote',t('궤도 도시','Orbital City')],
  ['teaser','teaserStill','Boto Canvas',t('캔버스 열기','Open canvas'),'nav:canvas',t('이 영상으로 시작하기','Use this video'),'useNode:night',t('밤의 수호자','Night Guardian')],
  ['demo','poster','Boto Ads',t('광고 만들기','Create an ad'),'nav:promote',t('소재 직접 만들기','Design your own'),'nav:batch',t('세럼 브랜드 필름','Serum campaign')]
 ];
 function scene(n){
  const [src,poster,name,cta,act,link,to,film]=slides()[n];
  const subtitle=[t('이미지와 영상, 원하는 장면부터 만들어 보세요.','Start with an image, a video or an idea.'),t('참조 사진과 장면 설명을 연결해 여러 버전을 비교하세요.','Connect references and prompts to compare takes.'),t('사진 한 장으로 광고 시안과 15초 영상을 만드세요.','Turn one photo into ad concepts and a 15-second film.')][n];
  return `<video poster="${raw[poster]}" data-film="${src}" muted playsinline loop preload="none" aria-hidden="true"></video>
  <div class="ten-scrim"></div><div class="ten-copy"><h1><span>${name}</span></h1><p>${subtitle}</p><div class="launch14">${btn(act,cta+ico('ArrowUpRight',17),'ten-white')}${btn(to,link,'ten-alt')}</div></div>
  ${btn('ten:film-'+(n===1?'night':src),ico('CirclePlay',16)+esc(film),'ten-credit')}
  <div class="ten-playback">
   ${slides().map((s,i)=>btn('ten:slide-'+i,'<span></span>','ten-dot','','aria-label="'+s[2]+'" aria-pressed="'+(n===i)+'"')).join('')}
   ${ib('ten:motion',stop?'Play':'Pause',stop?t('배경 영상 재생','Play motion'):t('배경 영상 일시 정지','Pause motion'),'ten-pause')}</div>`
 }
 function intro(){
  const list=[
   ['27','reuse:27',t('달빛 정원 · 이미지 리믹스','Moon Garden. Image remix'),t('이미지와 프롬프트를 가져와 새 장면을 만드세요','Start with an image and its prompt')],
   ['walk','nav:promote',t('Boto Ads · 우리 가게의 첫 광고','Boto Ads. Your first campaign'),t('사진으로 광고 시안 3종과 15초 영상 만들기','Turn one photo into three concepts and a 15s ad')],
   ['teaserStill','reuse:night',t('밤의 수호자 · 시네마틱 영상','Night Guardian. Create a cinematic clip'),t('장면의 길이와 카메라 움직임을 직접 설정하세요','Set the duration and camera movement'),'teaser'],
   ['166','nav:canvas',t('Boto Canvas · 장면을 이어서 한 편으로','Boto Canvas. Connect the scenes'),t('이미지와 영상 노드를 연결하고 보토와 편집하세요','Connect image and video nodes with Boto')],
   ['poster','nav:batch',t('사진 한 장으로 만드는 광고 6종','Six ads from one photo'),t('피드부터 스토리까지, 매체에 맞춰 한 번에','Adapt your creative for feeds and stories'),'demo'],
   ['55','v6:animate',t('인물 사진에 움직임 더하기','Portraits in motion'),t('가지고 있는 사진을 불러와 영상으로 편집하세요','Add motion to a photo from your library')]
  ];
  return `<section class="ten-hero" data-feature="0" aria-label="${t('추천 스튜디오','Featured studios')}">${scene(0)}</section>
   <section class="h9-stage" aria-label="${t('작품으로 시작하기','Start with a scene')}">
    <div class="h9-track" id="h9-reel">${list.map(([id,act,title,desc,video])=>`<button data-a="${act}" class="ten-choice tc-${id}"><span class="ten-shot">${video?`<video poster="${raw[id]}" data-film="${video}" muted playsinline loop preload="none"></video>`:`<img src="${raw[id]}" alt="" decoding="async">`}<span class="ten-enter">${ico('ArrowUpRight',17)}</span></span><strong>${title}</strong><small>${desc}</small></button>`).join('')}</div>
    ${ib('nine:reel~prev','ChevronLeft',t('이전 추천','Previous feature'),'h9-arr h9-prev')+ib('nine:reel~next','ChevronRight',t('다음 추천','Next feature'),'h9-arr h9-next')}
   </section>
   <section class="ten-belt"><button class="ten-friend" data-a="sv:face" aria-label="${t('보토 모양 선택','Change Boto’s shape')}">${boto7.face(56)}</button><div><h2>${t('보토와 함께 만들기','Create with Boto')}</h2><p>${t('“카메라가 천천히 멀어지는 세로 영상으로 바꿔 줘.”','“Make this a vertical shot with a slow camera pullback.”')}</p></div><div class="ten-strips" aria-hidden="true">${[111,90,166].map(id=>`<img loading="lazy" alt="" src="${raw[id]}">`).join('')}</div>${btn('boto:toggle',t('보토 열기','Open Boto')+ico('ArrowUpRight',16),'ten-blue')}</section>`
 }
 function tools(){
  return `<section class="h9-section ten-models"><div class="h9-line"><h2>${t('새로 추가된 모델','New in Studio')}</h2>${btn('nine:models',t('전체 모델','All models')+ico('ChevronRight',16),'h9-link')}</div>
   <div class="h9-models">${['nano-banana-3','seedance-2.6','magi-2.5','happywan-prime','kling-4.5-preview'].map(k=>catalog7.find(m=>m.id===k)).filter(Boolean).map(m=>btn('nine:pick~'+m.id,shelf.mark(m)+'<span><b>'+esc(m.name)+'</b><small>'+esc(m.company)+' · '+(m.kind==='image'?t('이미지','Image'):t('영상','Video'))+'</small></span>'+ico('ArrowUpRight',16),'h9-model')).join('')}</div></section>`
 }
 function mount(){
  const old=clean,screen=$('.ten-hero'),playing=new Set(),amend=()=>{
   for(const v of $$('video[data-film]')){
    if(stop||document.hidden||pop.open||!playing.has(v)){v.pause();continue}
    if(!v.hasAttribute('src'))v.src=raw[v.dataset.film];
    v.muted=true;v.play().catch(()=>{})
   }
  };
  const io=new IntersectionObserver(entries=>{for(const e of entries)e.intersectionRatio>=.28?playing.add(e.target):playing.delete(e.target);amend()},{threshold:[0,.28]});
  const view=()=>$$('video[data-film]').forEach(v=>io.observe(v));
  const watch=new MutationObserver(amend);
  watch.observe(pop,{attributes:true,attributeFilter:['open']});view();
  document.addEventListener('visibilitychange',amend);
  const reducedChanged=()=>{if(reduced.matches&&!stop)action('motion')};
  reduced.addEventListener('change',reducedChanged);
  const swipe=e=>{if(e.pointerType==='touch')screen.startPos=[e.clientX,e.clientY]};
  const drop=e=>{if(!screen.startPos)return;const [x,y]=screen.startPos;screen.startPos=null;if(Math.abs(e.clientY-y)<48&&Math.abs(e.clientX-x)>55)action('slide-'+((+screen.dataset.feature+(e.clientX<x?1:2))%3))};
  screen.onpointerdown=swipe;screen.onpointerup=drop;
  manage=n=>{
   if(n==null){amend();return}
   const prev=$('video',screen);io.unobserve(prev);playing.delete(prev);prev.pause();
   screen.innerHTML=scene(n);screen.dataset.feature=n;
   if(document.activeElement===document.body&&screen.matches(':hover')===false) $('.ten-dot[aria-pressed=true]',screen)?.focus({preventScroll:true});
   view()
  };
  clean=()=>{io.disconnect();watch.disconnect();playing.clear();manage=null;document.removeEventListener('visibilitychange',amend);reduced.removeEventListener('change',reducedChanged);$$('video[data-film]').forEach(v=>v.pause());old?.()}
 }
 function action(k){
  if(k==='workspace')return profileMenu.toggle();
  if(k==='back')return profileMenu.list();
  if(k==='local'||k==='saved'){thumbMode=k==='local'?'all':'saved';go('library')}
  else if(k==='motion'){
   stop=!stop;storeIt('motion10',stop);const b=$('.ten-pause');
   b.innerHTML=ico(stop?'Play':'Pause',17);b.title=b.ariaLabel=stop?t('배경 영상 재생','Play motion'):t('배경 영상 일시 정지','Pause motion');manage?.()
  }else if(k==='dismiss'){storeIt('note10',true);bulletin();$('.bt-mark')?.focus({preventScroll:true})}
  else if(k==='updates'){front9.act('models');$('.h9-tags [data-ninefilter=fresh]')?.click()}
  else if(k.startsWith('slide-'))manage?.(Number(k.split('-')[1]));
  else if(k.startsWith('film-'))inspect(get(k.slice(5)))
 }
 return {intro,mark,action,mount,tools,bulletin}
})();
