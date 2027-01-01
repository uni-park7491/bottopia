import {catalog,readWallet,quote,limits,payload,validReceipt,safeResult,pendingOperation,loginDraft,lastResult} from './media-api.js'
// Creative surface. Example media only illustrates style, never a generation result.
const scenes={
 image:[
  {title:'해 질 녘, 유원지',tag:'시네마틱 인물',cover:'/4.webp',prompt:'해 질 녘 유원지에서 멀리 바다를 보는 남자의 옆모습. 50mm 렌즈로 눈에 초점을 맞추고, 뒤쪽 관람차와 전구는 부드럽게 흐린다. 저녁 하늘의 차가운 푸른빛에 따뜻한 피부 톤.'},
  {title:'두 개의 달',tag:'판타지',cover:'/27.webp',prompt:'커다란 달이 떠오르는 들판, 한 여성이 흰 드레스를 입고 앉아 사과를 양손으로 쥐고 있다. 오후의 역광이 머리카락과 꽃잎에 옅은 금빛 테두리를 만든다. 35mm 필름의 낮은 대비와 섬세한 입자.'},
  {title:'기다리던 발소리',tag:'일러스트',cover:'/16.webp',prompt:'해가 기울 무렵 오래된 아파트 현관. 장바구니를 든 할아버지를 흰 개가 반갑게 올려다본다. 창문에서 드는 작은 빛, 생활감 있는 우산꽂이, 연필선이 남은 수채화 애니메이션 배경.'},
  {title:'설원의 눈빛',tag:'와일드라이프',cover:'/166.webp',prompt:'흰 호랑이가 얼어붙은 바위 위에서 먼 곳을 바라본다. 낮은 시점에서 차가운 청회색 구름을 배경으로 털과 눈송이의 결을 선명하게 담은 야생 사진.'},
  {title:'겹쳐진 얼굴',tag:'스튜디오',cover:'/portrait.jpg',prompt:'붉은 배경 앞에 선 모델의 얼굴과 옆모습을 한 프레임에 겹친다. 왼쪽에서 들어오는 푸른 조명과 목선을 따라 떨어지는 붉은빛, 이중 노출 패션 화보.'}
 ],
 video:[
  {title:'도시가 깨어날 때',tag:'항공 촬영',clip:'/city.mp4',cover:'/cityStill.jpg',prompt:'낮은 아침 햇살이 비치는 미래 도시. 카메라는 둥근 건축물 사이를 천천히 앞으로 날아간다. 가까운 지붕이 화면 아래로 지나가며 멀리 있는 첨탑과 수평선이 드러난다. 흔들림 없이 한 컷으로.'},
  {title:'숲에서의 만남',tag:'애니메이션',clip:'/teaser.mp4',cover:'/teaserStill.jpg',prompt:'어스름한 숲에서 검은 머리를 묶은 소녀가 눈앞의 낯선 존재를 올려다본다. 카메라가 어깨 너머로 천천히 다가가며 굳어 있던 표정이 호기심으로 바뀐다. 섬세한 손 그림 질감.'},
  {title:'구름 위의 행진',tag:'판타지',clip:'/sky.mp4',prompt:'흰 말을 탄 금빛 갑옷의 왕을 정면에서 따라가며 카메라가 천천히 뒤로 물러난다. 바람에 망토가 흔들리고 구름 사이로 떠 있는 성과 뒤따라오는 행렬이 차례로 보인다.'}
 ]
}
const glyph={
 image:'M3 4h18v16H3z M3 17l6-6 4 4 3-3 5 5 M15 8a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
 video:'M3 5h18v14H3z M3 9h18M8 5l-2 4m8-4-2 4m8-4-2 4',
 board:'M3 3h7v6H3zM14 15h7v6h-7zM10 6h5q3 0 3 3v2 M14 18H9q-3 0-3-3v-2',
 external:'M6 18 18 6M7 6h11v11',
 director:'M8 4H3v5m13-5h5v5M3 15v5h5m13-5v5h-5M10 8l6 4-6 4Z',
 layers:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
 copy:'M9 9h11v12H9zM15 6V3H4v12h2',
 save:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
 chevron:'m6 9 6 6 6-6', arrow:'M4 12h16m-7-7 7 7-7 7',
 pause:'M8 5v14m8-14v14',play:'M7 4v16l13-8z',
 down:'M12 4v16m-6-6 6 6 6-6',
 time:'M4 14a8 8 0 1 1 16 0 8 8 0 1 1-16 0M10 2h4M12 10v4l3 1',
 check:'m4 12 5 5L20 6'
}
const icon=name=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${glyph[name]}"/></svg>`
const local=(url,video=false)=>typeof url==='string'&&/^\/(?:[\w-]+\/)*[\w-]+\.[a-z0-9]+$/i.test(url)&&(video?/\.mp4$/i:/\.(?:jpe?g|png|webp|avif)$/i).test(url)?url:''
function examples(mode,draft){
 const items=scenes[mode].slice()
 const cover=local(draft.cover),clip=local(draft.clip,true)
 if(!cover&&!clip)return items
 const index=items.findIndex(item=>clip?item.clip===clip:item.cover===cover)
 const base=index<0?{title:'선택한 장면',tag:clip?'영상':'이미지',prompt:''}:items.splice(index,1)[0]
 return [{...base,cover:cover||base.cover,clip:clip||base.clip,prompt:draft.prompt?.trim()||base.prompt},...items]
}

