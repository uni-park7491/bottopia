const icons={
 ads:'M4 8h4l11-4v16L8 16H4z M8 8v8l2 5H6l-2-5 M22 10v4', image:'M3 6q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2z M3 16l5-5 4 4 4-4 5 5 M16 8h.1',
 video:'M3 7Q3 5 5 5H14Q16 5 16 7V17Q16 19 14 19H5Q3 19 3 17Z M16 10l6-4v12l-6-4',
 board:'M3 4h7v6H3z M14 14h7v6h-7z M10 7c8 0-4 10 4 10 M17 4v5m-2.5-2.5h5',
 director:'M3 9h18v11H3z M3 9L2 5l18-3 1 4z M7 4l3 4 M14 3l3 3 M10 12l4 2.5-4 2.5z',
 anime:'M12 2l2 7 6 3-6 2-2 8-3-8-6-2 6-3z M19 3v5m-2.5-2.5h5',
 request:'M4 3h16v14H9l-5 4z M8 8h8m-8 4h5',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z M16 16l5 5',
 connect:'M8 7l-5 5 5 5m8-10 5 5-5 5M14 3l-4 18',
 next:'m9 5 7 7-7 7',prev:'m15 5-7 7 7 7',down:'m6 9 6 6 6-6',go:'M5 12h14m-6-6 6 6-6 6',out:'M6 18 18 6M6 6h12v12',
 close:'M5 5l14 14M19 5 5 19',pause:'M8 5v14m8-14v14',play:'M6 4v16l13-8z',save:'M5 4q0-1 1-1h12q1 0 1 1v17l-7-5-7 5z',
 mac:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',all:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 credits:'M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4z M15 9v1m0 4v1',more:'M3 7h18M3 13h18M3 19h18'
}
const ic=(n,size=18)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[n]}"/></svg>`
const groups={
 ads:['광고 스튜디오','소재 제작 · 문구 비교 · 성과 기록'],request:['광고 운영 의뢰','기획 · 제작 · 집행 의뢰서 작성'],
 image:['이미지 만들기','프롬프트 · 화면비 · 모델 설정'],video:['영상 만들기','장면 설명 · 길이 · 촬영 구도'],board:['캔버스','노드로 이어 만드는 작업 공간'],
 director:['디렉터 모드','렌즈 · 시점 · 장면별 카메라 이동'],anime:['애니메 스튜디오','캐릭터와 컷별 연출'],
 connect:['앱 · API · MCP','Mac 다운로드 · 개발자 도구'],credits:['내 계정','프로필 · 크레딧 · 내 작업']
}
const actions=ids=>ids.map(k=>`<a href="#${k}">${ic(k,21)}<span>${groups[k][0]}<small>${groups[k][1]}</small></span>${ic('next',14)}</a>`).join('')
const logo=`<a class="b-brand" href="#start" aria-label="Bottopia 첫 화면"><img alt="" src="/mark.svg" width="31" height="31">Bottopia</a>`
const pop=document.querySelector('#dialog')
function modal(content,cls=''){
 if(pop.open)pop.close()
 pop.className='bpop '+cls;pop.innerHTML=`<button class="bicon xp" aria-label="닫기">${ic('close',19)}</button>`+content
 pop.querySelector('.xp').onclick=()=>pop.close()
 pop.onclick=e=>{
  const box=pop.getBoundingClientRect()
  if(e.target.closest('a[href^="#"]')||e.target===pop&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))pop.close()
 }
 pop.onclose=()=>{if(!pop.open)pop.replaceChildren()}
 pop.showModal()
}
export function navigation(bar,current,user,ctx){
 pop.close()
 const links=[['ads','광고',['ads','request']],['image','이미지'],['video','영상'],['board','캔버스'],['director','스튜디오',['director','anime']],['explore','둘러보기'],['connect','API · MCP']]
 const active=k=>current===k?' aria-current="page"':''
 bar.innerHTML=`${logo}<nav aria-label="작업 도구">${links.map(([id,name,set])=>set?`<div class="bgroup"><button data-group="${set.join(' ')}" aria-expanded="false"${active(set.includes(current)?current:id)}>${name}${ic('down',14)}</button></div>`:`<a href="#${id}"${active(id)}>${name}</a>`).join('')}</nav>
 <div class="buser"><button class="bicon" id="finder" aria-label="도구와 레퍼런스 검색" title="검색 (⌘K)">${ic('search',21)}</button>
 <a class="bmac" href="#connect">${ic('mac',17)} Mac 웹 앱</a>${user?.owner?'<a href="#ops">관리</a>':''}
 <a href="#request" class="brequest">광고 의뢰 ${ic('out',15)}</a><a href="${user?'#credits':'#login'}" class="bauth">${user?'내 계정':'로그인'}</a>
 <button id="extras" class="bicon" data-group="ads request image video board director anime connect credits" aria-label="모든 도구" aria-expanded="false">${ic('more',19)}</button></div><div class="bmenu" hidden></div>`
 const menu=bar.querySelector('.bmenu')
 const hide=()=>{menu.hidden=true;bar.querySelectorAll('[aria-expanded]').forEach(b=>b.setAttribute('aria-expanded','false'))}
 for(const trigger of bar.querySelectorAll('[data-group]'))trigger.onclick=()=>{
  const was=trigger.getAttribute('aria-expanded')==='true'
  hide();if(was)return
  trigger.setAttribute('aria-expanded','true');menu.innerHTML=actions(trigger.dataset.group.split(' '));if(trigger.dataset.group==='ads request')menu.insertAdjacentHTML('beforeend','<div class="bpresets"><span>광고 유형으로 시작</span><div><a href="#ads-product">상품</a><a href="#ads-service">서비스</a><a href="#ads-event">행사</a><a href="#ads-food">음식</a></div></div>')
  menu.hidden=false
  menu.style.left=Math.max(10,Math.min(trigger.getBoundingClientRect().left-10,innerWidth-menu.offsetWidth-12))+'px'
 }
 bar.querySelector('#finder').onclick=()=>{hide();search(ctx)}
 bar.querySelector('nav').addEventListener('scroll',hide)
 bar.querySelector('[aria-current]')?.scrollIntoView({inline:'nearest',block:'nearest'})
}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-group]'))return
 document.querySelector('#bar [aria-expanded=true]')?.click()
})
document.addEventListener('keydown',e=>{
 const open=document.querySelector('#bar [aria-expanded=true]')
 if(e.key==='Escape'&&open){open.click();open.focus()}
 if(e.key==='Tab'&&!e.shiftKey&&open===document.activeElement&&open){e.preventDefault();document.querySelector('.bmenu a')?.focus()}
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&!pop.open){e.preventDefault();document.querySelector('#finder')?.click()}
})
const work=[
 ['도깨비','시네마','goblin.webp','안개가 깔린 밤, 어둠 속에서 낯선 기척을 느낀 인물. 낮은 시점에서 인물의 표정으로 천천히 다가간다.','goblin.mp4'],
 ['유리빛','제품','poster.jpg','라벤더색 배경 위에 떠 있는 연두색 세럼. 유리 용기를 따라 얇은 반사광이 한 바퀴 돌고, 아래에 짧은 그림자가 생긴다.','demo.mp4','9:16'],
 ['한여름의 기억','인물','55.webp','해바라기 사이에서 바람을 맞는 인물. 여름 오후의 따뜻한 역광과 살짝 날린 하이라이트.',null,'9:16'],
 ['밤의 수호자','애니메이션','teaserStill.jpg','푸른 달빛 아래, 책을 든 주인공이 거대한 수호자를 올려다본다. 옆머리가 바람에 흩날릴 때 시선이 마주친다.','teaser.mp4'],
 ['빙하의 끝','자연','166.webp','눈보라가 그친 절벽에 홀로 선 백호. 차갑고 고른 회색으로 표현한 산맥과 선명한 흰 털.',null,'9:16'],
 ['마지막 열차','시네마','111.webp','새벽 두 시, 비어 있는 골목 끝에 검은 옷의 인물이 홀로 서 있다. 빗물이 고인 아스팔트 위로 가게의 푸른 네온이 길게 번진다.',null,'9:16'],
 ['산책 갈 시간','캐릭터','walk.webp','주황색 스튜디오에서 니트 모자와 다운 재킷을 입고 산책을 기다리는 강아지. 정면에서 찍은 룩북.',null,'9:16'],
 ['구름 왕국','판타지','31.webp','거대한 달 앞에서 구름 사이를 달리는 황금빛 마차 행렬. 정면을 가로지르는 와이드 숏.'],
 ['열기','제품','cafe.webp','호박빛 공간. 얼음 위로 쏟아진 우유가 커피와 섞이는 순간을 매크로 렌즈로 담는다.',null,'9:16'],
 ['관람차','시네마','4.webp','해질녘 유원지, 회전하는 관람차 조명 앞에 선 남자의 옆얼굴. 멀리 흐려지는 원색의 불빛.'],
 ['작은 동행','애니메이션','16.webp','오래된 아파트 복도에서 하얀 강아지가 반갑게 노인을 올려다본다. 수채화 질감의 손그림 배경.'],
 ['전력 질주','스포츠','run.webp','흰 운동복을 입은 두 러너가 트랙을 나란히 달린다. 종아리 높이, 짧은 셔터와 선명한 그림자.',null,'9:16'],
 ['달의 정원','판타지','27.webp','보랏빛 구름이 깔린 정원에서 붉은 사과를 든 인물. 따뜻한 햇살이 잔디를 스친다.'],
 ['블루 아워','인물','portrait.jpg','밤거리에서 청색과 마젠타 조명이 인물의 양 볼을 스친다. 50mm 렌즈와 얕은 심도.',null,'9:16'],
 ['궤도 도시','시네마','cityStill.jpg','석양 아래 흰 첨탑과 곡선형 공중 도로가 겹치는 미래 도시. 고속으로 진입해 수평선까지 시야가 트인다.','city.mp4'],
 ['끝없는 경주','스포츠','186.webp','황금빛 호숫가를 달리는 검은 말과 붉은 스포츠카. 바닥의 반영과 빠르게 흩어지는 물방울.',null,'9:16'],
 ['작은 목욕탕','캐릭터','37.webp','크림색 털을 지닌 작은 캐릭터가 온천 수건을 두르고 서 있다. 부드러운 솜과 포근한 조명.',null,'1:1'],
 ['유리의 숲','판타지','90.webp','서리가 내린 아침, 투명한 얼음에 은빛 머리카락이 비치는 옆얼굴. 미세한 입자와 반사광.',null,'9:16'],
 ['풀 사이로','인물','123.webp','하얀 원피스를 입고 들판에 앉은 여인. 햇빛이 머리끝을 스치고 배경에 흰 꽃이 피어 있다.',null,'9:16'],
 ['초대','제품','flowers.webp','옅은 분홍색 장미 꽃다발을 안아 든 두 팔과 역광에 비치는 포장지. 아침의 자연광.',null,'9:16']
].map(([name,tag,cover,prompt,clip,ratio='16:9'],id)=>({id,name,tag,cover:new URL(cover,import.meta.url).pathname,prompt,clip:clip?new URL(clip,import.meta.url).pathname:undefined,ratio,mode:clip?'video':'image'}))
function search(ctx){
 modal(`<h2>검색</h2><input type="search" id="find-work" aria-label="검색어" placeholder="도구, 장면, 스타일 검색" autocomplete="off"><div class="bmatches"></div>`,'searchBox')
 const input=pop.querySelector('input'),rows=pop.querySelector('.bmatches')
 const refresh=()=>{
  const text=input.value.trim().toLowerCase(),match=s=>s.toLowerCase().includes(text)
  const keys=Object.keys(groups).filter(k=>match(k+' '+groups[k].join(' ')))
  const results=text?work.filter(w=>match([w.name,w.tag,w.prompt,w.mode,w.clip?'영상':'이미지'].join(' '))):[]
  rows.innerHTML=actions(keys)+results.map(w=>`<button data-pick="${w.id}"><img src="${w.cover}" alt="">${w.name}<small>${w.tag}</small></button>`).join('')||'<p>일치하는 결과가 없습니다.</p>'
  rows.onclick=e=>{const target=e.target.closest('[data-pick]');if(target)detail(work[+target.dataset.pick],ctx)}
 }
 input.oninput=refresh;input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)rows.querySelector('a,button')?.click()};refresh();input.focus()
}
function detail(w,ctx){
 modal(`<div class="bproject">${w.clip?`<video src="${w.clip}" poster="${w.cover}" controls playsinline></video>`:`<img src="${w.cover}" alt="${w.name}">`}</div>
 <div class="bnotes"><small>${w.tag}　/　${w.clip?'영상':'이미지'}　·　${w.ratio}</small><h2>${w.name}</h2>
 <h3>프롬프트 예시</h3><p>${w.prompt}</p><button class="primary" data-remix>이 설정으로 ${w.clip?'영상':'이미지'} 만들기 ${ic('go')}</button>
 <button data-swap>${w.clip?'이미지':'영상'}로 응용하기</button>
 ${w.tag==='제품'?'<a href="#ads-product">광고 제작 열기 ↗</a>':''}</div>`,'bdetail')
 const open=swap=>{pop.close();ctx.transfer({...w,mode:swap?(w.clip?'image':'video'):w.mode,duration:6})}
 pop.querySelector('[data-remix]').onclick=()=>open(false)
 pop.querySelector('[data-swap]').onclick=()=>open(true)
}

