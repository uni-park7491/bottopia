
'use strict';
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
const bar=$('#bar'),app=$('#app'),pop=$('#pop'),file=$('#file');
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const ico=(n,z=18)=>`<svg width="${z}" height="${z}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${icons[n]||''}</svg>`;
const readStore=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('bot8.'+key))??fallback}catch{return fallback}};
const storeIt=(key,value)=>{try{localStorage.setItem('bot8.'+key,JSON.stringify(value));return true}catch{return false}};
const t=(ko,en)=>lang==='ko'?ko:en;
let lang=['ko','en'].includes(new URLSearchParams(location.search).get('lang'))?new URLSearchParams(location.search).get('lang'):readStore('lang','ko'), route='local',clean=null,hero=0,filter='all',query='',toastTimer,thumbMode='all',bookmarks=readStore('stars',[]),personal=[],db=null,abort=null;
const models=Object.fromEntries(['image','video'].map(k=>[k,catalog7.filter(x=>x.kind===k).map(x=>x.name)]));
const ratios=['16:9','9:16','1:1','4:5','4:3','3:4','21:9'];
const newWork=()=>({mode:'image',id:'',prompt:'',duration:5,ratio:'16:9',model:models.image[0],camera:'push',look:'original',zoom:1,focusX:50,focusY:50,title:'',brand:'',style:'clean'});
let work={...newWork(),mode:'video',model:models.video[0],duration:8},campaign=null,returnAd=false;
const catalogue=[
['city','궤도 도시','Orbital City','금빛 아침 햇살이 돔과 고가 도로 위로 번지는 미래 도시. 카메라가 빌딩 사이로 부드럽게 하강한다.','At sunrise, the camera descends between the domes of a retrofuturist city and tracks along the skyway.','16:9','video','cityStill'],
['walk','겨울 산책복','Winter walk','주황색 배경에 선글라스를 쓴 강아지의 화보.','A dog in sunglasses on an orange background.','4:5','ad'],
['cafe','오후 커피','Mellow Coffee','햇빛 아래 잔에 우유를 붓는 손과 차가운 라테를 가까이 담습니다.','A sunlit close-up of milk pouring into an iced latte.','4:5','ad'],
['run','모닝 러닝 클럽','Morning run club','아침 햇살 아래 함께 달리는 러너들의 발걸음을 옆에서 따라갑니다.','Follow the runners’ strides in low morning light.','4:5','ad'],
['pasta','오늘의 파스타','Pasta for lunch','흰 셔츠와 붉은 파스타를 수직으로 내려다본 테이블 사진.','An overhead shot of a plate of red pasta against white linen.','4:5','ad'],
['flowers','계절의 꽃','Seasonal blooms','분홍 꽃다발에 햇빛과 잎의 그림자가 어른거립니다.','Soft shadows play across pink flowers and leaves.','4:5','ad'],
['bread','버터 크루아상','Butter croissant','테이블 위 크루아상의 바삭한 결을 따라 카메라가 움직입니다.','Track along the flaky crust of a croissant on a wooden table.','4:5','ad'],
['55','여름의 초상','Summer portrait','해바라기밭에서 바람에 흔들리는 머리카락, 따뜻한 햇살과 얕은 심도','Sunlit portrait among sunflowers, a light breeze and shallow depth of field','9:16'],
['186','태양을 향한 질주','Chasing daylight','붉은 스포츠카와 말이 석양 아래 나란히 달리는 로우앵글 추적 숏','A red sports car races a horse at sunset, low tracking shot','9:16','ad'],
['night','밤의 수호자','Night guardian','달빛 아래 푸른 불꽃이 너울거리는 산길. 카메라가 수호자를 천천히 따라간다.','A slow tracking shot of the guardian on a mountain path lit by blue flames.','16:9','video',310],
['119','윈터 클럽','Winter club','오렌지색 스튜디오 배경, 겨울 모자를 쓴 리트리버를 정면에서 촬영한 화보','Front-facing studio portrait of a retriever wearing a winter hat on burnt orange','9:16','ad'],
['111','비 오는 서울','Seoul after rain','빗물이 고인 서울의 골목, 흔들리는 푸른 네온 반사와 실루엣','Blue neon reflections in a rain-soaked alley in Seoul, a figure in silhouette','9:16'],
['sky','구름 위의 성','Above the clouds','구름 위 수정 궁전으로 진입하는 장대한 와이드 숏, 금빛 갑옷과 아침 햇살','A sweeping approach to a crystal palace above the clouds, morning light on golden armor','16:9','video',320],
['110','골든 아워','Golden hour','석양을 등진 남성의 자연스러운 표정, 필름 그레인과 렌즈 플레어','Candid backlit portrait at sunset with film grain and lens flare','9:16'],
['166','눈 속의 백호','Snow tiger','푸른 설산에 선 백호의 털과 흩날리는 눈을 섬세하게 포착한다.','A white tiger on a snowy peak, fine fur detail and drifting snow.','9:16'],
['demo','세럼 브랜드 필름','Serum campaign','올리브색 유리병의 금속 마개를 따라 빛이 움직이는 세럼 광고','A serum spot with a moving highlight on the chrome cap and olive glass','9:16','ad','poster'],
['123','화원','In bloom','흰 드레스를 입은 인물 주위로 꽃과 빛이 어우러지는 뷰티 화보','Beauty editorial with a white dress, wildflowers and soft backlighting','9:16','ad'],
['16','다시 만나는 날','Coming home','해질녘 현관에서 흰 강아지를 만나는 애니메이션의 한 장면','An animated reunion with a white dog at the front door in evening light','16:9'],
['11','미래 도시','Future city','미래 도시의 도로를 따라 떠오르는 드론 숏, 아침 햇살','A rising drone shot above a futuristic highway at sunrise','16:9'],
['27','달빛 정원','Moon garden','정원의 인물에게 천천히 다가간다. 붉은 사과 너머로 커다란 달이 떠오른다.','Slow push toward a figure in a garden. A huge moon rises beyond a red apple.','16:9'],
['serum','제품 스틸','Product still','은은한 녹색 배경에 올리브색 세럼 병을 올린 미니멀한 제품 사진','Minimal olive glass serum bottle on a pale green field','1:1','ad'],
['90','푸른 조각','Blue sculpture','얼음처럼 투명한 조각상을 옆에서 비추는 차가운 빛','A cold sidelight traces an ice sculpture','9:16'],
['31','하늘길','Sky road','구름 위를 달리는 황금 마차를 멀리서 담은 판타지 풍경','A distant golden carriage crossing a road of clouds','16:9'],
['4','해 질 무렵','Dusk','놀이공원을 배경으로 인물을 따라가는 푸른 저녁의 시네마틱 숏','A blue-hour tracking shot beside a fairground','16:9'],
['37','작은 휴식','Little break','헤드폰을 쓴 작은 동물 캐릭터를 부드러운 조명 아래 촬영한 스튜디오 컷','A tiny animal character in headphones under soft studio light','1:1','ad']
].map(([id,k,e,p,q,ratio,kind,poster])=>({id,k,e,p,q,ratio,kind,src:raw[id],poster:raw[poster||id],type:poster?'video':'image',duration:id==='demo'?6:id==='city'?10:9}));
const pool=()=>[...personal,...catalogue], get=id=>pool().find(a=>a.id===id);
const nameOf=a=>a.name||t(a.k,a.e),promptOf=a=>a.prompt??t(a.p,a.q);
const tags={cafe:/커피|카페|라테|라떼|coffee|latte/i,run:/러닝|runner|running/i,pasta:/파스타|pasta/i,flowers:/꽃다발|florist/i,bread:/빵집|크루아상|croissant/i,serum:/화장품|뷰티|제품|세럼|skincare|serum|product|bottle/i,186:/자동차|차량|스포츠카|질주|car\b|horse|racing/i,119:/강아지|겨울 모자|개와|리트리버|dog|retriever/i,111:/서울|neon|rain|골목|네온|seoul/i,night:/밤의|요괴|괴물|수호자|guardian|monster/i,166:/호랑이|백호|tiger|snow/i,11:/미래|future|도시|city|drone/i,sky:/궁전|구름|왕국|palace|cloud/i,55:/플라워|해바라기|꽃밭|여름|sunflower|summer/i,110:/남자|남성|man\b|golden hour/i,90:/얼음|ice |sculpture|조각/i};
function source(){
 let key=Object.keys(tags).find(k=>tags[k].test(work.prompt));return get(work.id)||get(key||(route==='studio'?(work.mode==='video'?'night':'166'):'27'))
}
function toast(s){
 const x=$('#toast');x.textContent=s;x.classList.add('show');
 // A modal sits above regular fixed elements, including the global status.
 const head=pop.open&&$('.mhead',pop);
 if(head){
   let hint=$('.dialog-status',head);
   if(!hint){hint=document.createElement('span');hint.className='dialog-status';hint.setAttribute('role','status');head.append(hint)}
   hint.textContent=s;
 }
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>{x.classList.remove('show');$('.dialog-status',pop)?.remove()},3700)
}
const btn=(act,txt,cl='soft',sym='',attr='')=>`<button type="button" class="${cl}" data-a="${act}" ${attr}>${sym?ico(sym):''}${txt}</button>`;
const ib=(act,sym,label,cl='icon',attr='')=>btn(act,ico(sym,19),cl,'',`aria-label="${esc(label)}" title="${esc(label)}" ${attr}`);
const opts=(list,val)=>list.map(it=>{let [v,l]=Array.isArray(it)?it:[it,it];return `<option value="${esc(v)}" ${v===val?'selected':''}>${esc(l)}</option>`}).join('');
const clock8=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
const media=(a,cl='fill',play=false)=>a.type==='video'?`<video class="${cl}" src="${a.src}" ${(a.poster?.startsWith('data:image')||a.poster?.startsWith('/boto/'))?`poster="${a.poster}"`:''} muted playsinline loop ${play&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'autoplay':'preload="metadata"'}></video>`:`<img class="${cl}" alt="" draggable="false" src="${a.src}">`;
function modal(title,body,cl=''){
 pop.className=cl;pop.setAttribute("aria-labelledby","bt-dialog-title");pop.innerHTML=`<div class="mhead"><h2 id="bt-dialog-title">${title}</h2>${ib('close','X',t('닫기','Close'))}</div><div class="mbody">${body}</div>`;
 if(!pop.open)pop.showModal();pop.scrollTop=0
}
function closePop(){pop.close();pop.innerHTML=''}
function draw(reset=false){
 $('#toast').classList.remove('show');
 if(clean){clean();clean=null}
 closePop();topbar();document.body.dataset.page=route;
 if(route==='local')local15.view();else if(route==='home')landing();else if(route==='promote')front9.promo();else if(route==='admaker')p12.studio();else if(route==='batch')batchPage();else if(route==='jobs')jobsPage();else if(route==='order')orderPage();else if(route==='explore')explore();
 else if(route==='studio')studio();
 else if(route==='canvas')canvasPage();
 else if(route==='library')library();
 else if(route==='ads')ads();
 else if(route==='campaign')campaignPage();
 if(['local','home'].includes(route)){
   const support=document.createElement('footer');
   support.className='studio-access';
   support.innerHTML='<a href="/tools">'+t('회원 창작 도구','Member tools')+'</a><a href="/tools?tab=canvas">'+t('생성 캔버스','Generation canvas')+'</a><a href="/tools?tab=scenes">'+t('시나리오','Story')+'</a><a href="/tools?tab=audio">TTS</a><a href="/profile">'+t('내 계정','Account')+'</a><a href="/privacy">'+t('개인정보처리방침','Privacy policy')+'</a><a href="mailto:contact@bottopia.studio">'+t('문의','Contact')+'</a>';
   app.appendChild(support);
 }
 agent.render();if(reset)scrollTo(0,0)
}
const safeScreens=['local','admaker','promote','order','home','canvas','studio','explore','library','jobs','ads','batch'];
// Share the current source and prompt, keep the last valid settings per medium.
function setStudioMode(mode){
 if(!['image','video'].includes(mode)||mode===work.mode)return;
 Object.assign(work,modes9[mode]||{model:models[mode][0],resolution:''});
 work.mode=mode;pausePreview=false;
 if(mode==='image')delete work.requestAudio;
 shelf.normalize(work)
}
function displayedMode(){
 return $('#bar .bt-navlink[aria-current=page]')?.closest('[data-key]')?.dataset.key
}
function linkedScreen(){
 const hash=location.hash.slice(1);
 if(hash==='image'||hash==='video')return {screen:'studio',medium:hash};
 if(hash==='work')return {screen:'explore'};
 if(hash==='models')return {screen:'home',models:true};
 return {screen:safeScreens.includes(hash)?hash:'local'};
}
function navRecord(){return {bt8:true,screen:route,y:scrollY,...(route==='studio'?{medium:displayedMode()||work.mode}:{}),...(route==='order'&&typeof dxHistory==='function'?dxHistory():{})}}
function go(next){
 const changeMedium=route==='studio'&&next==='studio'&&displayedMode()!==work.mode;
 if((route!==next||changeMedium)&&document.body.dataset.page){
  try{history.replaceState(navRecord(),'');history.pushState({bt8:true,screen:next,y:0,...(next==='studio'?{medium:work.mode}:{}),...(next==='order'&&typeof dxHistory==='function'?dxHistory():{})},'', '#'+(next==='studio'?work.mode:next))}catch{}
 }
 route=next;draw(true)
}
window.addEventListener('popstate',e=>{
 const direct=linkedScreen(),next=e.state?.bt8?e.state.screen:direct.screen;abort?.abort();closePop();
 if((next!=='order'&&safeScreens.includes(next))||(next==='campaign'&&campaign)||(next==='order'&&(dxState||dxStep===2&&dxReceipt))){route=next}else route='home';
 if(route==='studio')setStudioMode(e.state?.medium||direct.medium);
 if(route==='order'&&typeof syncOrderStep==='function')syncOrderStep(e.state);
 draw(true);
 if(direct.models)shelf.open('browse');
 const y=Number(e.state?.y)||0;requestAnimationFrame(()=>scrollTo(0,y));
});
function newAsset(a,mode=a.type){
 pausePreview=false;
 work={...newWork(),...a.work,id:a.id,mode,prompt:promptOf(a),model:a.work?.mode===mode?a.work.model:models[mode][0],ratio:a.ratio,duration:a.type==='video'?a.duration:5};
}
function control(key,sym,list,value,label){
 return `<label class="select">${ico(sym,16)}<span>${esc(list.map(it=>Array.isArray(it)?it:[it,it]).find(it=>it[0]===value)?.[1])}</span>${ico('ChevronDown',14)}<select aria-label="${esc(label)}" data-w="${key}">${opts(list,value)}</select></label>`
}
function controls(){
 return control('mode',work.mode==='video'?'Film':'Image',[['video',t('영상','Video')],['image',t('이미지','Image')]],work.mode,t('종류','Type'))+
 control('model','Box',models[work.mode],work.model,t('모델','Model'))+
 control('ratio',work.ratio==='16:9'?'RectangleHorizontal':work.ratio==='1:1'?'Square':'RectangleVertical',ratios,work.ratio,t('화면 비율','Aspect ratio'))+
 (work.mode==='video'?btn('duration',`${work.duration}${t('초','s')}`+ico('ChevronDown',14),'select','Timer'):'')
}
function uploadButton(){
 const a=get(work.id);
 return `<div class="drop ${a?'selected':''}">${btn('pick',a?media(a):ico('ImagePlus',23),'ref','','aria-label="'+t('레퍼런스 추가','Add reference')+'"')}${a?ib('unref','X',t('제거','Remove'),'unref'):''}</div>`
}
function promptBox(){return `<textarea spellcheck="false" data-w="prompt" aria-label="${t('프롬프트','Prompt')}" placeholder="${t('장면을 설명하거나 이미지·영상을 끌어다 놓으세요.','Describe what you want to create, or drop an image or video here.')}">${esc(work.prompt)}</textarea>`}
function explore(){
 app.innerHTML=`<div class="wrap home">
 <section class="explore"><div class="sectionhead"><h1>${t('작품','Gallery')}<span id="workcount" aria-live="polite"></span></h1><div id="filters"></div>
 <div class="find">${ico('Search',17)}<input type="search" id="query" value="${esc(query)}" placeholder="${t('작품 검색','Search works')}" aria-label="${t('작품 검색','Search works')}"></div></div><div id="gallery"></div></section></div>`;
 gallery()
}
function tabs(list,chosen,action){return list.map(([v,l])=>btn(action+':'+v,l,chosen===v?'pill on':'pill','','aria-pressed="'+(chosen===v)+'"')).join('')}
function gallery(){
 $('#filters').innerHTML=tabs([['all',t('전체','All')],['video',t('영상','Video')],['image',t('이미지','Image')],['ad',t('광고','Ads')]],filter,'filter');
 let arr=creativePool(false).filter(a=>(filter==='all'||(filter==='ad'?a.kind==='ad':a.kind!=='ad'&&a.type===filter))&&[a.e,a.k,a.p,a.q,a.kind==='ad'?'광고 ad':''].join(' ').normalize('NFC').toLowerCase().includes(query.normalize('NFC').toLowerCase().trim()));
 $('#workcount').textContent=arr.length+t('개',' works');
 $('#gallery').innerHTML=cards(arr)||empty(t('검색 결과가 없습니다.','No matches.'),btn('resetSearch',t('검색 초기화','Clear search')))
}
function cards(list){
 if(!list.length)return '';
 return `<div class="cards">${list.map(a=>`<div class="tile tile${a.id}"><button data-a="inspect:${a.id}" aria-label="${esc(nameOf(a))}" class="art">${media(a)}<span class="type">${ico(a.type==='video'?'Play':'Image',14)}${a.type==='video'?clock8(a.duration):''}</span>
 <div class="tilecaption"><b>${esc(nameOf(a))}</b>${ico('ArrowUpRight',18)}</div></button>${ib('star:'+a.id,'Bookmark',bookmarks.includes(a.id)?t('북마크 해제','Remove bookmark'):t('북마크','Bookmark'),'star '+(bookmarks.includes(a.id)?'on':''),'aria-pressed="'+bookmarks.includes(a.id)+'"')}</div>`).join('')}</div>`
}
function empty(label,cta=''){return `<div class="blank">${ico('FolderOpen',30)}<p>${label}</p>${cta}</div>`}
function stepWork(delta){
 let all=$$('[data-a^="inspect:"]',app).map(b=>get(b.dataset.a.split(':')[1])).filter(Boolean);
 let i=all.findIndex(a=>a.id===pop.dataset.current);
 if(i>=0&&all.length>1){inspect(all[(i+delta+all.length)%all.length]);$('[data-a="switchWork:'+(delta===1?'next':'prev')+'"]',pop)?.focus({preventScroll:true})}
}
document.addEventListener('keydown',e=>{
 if(pop.open&&pop.classList.contains('view8')&&['ArrowLeft','ArrowRight'].includes(e.key)&&e.target.tagName!=='VIDEO'&&!e.altKey&&!e.metaKey){e.preventDefault();stepWork(e.key==='ArrowRight'?1:-1)}
});
function inspect(a){
 if(!a)return;
 const all=$$('[data-a^="inspect:"]',app),i=all.findIndex(b=>b.dataset.a==='inspect:'+a.id);pop.dataset.current=a.id;
 const next=all.length>1&&i>=0?'<div class="step8">'+ib('switchWork:prev','ChevronLeft',t('이전 작품','Previous'),'icon')+'<span>'+(i+1)+' / '+all.length+'</span>'+ib('switchWork:next','ChevronRight',t('다음 작품','Next'),'icon')+'</div>':'';

 modal(esc(nameOf(a)),`<div class="detail">${media(a,'fit',true).replace('<video ','<video controls ')}<section><div class="meta">${a.type==='video'?t('영상','Video')+' · '+a.duration+'s':t('이미지','Image')} · ${a.ratio}</div>
 ${promptOf(a)?'<h3>'+t('프롬프트','Prompt')+'</h3><p>'+esc(promptOf(a))+'</p>':'<p>'+t('업로드한 원본','Original upload')+'</p>'}
 ${btn('reuse:'+a.id,t('리믹스하기','Remix in Studio'),'primary','Clapperboard')}
 ${btn('useNode:'+a.id,t('캔버스에서 열기','Open in Canvas'),'soft','Workflow')}
 ${a.type==='image'?btn('make6:animate-'+a.id,t('영상으로 만들기','Animate image'),'soft','Film'):''}
 ${btn('dx-art:'+a.id,t('이 소재로 광고 시작','Plan an ad with this'),'outline','Send')}
 ${a.blob?btn('file8:'+a.id,t('파일 받기','Download file'),'outline','Download'):''}
 ${next}</section></div>`,'wide view8')
}
const form=(label,content,cl='')=>`<div class="field ${cl}"><h4>${label}</h4>${content}</div>`;
function durationUI(){return `<div class="length"><b>${t('길이','Duration')}</b><input type="range" aria-label="${t('길이','Duration')}" min="3" max="15" step="1" data-w="duration" value="${work.duration}"><output>${work.duration}s</output></div>`}
function settings(w=work){
 const a=get(w.id)||source();
 return {...w,src:a.src,type:a.type,motion:w.mode==='video'}
}
function canvasPage(){
 const studioFields=['camera','requestAudio','look','zoom','focusX','focusY'];
 const framing=Object.fromEntries(studioFields.map(k=>[k,work[k]]));
 app.innerHTML='<section id="board"></section>';
 clean=BotoGraph.mount($('#board'),{lang,...framing,assets:pool().map(a=>({id:a.id,src:a.src,type:a.type,name:nameOf(a)})),selectedId:work.id||(work.prompt?source().id:''),prompt:work.prompt,title:work.title,brand:work.brand,ratio:work.ratio,mode:work.mode,style:work.style,duration:work.duration,model:work.model,resolution:work.resolution,onModel:()=>shelf.open(),onContext:()=>agent.context(),
 onImport:async file=>{const id=await put(file,{type:'image',ratio:'4:5',name:file.name.replace(/\.[^.]+$/,''),prompt:'',duration:5});return get(id)},
 onSend:packet=>{
 const {id,mode}=packet,a=get(id);if(a)newAsset(a,mode);else{work=newWork();work.mode=mode;work.model=models[mode][0]}
 for(const key of ['prompt','title','brand','style','ratio','duration','model','resolution',...studioFields])
   if(packet[key]!==undefined)work[key]=packet[key];
 go('studio')
 }})
}
function choose(kind){
 const list=creativePool(),title=t('레퍼런스 선택','Choose a reference');
 const tabs=[['all',t('전체','All')],['mine',t('내 작업','My work')],['saved',t('북마크','Bookmarks')],['sample',t('예시','Samples')]];
 modal(title,`<div class="r11-tools">
 <label>${ico('Search',17)}<input type="search" aria-label="${t('소재 검색','Search references')}" placeholder="${t('이름으로 검색','Search by name')}" maxlength="90"></label>
 <select aria-label="${t('종류','Media type')}"><option value="all">${t('모든 유형','All types')}</option><option value="image">${t('이미지','Image')}</option><option value="video">${t('영상','Video')}</option></select>
 ${btn('upload:'+kind,t('업로드','Upload'),'r11-upload','Upload')}
 </div><div class="r11-origin">${tabs.map(([key,label])=>btn('',label,'','','data-src11="'+key+'" aria-pressed="'+(key==='all')+'"')).join('')}</div>
 <div class="librarypick"></div><p role="status" class="r11-empty" hidden></p>`,'wide media11');
 const root=$('.librarypick',pop),search=$('.r11-tools input',pop),type=$('.r11-tools select',pop),empty=$('.r11-empty',pop);
 let from='all';
 function refresh(){
   const query=search.value.normalize('NFC').toLowerCase().trim();
   const items=list.filter(a=>(from==='all'||(from==='saved'?bookmarks.includes(a.id):from==='mine'?!!a.blob:!a.blob))&&(type.value==='all'||a.type===type.value)&&[nameOf(a),a.e,a.k].some(k=>(k||'').normalize('NFC').toLowerCase().includes(query)));
   root.innerHTML=items.map(a=>`<button data-a="${kind}:${a.id}" aria-label="${esc(nameOf(a))}">${media(a)}${a.type==='video'?'<em>'+ico('Play',11)+' '+clock8(a.duration)+'</em>':''}<span>${esc(nameOf(a))}</span></button>`).join('');
   root.scrollTop=0;empty.hidden=items.length>0;
   if(!items.length)empty.textContent=query?t('검색 결과가 없습니다.','No results.'):from==='mine'?t('파일을 업로드하면 여기에서 선택할 수 있습니다.','Upload a file to use it here.'):from==='saved'?t('북마크한 소재가 없습니다.','No bookmarked media yet.'):t('이 유형의 소재가 없습니다.','No matches for this type.');
 }
 const buttons=$$('[data-src11]',pop);
 buttons.forEach(b=>{b.removeAttribute('data-a');b.onclick=()=>{from=b.dataset.src11;buttons.forEach(x=>x.setAttribute('aria-pressed',String(b===x)));refresh()}});
 search.oninput=type.onchange=refresh;refresh();
 if(innerWidth>800)search.focus({preventScroll:true});
}
function library(){
 app.innerHTML=`<div class="wrap lib"><div class="sectionhead"><h1>${t('보관함','Library')}</h1><div class="controls">${tabs([['all',t('내 작업','My work')],['saved',t('북마크','Bookmarks')],['samples',t('예시 소재','Samples')]],thumbMode,'lib')}</div>${btn('upload:library',t('업로드','Upload'),'primary','Upload')}</div>
 ${cards(thumbMode==='samples'?creativePool(false):thumbMode==='saved'?pool().filter(a=>bookmarks.includes(a.id)):personal)||(thumbMode==='saved'?empty(t('북마크한 작품이 없습니다.','No bookmarks yet.'),btn('openGallery',t('작품 둘러보기','Explore works'),'soft','Images')):empty(t('업로드한 파일과 저장한 시안이 여기에 모입니다.','Your uploads and saved drafts will appear here.'),btn('nav:studio',t('스튜디오 열기','Open Studio'),'soft','Clapperboard')) )}</div>`
}
const uid=()=>'w'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
async function loadMedia(){
 if(!window.indexedDB)return;
 await new Promise(resolve=>{
 const req=indexedDB.open('bottopiaStudioPrototypeV8',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('media',{keyPath:'id'});
 req.onblocked=req.onerror=()=>resolve();
 req.onsuccess=()=>{db=req.result;
 const q=db.transaction('media').objectStore('media').getAll();
 q.onsuccess=()=>{personal=q.result.sort((a,b)=>(b.savedAt||0)-(a.savedAt||0)).map(a=>({...a,src:URL.createObjectURL(a.blob)}));resolve()};q.onerror=()=>resolve()}
 })
}
async function put(blob,meta){
 const a={...meta,blob,id:uid(),savedAt:Date.now()};let stored=false;
 if(db)try{
 stored=await new Promise(res=>{let tx=db.transaction('media','readwrite');tx.oncomplete=()=>res(true);tx.onabort=tx.onerror=()=>res(false);tx.objectStore('media').put(a)})
 }catch{}
 personal.unshift({...a,temporary:!stored,src:URL.createObjectURL(blob)});
 if(!stored)toast(t('이 창에서만 보관됩니다. 파일을 내려받으세요.','Session storage only. Please download a copy.'));
 return a.id
}
let uploadKind='selectRef';
async function upload(f,kind){
 if(!f)return;
 const host=route,owner=work;
 if(!/^(image\/(png|jpeg|webp)|video\/(mp4|quicktime|webm))$/.test(f.type))return toast(t('PNG, JPG, WebP, MP4, MOV, WebM을 선택하세요.','Choose PNG, JPG, WebP, MP4, MOV or WebM.'));
 const type=f.type.startsWith('video')?'video':'image', el=document.createElement(type==='video'?'video':'img'),src=URL.createObjectURL(f);
 try{
 const [w,h,duration]=await new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>reject(new Error('media timeout')),15000);
 el.onerror=()=>{clearTimeout(timer);reject(new Error('unreadable'))};
 el.onloadeddata=el.onload=()=>{clearTimeout(timer);resolve([el.videoWidth||el.naturalWidth,el.videoHeight||el.naturalHeight,el.duration])};el.muted=true;el.playsInline=true;el.src=src
 });
 if(route!==host||owner!==work)return;
 if(!w||!h||(type==='video'&&(!Number.isFinite(duration)||duration<=0)))throw new Error('empty media');
 let ratio=ratios.reduce((a,b)=>{const delta=r=>{const [x,y]=r.split(':');return Math.abs(w/h-x/y)};return delta(a)<delta(b)?a:b});
 let poster;
 if(type==='video'){try{let thumb=document.createElement('canvas');thumb.width=Math.max(2,Math.round(300*w/Math.max(w,h)));thumb.height=Math.max(2,Math.round(300*h/Math.max(w,h)));thumb.getContext('2d').drawImage(el,0,0,thumb.width,thumb.height);poster=thumb.toDataURL('image/jpeg',.88)}catch{}}
 let id=await put(f,{type,ratio,poster,name:f.name.replace(/\.[^.]+$/,''),prompt:'',duration:Math.max(1,Math.round(duration||5))});
 if(route!==host||owner!==work)return;
 if((route==='home'||route==='explore')&&kind!=='library'){newAsset(get(id),type);go('studio');return}if(kind==='library'){thumbMode='all';go('library')}else act(kind+':'+id)
 }catch{toast(t('이 파일을 열 수 없습니다.','File cannot be opened.'))}finally{URL.revokeObjectURL(src)}
}
function saveFile(blob,n){const url=URL.createObjectURL(blob),el=document.createElement('a');el.href=url;el.download=n;document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
function dump(obj,n){saveFile(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}),n+'.json')}
async function renderTo(where){
 if(abort)return;
 const v=work.mode==='video',ctrl=new AbortController();abort=ctrl;
 modal(t('내보내기','Rendering'),`<p>${v?t('무음 영상으로 저장합니다. 완료될 때까지 이 탭을 열어 두세요.','Rendering a silent clip. Keep this tab active.'):t('PNG 이미지를 만들고 있습니다.','Rendering a PNG image.')}</p><progress max="1" value="0"></progress>${btn('close',t('취소','Cancel'))}`);
 try{
 let blob=v?await BotoRender.exportVideo(settings(),p=>{if($('progress'))$('progress').value=p},ctrl.signal):await BotoRender.exportImage(settings());
 if(ctrl.signal.aborted)return;
 let ext=!v?'png':blob.type.includes('mp4')?'mp4':'webm';
 if(where==='download')saveFile(blob,'BOTTOPIA-'+Date.now()+'.'+ext);
 else{
 thumbMode='all';let id=await put(blob,{type:work.mode,poster:v?$('#out')?.toDataURL('image/jpeg',.8):undefined,ratio:work.ratio,name:work.title||nameOf(source())+' · '+(v?t('영상','Video'):t('이미지','Image')),prompt:work.prompt,duration:work.duration,model:work.model,recipe:{...work,id:source().id}});
 if(where==='handoff'){takeArt(id);return}if(where==='toAds'){let keep=returnAd&&campaign;returnAd=false;startAd(id,keep);return}
 if(where==='makeDraft'){closePop();inspectDraft(get(id));return}
 if(!get(id).temporary)toast(t('보관함에 저장했습니다.','Saved to library.'))
 }
 }catch(e){if(!ctrl.signal.aborted)toast(t('내보내기 실패. 다른 소재나 브라우저를 사용해 주세요.','Export failed. Try another file or browser.'))}finally{abort=null;if(!pop.classList.contains('c6-result'))closePop()}
}
function changeWork(key,v){
 if(route==='studio')return changeCreative(key,v);
 if(key==='mode')work.model=models[v][0];
 work[key]=key==='duration'?Number(v):v;
 if(['mode','model','ratio','style'].includes(key))draw();
 else if(key==='duration'){
 $('output').textContent=work.duration+'s';
 if(route==='explore'&&$('[data-a="duration"]'))$('[data-a="duration"]').innerHTML=ico('Timer',16)+work.duration+t('초','s')+ico('ChevronDown',14);
 if(route==='studio')preview()
 }else if(route==='studio'){
 if(key==='prompt'&&!get(work.id)){
 $('.reference strong').textContent=nameOf(source())
 }
 preview()
 }
}
function act(code){
 const links=new Map([['member:tools','/tools'],['member:canvas','/tools?tab=canvas'],['member:audio','/tools?tab=audio'],['member:scenes','/tools?tab=scenes'],['member:profile','/profile'],['member:credits','/credits'],['member:privacy','/privacy'],['member:ads','/ads']]);
 if(links.has(code)){location.assign(links.get(code));return}
 if(code.startsWith('local:'))return local15.action(code.slice(6));
 const [a,v]=code.split(':'),item=get(v);
 if(a==='p12')return p12.act(v);
 if(a==='ten')return cinema10.action(v);
 if(a==='guide9')return adBoto9();
 if(a==='setup9')return campaignFrom9(v);
 if(a==='nine')return front9.act(v);
 if(a==='make6')return creativeAct(v);
 if(a==='boto')return agent.act(v);if(a==='sv')return v==='models'?shelf.open():boto7.act(v);
 if(a==='artboard')return requestCanvas(v);
 if(a==='dx-report')return demoResults();
 if(a==='measure')return practice(v);
 if(a==='keep')return;
 if(a==='v6')return edition.action(v);
 if(a.startsWith("dx"))return directAct(a,v); if(a==='close'){abort?.abort();closePop()}
 else if(a==='nav'){if(v==='studio')returnAd=false;if(v!==route)go(v);else{closePop();scrollTo({top:0,behavior:'smooth'})}}
 else if(a==='lang'){lang=lang==='ko'?'en':'ko';storeIt('lang',lang);draw()}
 else if(a==='profile')return profileMenu.edit();
 else if(a==='about'){
 modal(t('스튜디오 이용 안내','Studio guide'),`<div class="about"><p>${t('사진·영상과 문구를 합성해 PNG나 무음 영상으로 내보낼 수 있습니다. 미리보기는 선택한 소재로 만듭니다. AI 생성은 ‘생성 도구로 열기’에서 지원 모델을 확인하고 로그인 후 시작하세요. 광고 체험에서는 실제 접수·집행·결제가 발생하지 않습니다.','Combine your own images, clips and text into a PNG or silent video. Model selection is saved in your brief. No AI, live submissions, ads or payments are triggered.')}</p><p>${t('업로드와 저장한 작업은 이 브라우저에만 남습니다.','Uploads and saved projects stay in this browser.')}</p>${btn('nav:library',t('보관함','Library')+' · '+personal.length,'soft','FolderOpen')}${btn('nav:jobs',t('내 광고','My ads'),'soft','Megaphone')}</div>`)
 }
 else if(a==='make'){go('studio')}
 else if(a==='clear'){work=newWork();draw()}
 else if(a==='inspect')inspect(item);
 else if(a==='file8'&&item?.blob){const b=item.blob,ext=({'image/jpeg':'jpg','image/webp':'webp','image/png':'png','video/quicktime':'mov','video/webm':'webm','video/mp4':'mp4'})[b.type.split(';')[0]];if(ext)saveFile(b,'Bottopia-'+Date.now()+'.'+ext)}

 else if(a==='reuse'||a==='useNode'){returnAd=false;if(item.recipe&&get(item.recipe.id))work={...item.recipe};else newAsset(item);go(a==='reuse'?'studio':'canvas')}
 else if(a==='duration'){modal(t('영상 길이','Video length'),durationUI()+btn('close',t('완료','Done'),'primary up'))}
 else if(a==='pick')choose('selectRef');
 else if(a==='unref'){work.id='';work.zoom=1;work.focusX=work.focusY=50;draw()}
 else if(a==='selectRef'){work.id=v;if(item.type==='video'){setStudioMode('video');work.duration=item.duration;pausePreview=false;}work.ratio=item.ratio;work.focusX=work.focusY=50;work.zoom=1;closePop();draw()}
 else if(a==='upload'){uploadKind=v;file.value='';file.click()}
 else if(a==='filter'){filter=v;gallery();$('#filters [aria-pressed=true]').focus({preventScroll:true})}
 else if(a==='openDraft'){thumbMode='all';go('library')}
 else if(a==='switchWork'){stepWork(v==='next'?1:-1)}
 else if(a==='openGallery'){filter='all';query='';go('explore')}
 else if(a==='resetSearch'){filter='all';query='';$('#query').value='';gallery()}
 else if(a==='lib'){thumbMode=v;library();$('.lib [aria-pressed=true]')?.focus({preventScroll:true})}
 else if(a==='star'){
 bookmarks=bookmarks.includes(v)?bookmarks.filter(id=>id!==v):[...bookmarks,v];const stored=storeIt('stars',bookmarks);const added=bookmarks.includes(v);toast(!stored?t('이 창에서만 변경됩니다. 저장 공간을 확인해 주세요.','Changed in this tab only. Check your storage.'):added?t('북마크에 추가했습니다.','Added to bookmarks.'):t('북마크에서 뺐습니다.','Bookmark removed.'));
 if(route==='explore')gallery();else if(route==='home'){edition.refreshStars();front9.star()}else if(route==='library')library();
 const target=$('[data-a="star:'+v+'"]');if(target)target.focus({preventScroll:true});else if(route==='library')$('.lib [aria-pressed=true]')?.focus({preventScroll:true})
 }
 else if(a==='brief')dump({...work,asset:source().id,reference:nameOf(source()),mode:work.mode,output:'local mockup'},'BOTTOPIA-brief')
 else if(['mode','style'].includes(a))changeWork(a,v);
 else if(['save','download','toAds','handoff'].includes(a))renderTo(a);
 else adAction(a,v)
}
async function init(){
 const direct=linkedScreen();route=direct.screen;
 if(direct.medium)setStudioMode(direct.medium);
 try{history.scrollRestoration='manual';history.replaceState(navRecord(),'')}catch{}
 try{await loadMedia()}catch{}
 document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(el)act(el.dataset.a);if(e.target===pop){let b=pop.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)act('close')}});
 pop.oncancel=e=>{e.preventDefault();act('close')};
 document.addEventListener('compositionend',e=>{if(e.target.dataset.w)changeWork(e.target.dataset.w,e.target.value)});
 file.onchange=()=>upload(file.files[0],uploadKind);
 document.addEventListener('input',e=>{
 const el=e.target;
 if(!e.isComposing&&el.dataset.w&&el.tagName!=='SELECT')changeWork(el.dataset.w,el.value);
 if(el.id==='query'){query=el.value;gallery()}
 if(el.dataset.c&&el.tagName!=='SELECT')adInput(el.dataset.c,el.value)
 });
 document.addEventListener('change',e=>{const el=e.target;if(el.tagName==='SELECT'){if(el.dataset.w)changeWork(el.dataset.w,el.value);if(el.dataset.c)adInput(el.dataset.c,el.value)}});
 document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key==='Enter'&&!pop.open&&route==='explore'){e.preventDefault();act('make')}});
 document.addEventListener('dragover',e=>{if(['batch','order','jobs','canvas'].includes(route)||pop.open&&!pop.classList.contains('media11'))return;if(e.dataTransfer.types.includes('Files')){e.preventDefault();app.classList.add('drag')}});
 document.addEventListener('dragleave',e=>{if(!e.relatedTarget)app.classList.remove('drag')});
 document.addEventListener('drop',e=>{e.preventDefault();app.classList.remove('drag');if(abort||['batch','order','jobs','canvas'].includes(route))return;
 const picked=e.dataTransfer?.files?.[0];if(!picked)return;
 if(pop.open&&!pop.classList.contains('media11'))return;
 if(route==='local'){local15.photo(picked);return} if(route==='promote'||route==='admaker'){p12.drop(picked);return}
 if(route==='ads')startAd('serum');
 upload(picked,route==='campaign'?'selectAd':route==='library'?'library':'selectRef')
 });
 app.addEventListener('pointerover',e=>{const vid=e.target.closest('.art,.h9-spot')?.querySelector('video');if(vid&&e.pointerType!=='touch'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){if(!vid.hasAttribute('src')&&vid.dataset.play9&&get(vid.dataset.play9))vid.src=get(vid.dataset.play9).src;vid.play().catch(()=>{})}});
 app.addEventListener('pointerout',e=>{const a=e.target.closest('.art,.h9-spot');if(a&&!a.contains(e.relatedTarget))a.querySelector('video')?.pause()});
 draw(true)
 if(direct.models)shelf.open('browse');
 if(location.hash==='#calculator')$('#loc-work')?.scrollIntoView();
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).catch(()=>{});
}