export async function mountMedia(root,ctx,mode,draft={}){
 const {api,active,esc,transfer,toast,download,go,member}=ctx
 const video=mode==='video'
 draft=draft||{}
 const userId=member?.id
 const [models,initialWallet]=await Promise.all([catalog(api,mode),readWallet(api,userId)])
 let wallet=initialWallet
 if(!active())return
 const handoff=loginDraft(mode)
 const previous=lastResult(userId,mode)
 if(userId){
  const restored=handoff.take()
  if(restored&&!Object.keys(draft).length)draft=restored
 }
 const pending=pendingOperation(userId,mode)
 let job=pending.read(),timer=null,disposed=false
 const alive=()=>!disposed&&active()
 const choices=[...new Set(models.flatMap(m=>m.resolutions))]
 const initialModel=models.find(m=>m.id===draft.model)||models.find(m=>m.enabled)||models[0]
 if(!active())return
 const samples=examples(mode,draft)
 const ratios=['16:9','9:16','1:1','4:3','3:4','21:9']
 const chooser=(name,label,options,initial)=>`
  <div class="bm-choice" data-choice="${name}">
   <select name="${name}" aria-label="${label}" hidden>${options.map(({id,label})=>`<option value="${esc(id)}" ${id===initial?'selected':''}>${esc(label)}</option>`).join('')}</select>
   <button type="button" class="bm-picker" aria-haspopup="listbox" aria-expanded="false" aria-controls="bm-${name}-menu" ${options.length?'':'disabled'}>
    <span></span>${icon('chevron')}
   </button>
   <div hidden class="bm-popup" id="bm-${name}-menu" role="listbox" aria-label="${label}">
    <small>${label}</small>
    ${options.map(({label,size},i)=>`<button type="button" role="option" data-i="${i}">${esc(label)}${size?`<small>${esc(size)}</small>`:''}${icon('check')}</button>`).join('')}
   </div>
  </div>`
 root.innerHTML=`<section class="bm" aria-label="${video?'영상':'이미지'} 만들기">
  <div class="bm-screen" aria-hidden="true"></div>
  <div class="bm-top">
   <div class="bm-tabs" role="group" aria-label="제작 모드">
    <button type="button" data-mode="image" aria-pressed="${!video}">${icon('image')}이미지</button>
    <button type="button" data-mode="video" aria-pressed="${video}">${icon('video')}영상</button>
   </div>
   <nav aria-label="제작 도구">
    <a href="#director" aria-label="컷별로 연출하기">${icon('director')}<span>컷별로 연출하기</span>${icon('external')}</a>
    <a href="#board" aria-label="캔버스 열기">${icon('board')}<span>캔버스 열기</span>${icon('external')}</a>
   </nav>
  </div>
  <div class="bm-content">
   <section class="bm-show" aria-label="스타일 예시">
    <div class="bm-meta">
     <div class="bm-kicker"><span>스타일 예시</span><span data-tag></span></div>
     <h1 aria-live="polite"></h1>
     <button type="button" id="sample">이 프롬프트 사용${icon('down')}</button>
    </div>
    <div class="bm-reel" role="group" aria-label="예시 선택">
     <button type="button" class="bm-play" aria-label="일시 정지" hidden>${icon('pause')}</button>
     ${samples.map((s,i)=>`<button type="button" data-pick="${i}" aria-label="${esc(s.title)} 예시" title="${esc(s.title)}">${s.cover?`<img src="${esc(s.cover)}" alt="">`:`${icon('play')}<video src="${esc(s.clip)}#t=0.1" muted playsinline preload="auto" aria-hidden="true"></video>`}</button>`).join('')}
    </div>
   </section>
   <form id="generate">
    <div class="bm-prompt">
     <textarea required maxlength="5000" name="prompt" rows="2" aria-label="장면 설명" placeholder="${video?'어떤 움직임을 담을까요? 장면과 카메라의 움직임을 적어 주세요.':'인물과 배경, 빛의 방향까지 원하는 장면을 적어 주세요.'}"></textarea>
     <div class="bm-tools">
      <span class="bm-count"></span>
      <button type="button" aria-label="프롬프트 복사" title="프롬프트 복사" id="paste">${icon('copy')}</button>
      <button type="button" aria-label="설정 저장" title="설정 저장 · JSON" id="export">${icon('save')}</button>
     </div>
    </div>
    <div class="bm-bottom">
     <div class="bm-options">
      ${chooser('model','모델',models.map(m=>({...m,size:userId&&!m.enabled?'설정만':''})),initialModel.id)}
      ${chooser('resolution','해상도',choices.map(id=>({id,label:id})),draft.resolution||initialModel.resolutions[0])}
      ${chooser('ratio','화면비',ratios.map(id=>({id,label:id})),draft.ratio)}
      ${video?`<label class="bm-duration">${icon('time')}<input type="range" name="duration" aria-label="영상 길이" min="4" max="30" step="1" value="${Number(draft.duration)||6}"><output></output></label>`:''}
     </div>
     <div class="bm-send">
      <span id="price" role="status"></span><button type="button" class="bm-reload" hidden>새로고침</button>
      <button type="submit" disabled><span>생성</span>${icon('arrow')}</button>
     </div>
    </div>
    <div id="results" role="status" hidden></div>
   </form>
  </div>
 </section>`
 const page=root.querySelector('.bm'),find=s=>page.querySelector(s)
 const form=find('#generate'),fields=form.elements,prompt=fields.prompt
 const spec=()=>({...Object.fromEntries(new FormData(form)),duration:video?Number(fields.duration.value):1,generateAudio:video})
 const model=()=>models.find(m=>m.id===fields.model.value)
 const submit=find('[type=submit]'),reload=find('.bm-reload'),results=find('#results')
 submit.formNoValidate=!userId
 const count=()=>{find('.bm-count').textContent=prompt.value.length.toLocaleString('ko-KR')+' / '+prompt.maxLength.toLocaleString('ko-KR')}
 prompt.value=String(draft.prompt||'')
 let selected=0,busy=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
 const play=find('.bm-play'),screen=find('.bm-screen'),sample=find('#sample')
 for(const thumb of page.querySelectorAll('[data-pick] video')){
  const reveal=()=>{thumb.classList.add('bm-loaded');thumb.previousElementSibling.setAttribute('hidden','')}
  if(thumb.readyState>=2)reveal()
  else thumb.onloadeddata=reveal
 }
 const updatePlayer=()=>{
  const clip=screen.querySelector('video')
  play.hidden=!clip
  if(!clip)return
  play.setAttribute('aria-label',clip.paused?'예시 재생':'예시 일시 정지')
  play.innerHTML=icon(clip.paused?'play':'pause')
 }
 const resume=clip=>clip.play().catch(()=>{if(screen.contains(clip))updatePlayer()})
 function pick(i){
  const scene=samples[i]
  selected=i
  screen.querySelector('video')?.pause()
  screen.replaceChildren()
  find('[data-tag]').textContent=scene.tag
  find('h1').textContent=scene.title
  sample.hidden=!scene.prompt
  page.querySelectorAll('[data-pick]').forEach((btn,n)=>btn.setAttribute('aria-pressed',String(n===i)))
  const poster=()=>{
   const img=new Image()
   img.alt=''
   img.src=scene.cover||'/street.jpg'
   img.onerror=()=>{img.onerror=null;img.src='/street.jpg'}
   screen.replaceChildren(img)
   updatePlayer()
  }
  if(!scene.clip)return poster()
  const clip=document.createElement('video')
  clip.muted=true;clip.loop=true;
  if(scene.cover){
   clip.style.background='center/cover url("'+scene.cover+'")'
  }
  clip.playsInline=true
  if(scene.cover)clip.poster=scene.cover
  clip.onplay=clip.onpause=updatePlayer
  clip.onerror=()=>{if(screen.contains(clip))poster()}
  clip.src=scene.clip
  screen.append(clip)
  updatePlayer()
  if(!paused)resume(clip)
 }
 page.querySelectorAll('[data-pick]').forEach(btn=>{btn.onclick=()=>pick(Number(btn.dataset.pick))})
 play.onclick=()=>{
  const clip=screen.querySelector('video')
  if(!clip)return
  paused=!clip.paused
  if(paused)clip.pause()
  else resume(clip)
 }
 pick(0)
 page.addEventListener('pointerdown',e=>{
  for(const box of page.querySelectorAll('.bm-choice')){
   if(!box.contains(e.target)){
    box.querySelector('.bm-popup').hidden=true
    box.querySelector('.bm-picker').setAttribute('aria-expanded','false')
   }
  }
 })
 const controls=[]
 function refresh(){
  const selected=model()
  const allowedSizes=selected.resolutions
  const allowedRatios=selected.entry?.aspectRatios||ratios
  for(const [name,allowed] of [['resolution',allowedSizes],['ratio',allowedRatios]]){
   const select=fields[name]
   const choices=Array.from(select.options)
   const valid=choices.filter(o=>allowed.includes(o.value))
   if(valid.length&&!allowed.includes(select.value))select.value=valid[0].value
   for(const option of choices){
    option.disabled=valid.length>0&&!allowed.includes(option.value)
    find('[data-choice='+name+'] [data-i="'+option.index+'"]').hidden=option.disabled
   }
  }
  if(video){
   const seconds=Number(fields.duration.value)
   find('output').textContent=seconds+'초'
   fields.duration.setAttribute('aria-valuetext',seconds+'초')
  }
  prompt.maxLength=limits(selected.id).max
  count()
  for(const control of controls)control()
  const amount=quote(selected,spec())
  let message='',canSubmit=false
  if(!userId){message='로그인 후 생성할 수 있어요.';canSubmit=true}
  else if(!selected.entry||!amount){message='현재 이 모델은 설정 저장만 가능합니다.'}
  else if(!wallet)message='잔액을 확인할 수 없습니다.'
  else if(!wallet.pricingConfigured)message='지금은 설정 저장만 가능합니다.'
  else if(wallet.activeOperations.length>=4)message='진행 중인 작업이 4개입니다.'
  else if(wallet.availableCredits<amount)message=amount+' 크레딧 필요 · 잔액 '+wallet.availableCredits.toLocaleString('ko-KR')
  else{canSubmit=true;message=amount+' 크레딧 · 잔액 '+wallet.availableCredits.toLocaleString('ko-KR')}
  reload.hidden=!userId||!!job||!!busy||(!amount||!!wallet&&(!wallet.pricingConfigured||canSubmit))
  find('#price').textContent=message
  submit.querySelector('span').textContent=busy?'확인 중':job?'진행 중':userId?'생성':'로그인'
  submit.disabled=busy||!!job||!canSubmit
  return canSubmit?amount:null
 }
 for(const box of page.querySelectorAll('.bm-choice')){
  const select=box.querySelector('select'),trigger=box.querySelector('.bm-picker'),menu=box.querySelector('.bm-popup')
  const options=[...menu.querySelectorAll('[role=option]')]
  const label=select.getAttribute('aria-label')
  const close=()=>{menu.hidden=true;trigger.setAttribute('aria-expanded','false')}
  const open=()=>{
   menu.hidden=false;trigger.setAttribute('aria-expanded','true')
   menu.style.removeProperty('--bm-shift')
   const bounds=menu.getBoundingClientRect()
   menu.style.setProperty('--bm-shift',Math.min(0,innerWidth-12-bounds.right)+'px')
   options[select.selectedIndex]?.focus({preventScroll:true})
  }
  trigger.onclick=()=>menu.hidden?open():close()
  box.onfocusout=e=>{if(!box.contains(e.relatedTarget))close()}
  box.onkeydown=e=>{
   if(e.key==='Escape'){close();trigger.focus();e.preventDefault();return}
   if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return
   e.preventDefault()
   if(menu.hidden)return open()
   const visible=options.filter(option=>!option.hidden)
   const current=visible.indexOf(document.activeElement)
   const next=e.key==='Home'?0:e.key==='End'?visible.length-1:(current+(e.key==='ArrowDown'?1:-1)+visible.length)%visible.length
   visible[next]?.focus()
  }
  options.forEach((btn,n)=>{
   btn.onmousedown=e=>e.preventDefault()
   btn.onclick=()=>{select.selectedIndex=n;close();trigger.focus({preventScroll:true});refresh()}
  })
  controls.push(()=>{
   const current=select.options[select.selectedIndex]?.textContent||'모델 없음'
   const prefix=select.name==='model'?icon('layers'):select.name==='ratio'?`<i data-shape="${esc(select.value)}"></i>`:''
   trigger.querySelector('span').innerHTML=prefix+esc(current)
   trigger.setAttribute('aria-label',label+' · '+current)
   options.forEach((btn,n)=>{btn.setAttribute('aria-selected',String(n===select.selectedIndex))})
  })
 }
 form.oninput=e=>{
  if(e.target===prompt)count()
  else refresh()
 }
 form.onchange=refresh
 refresh()
 page.querySelectorAll('[data-mode]').forEach(btn=>{
  btn.onclick=()=>{
   if(btn.dataset.mode===mode||busy)return
   const current=spec()
   transfer({mode:btn.dataset.mode,prompt:current.prompt,ratio:current.ratio,duration:video?current.duration:draft.duration})
  }
 })
 sample.onclick=()=>{
  const value=samples[selected].prompt
  if(prompt.value.trim()&&prompt.value!==value&&!confirm('작성 중인 장면 설명을 예시로 바꿀까요?'))return
  prompt.value=value;refresh();prompt.focus()
 }
 find('#paste').onclick=async()=>{
  if(!prompt.value.trim()){prompt.focus();toast('복사할 장면 설명을 입력해 주세요.');return}
  try{await navigator.clipboard.writeText(prompt.value);toast('복사했습니다.')}
  catch{prompt.select();toast('선택한 문구를 복사해 주세요.')}
 }
 find('#export').onclick=()=>download(new Blob([JSON.stringify(spec(),null,2)],{type:'application/json'}),'scene.json')
 function report(message,{check=false,url,operationId}={}){
  results.hidden=false
  const note=document.createElement('span')
  note.textContent=message
  results.replaceChildren(note)
  if(operationId){
   const id=document.createElement('small')
   id.textContent='작업 번호 '+operationId
   results.append(id)
  }
  if(url){
   const result=document.createElement('a')
   result.rel='noopener noreferrer'
   result.target='_blank'
   result.referrerPolicy='no-referrer'
   result.href=url
   result.textContent=video?'영상 열기 ↗':'이미지 열기 ↗'
   results.append(result)
  }
  if(check){
   const retry=document.createElement('button')
   retry.type='button'
   retry.textContent='상태 확인'
   retry.onclick=()=>poll()
   results.append(retry)
  }
  const link=document.createElement('a')
  link.href='#credits'
  link.textContent='작업 내역'
  results.append(link)
 }
 function remember(next){
  job=next
  pending.save(next)
 }
 function schedule(seconds){
  clearTimeout(timer)
  if(!alive()||!job?.receipt)return
  const delay=Number.isFinite(seconds)?Math.max(2,Math.min(3600,Math.ceil(seconds))):8
  timer=setTimeout(()=>poll(),delay*1000)
 }
 async function poll(){
  if(!alive()||busy||!job)return
  clearTimeout(timer)
  busy=true
  refresh()
  try{
   if(!job.receipt){
    wallet=await readWallet(api,userId)
    if(!alive())return
    const operation=wallet?.activeOperations.find(item=>item?.operationId===job.operationId)
    if(!validReceipt(operation?.receipt)){
     report('접수 여부를 확인 중입니다. 같은 작업을 다시 보내지 마세요.',{check:true,operationId:job.operationId})
     return
    }
    remember({...job,receipt:operation.receipt})
   }
   const status=await api('/api/canvas/status?receipt='+encodeURIComponent(job.receipt))
   if(!alive())return
   if(!Array.isArray(status?.outputs))throw Error()
   if(status.state==='queued'||status.state==='running'){
    report(status.state==='running'?'생성 중입니다.':'생성 대기 중입니다.',{check:true})
    schedule(status.pollAfterSeconds)
    return
   }
   const url=safeResult(status,mode)
   if(status.state!=='failed'&&!url)throw Error()
   const operationId=job.operationId
   if(url)previous.save(job.receipt)
   remember(null)
   report(url?'생성이 완료됐습니다. 원본을 저장해 주세요.':'생성이 완료되지 않았습니다. 크레딧 내역을 확인해 주세요.',{url,operationId:url?null:operationId})
   wallet=await readWallet(api,userId)
  }catch{
   if(alive()&&job)report('작업 상태를 확인하지 못했습니다. 재접수 없이 다시 조회할 수 있습니다.',{check:true,operationId:job.operationId})
  }finally{busy=false;if(alive())refresh()}
 }
 reload.onclick=async()=>{
  if(busy)return
  busy=true;refresh()
  wallet=await readWallet(api,userId)
  busy=false
  if(alive())refresh()
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  if(busy||job||!alive())return
  if(!userId){
   if(!handoff.save(spec())&&prompt.value.trim()&&!confirm('이 탭에 초안을 저장할 수 없습니다. 작성한 내용 없이 로그인 화면으로 이동할까요?'))return
   go('login')
   return
  }
  const settings=spec()
  const {min,max}=limits(settings.model)
  if(settings.prompt.trim().length<min||settings.prompt.length>max){
   prompt.focus()
   toast('장면 설명을 '+min+'~'+max.toLocaleString('ko-KR')+'자로 입력해 주세요.')
   return
  }
  const cost=refresh()
  if(!cost)return
  busy=true;refresh()
  let submitted=false
  try{
   // Revalidate the authenticated account, tariff, balance and queue before confirmation.
   const [freshModels,freshWallet]=await Promise.all([catalog(api,mode),readWallet(api,userId)])
   if(!alive())return
   wallet=freshWallet
   const current=freshModels.find(m=>m.id===settings.model)
   if(JSON.stringify(spec())!==JSON.stringify(settings)){toast('설정이 바뀌었습니다. 다시 확인해 주세요.');return}
   if(quote(current,settings)!==cost||refresh()!==cost){
    toast('생성 조건을 다시 확인해 주세요. 요청은 보내지 않았습니다.')
    return
   }
   const operationId=crypto.randomUUID()
   const body=payload(settings,operationId)
   if(new TextEncoder().encode(JSON.stringify(body)).length>60000){
    toast('장면 설명이 요청 용량을 넘었습니다. 문장을 조금 줄여 주세요.')
    return
   }
   const summary=[current.label,settings.resolution,settings.ratio]
   if(video)summary.push(settings.duration+'초','오디오 포함')
   if(!confirm(summary.join(' · ')+'\n'+cost+' 크레딧을 예약하고 생성할까요?\n사용 가능 '+wallet.availableCredits.toLocaleString('ko-KR')+' 크레딧'))return
   if(!alive())return
   remember({operationId,receipt:null})
   report('접수 중입니다. 같은 작업을 다시 보내지 마세요.')
   submitted=true
   const accepted=await api('/api/canvas/generate','POST',body)
   if(!validReceipt(accepted?.receipt))throw Error()
   remember({operationId,receipt:accepted.receipt})
   if(!alive())return
   const reserved=accepted.reservedCredits
   const note=Number.isSafeInteger(reserved)&&reserved>0?' · '+reserved.toLocaleString('ko-KR')+' 크레딧 예약':''
   report('작업을 접수했습니다'+note,{check:true})
   wallet=await readWallet(api,userId)
   schedule(accepted.pollAfterSeconds)
  }catch(error){
   if(!submitted){if(alive())toast('생성 요청을 준비하지 못했습니다.');return}
   // Match the server's distinction between a resolved rejection and an uncertain, potentially billable submission.
   const providerRefused=error?.code==='provider_rejected'&&error.status>=400&&error.status<500&&![408,409,425].includes(error.status)
   const rejected=providerRefused||['invalid_input','queue_full','insufficient_credits','sign_in_required','generation_disabled','pricing_not_ready','quote_unavailable','forbidden','config_missing','provider_contract_pending'].includes(error?.code)
   if(rejected)remember(null)
   if(!alive())return
   if(rejected)report(error.message||'생성 요청을 처리할 수 없습니다.')
   else report('접수 여부를 확인하지 못했습니다. 자동으로 재전송하지 않습니다.',{check:true,operationId:job.operationId})
   wallet=await readWallet(api,userId)
  }finally{
   busy=false
   if(alive())refresh()
  }
 }
 function offerLastResult(){
  if(!previous.read())return
  const button=document.createElement('button')
  button.type='button'
  button.textContent='최근 생성 결과 다시 보기'
  button.onclick=async()=>{
   if(busy||job||!alive())return
   const receipt=previous.read()
   if(!receipt){results.hidden=true;toast('저장된 작업 확인 정보가 만료됐습니다.');return}
   busy=true;button.disabled=true;refresh()
   try{
    const status=await api('/api/canvas/status?receipt='+encodeURIComponent(receipt))
    if(!alive())return
    const url=safeResult(status,mode)
    if(url)report('최근 생성 결과입니다.',{url})
    else toast('결과 파일을 불러오지 못했습니다.')
   }catch(error){
    if(!alive())return
    if([400,401,403,410].includes(error?.status)||error?.code==='receipt_expired'){
     previous.clear()
     results.hidden=true
     toast('작업 확인 기간이나 로그인 계정을 확인해 주세요.')
    }else toast('결과를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.')
   }finally{busy=false;if(alive()){button.disabled=false;refresh()}}
  }
  results.hidden=false
  results.replaceChildren(button)
 }
 if(job){
  report('이전에 접수한 작업을 조회합니다.',{check:true})
  void poll()
 }else offerLastResult()
 return ()=>{
  if(!userId&&location.hash==='#login')handoff.save(spec())
  disposed=true
  clearTimeout(timer)
  screen.querySelector('video')?.pause()
 }
}