const lineup=[
 ['ads','광고 스튜디오','소재 제작과 성과 비교',`<img class="pack" src="/pack.webp" alt=""><b>Ad <i>Studio</i></b>`],
 ['director','디렉터 모드','렌즈와 카메라 연출',`<img src="/4.webp" alt=""><b>DIRECTOR<small>MODE</small></b>`],
 ['anime','애니메 스튜디오','캐릭터와 컷 구성',`<img src="/teaserStill.jpg" alt=""><b>Anime <i>Studio</i></b>`],
 ['board','캔버스','노드 연결과 자동 정렬',`<svg viewBox="0 0 340 180" preserveAspectRatio="none"><path d="M50 60 C145 60 110 138 180 138 S220 47 315 47" fill="none" stroke="#c6e7ff" stroke-width="1.7"/></svg><img src="/166.webp" alt=""><img src="/90.webp" alt=""><b>Canvas</b>`],
 ['image','이미지 만들기','인물부터 제품 사진까지',`<img src="/portrait.jpg" alt=""><b>Image</b>`],
 ['video','영상 만들기','프레임과 움직임',`<img src="/31.webp" alt=""><b>Motion</b>`]
]
const reel=[[14,'궤도 도시'],[3,'밤의 수호자'],[0,'도깨비']]
function premiere(){
 return `<section class="bscreen" aria-label="대표 영상">
 <img src="/cityStill.jpg" class="breel-poster" alt="" fetchpriority="high"><video muted playsinline preload="metadata" poster="/cityStill.jpg" aria-hidden="true"></video>
 <div class="bheadline"><h1>Bottopia<span>.</span></h1><p>이미지와 영상 창작부터 광고 제작과 집행 준비까지</p>
 <div class="blead"><a id="make" href="#image">${ic('image',18)}이미지 만들기</a><a href="#video">${ic('video',18)}영상 만들기</a><a href="#ads">${ic('ads',18)}광고 만들기</a></div></div>
 <div class="bcontrol"><button class="bicon" id="motion" aria-label="일시 정지">${ic('pause',16)}</button>
 <div class="blines">${reel.map(([,title],i)=>`<button aria-label="${title} 재생" data-film="${i}"><span></span></button>`).join('')}</div>
 <button class="btitle" id="watch"></button></div><button class="bfull" id="full">작품 보기 ${ic('out',15)}</button>
 </section>
 <section class="bstudios"><div class="brow"><h2>스튜디오</h2><div class="bpager"><button aria-label="이전 도구" class="bicon" data-step="-1">${ic('prev',16)}</button><button class="bicon" aria-label="다음 도구" data-step="1">${ic('next',16)}</button></div></div>
 <div class="btrack">${lineup.map(([key,name,sub,art])=>`<a href="#${key}"><div class="bart k-${key}">${art}</div><div class="bcaption">${ic(key,19)}${name}${ic('out',16)}</div><p>${sub}</p></a>`).join('')}</div></section>`
}
function play(root,ctx){
 const $=s=>root.querySelector(s)
 const vid=$('video'),playBtn=$('#motion'),list=root.querySelectorAll('[data-film]'),reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let num=0,manual=reduce.matches,visible=true
 function sync(){playBtn.innerHTML=ic(vid.paused?'play':'pause',16);playBtn.setAttribute('aria-label',vid.paused?'재생':'일시 정지')}
 const start=()=>{if(!manual&&visible&&!document.hidden&&!pop.open)vid.play().catch(sync);else vid.pause();sync()}
 function choose(n){
  num=n
  const [id,name]=reel[num]
  vid.classList.remove('isplaying')
  $('.breel-poster').src=work[id].cover
  vid.muted=true;vid.poster=work[id].cover;vid.src=work[id].clip
  list.forEach((btn,i)=>{btn.setAttribute('aria-pressed',String(i===num));btn.style.setProperty('--play','0%')})
  $('#watch').textContent=name
  start()
 }
 vid.onplaying=()=>vid.classList.add('isplaying')
 vid.onerror=()=>{vid.classList.remove('isplaying');sync()}
 vid.onplay=vid.onpause=sync
 vid.ontimeupdate=()=>{
  const end=Math.min(vid.duration||10,10),time=Math.min(vid.currentTime/end,1)
  list[num].style.setProperty('--play',(100*time)+'%')
  if(time>=1&&!manual)choose((num+1)%reel.length)
 }
 vid.onended=()=>{if(!manual&&vid.ended)choose((num+1)%reel.length)}
 for(const x of list)x.onclick=()=>{manual=false;choose(+x.dataset.film)}
 playBtn.onclick=()=>{manual=!vid.paused;start()}
 $('#full').onclick=$('#watch').onclick=()=>detail(work[reel[num][0]],ctx)
 const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;start()})
 io.observe(vid)
 const mo=new MutationObserver(start);mo.observe(pop,{attributes:true,attributeFilter:['open']})
 document.addEventListener('visibilitychange',start)
 choose(0)
 const track=$('.btrack'),[prev,next]=root.querySelectorAll('[data-step]')
 const check=()=>{prev.disabled=track.scrollLeft<2;next.disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-2}
 const observer=new ResizeObserver(check);observer.observe(track);track.onscroll=check
 for(const btn of [next,prev])btn.onclick=()=>track.scrollBy({left:(track.children[1].offsetLeft-track.children[0].offsetLeft)*Number(btn.dataset.step),behavior:reduce.matches?'instant':'smooth'})
 return ()=>{
  io.disconnect();mo.disconnect();observer.disconnect();document.removeEventListener('visibilitychange',start);vid.ontimeupdate=vid.onended=null;vid.pause();vid.removeAttribute('src');vid.load()}
}
const filterNames=['전체','영상','이미지','시네마','제품','인물','애니메이션','판타지','스포츠','자연','캐릭터']
export function showcase(root,ctx,standalone){
 let saved=new Set()
 try{saved=new Set(JSON.parse(localStorage.getItem('bottopia.picks')||'[]'))}catch{}
 root.innerHTML=`<div class="bmain">${standalone?'':premiere()}
 <section class="bfeed"><div class="brow"><h2>둘러보기</h2><button id="book" aria-pressed="false">${ic('save',17)} 저장한 작품</button></div>
 <div class="bfilters">${filterNames.map((f,i)=>`<button aria-pressed="${!i}" data-tag="${f}">${f}</button>`).join('')}</div>
 <div class="bwall"></div></section>
 <section class="bbrief"><div><h2>광고 운영도 필요하신가요?</h2><p>기획과 소재 제작, 매체 집행 중 필요한 범위를 선택하세요.</p></div>
 <form id="bbrief"><input name="brand" aria-label="브랜드 또는 상호" placeholder="브랜드 또는 상호" required maxlength="80"><button class="primary">의뢰서 작성 ${ic('go',17)}</button></form></section>
 <footer class="foot">${logo}<a href="#connect">Mac 웹 앱 · API · MCP</a><a href="#credits">내 크레딧</a><a href="/privacy">개인정보 처리방침</a><a href="#about">이미지와 서체 출처</a><span>© Bottopia</span></footer></div>`
 let tag='전체',only=false
 const wall=root.querySelector('.bwall'),book=root.querySelector('#book')
 function render(){
  const pool=work.filter(w=>(!only||saved.has(w.name))&&['전체',w.tag,w.clip?'영상':'이미지'].includes(tag))
  wall.innerHTML=pool.length?pool.map(w=>`<article>
  <button class="bwview" data-id="${w.id}" aria-label="${w.name} 열기"><img src="${w.cover}" loading="lazy" alt=""><span>${w.name} ${ic('out',15)}</span>${w.clip?`<i>${ic('play',12)}</i>`:''}</button>
  <button class="bicon bsave" aria-label="${w.name} 저장" aria-pressed="${saved.has(w.name)}" data-save="${w.id}">${ic('save',17)}</button></article>`).join(''):'<p>저장한 작품이 없습니다. 작품 모서리의 북마크를 눌러 이 기기에 저장하세요.</p>'
 }
 book.onclick=()=>{only=!only;book.setAttribute('aria-pressed',String(only));render()}
 root.querySelectorAll('[data-tag]').forEach(x=>x.onclick=()=>{
  root.querySelector('.bfilters [aria-pressed=true]').setAttribute('aria-pressed','false')
  x.setAttribute('aria-pressed','true');tag=x.dataset.tag;render()
 })
 wall.onclick=e=>{
  const btn=e.target.closest('button');if(!btn)return
  if(btn.dataset.save!==undefined){
   const key=work[+btn.dataset.save].name
   if(saved.has(key))saved.delete(key);else saved.add(key)
   try{localStorage.setItem('bottopia.picks',JSON.stringify([...saved]))}catch{ctx.toast('이 창에서만 저장됩니다.')}
   if(only)render();else btn.setAttribute('aria-pressed',String(saved.has(key)))
  }else detail(work[+btn.dataset.id],ctx)
 }
 root.querySelector('#bbrief').onsubmit=e=>{e.preventDefault();const brand=e.target.elements.brand.value.trim();if(brand)ctx.order({brand});else e.target.elements.brand.focus()}
 render()
 if(!standalone)return play(root,ctx)
}
