// Local, silent portrait ads. Video frames use an integer clock, independent of
// wall time, display refresh rate and the preview's playback state.
const adfilm14=(()=>{
 const W=720,H=1280,FPS=24,frames=360,cuts=[0,72,156,240,360],letters='AB'
 const clean=s=>dxClean(s).normalize('NFC').replace(/\s+/g,' ')
 const green='#d6ff63',paper='#fffefa',dark='#101216'
 function get(x){
  const f=x?.film14, pair=a=>Array.isArray(a)&&a.length===2&&a.every(s=>typeof s==='string'&&s.length<=200)
  return f&&f.duration===15&&f.width===W&&f.height===H&&['A','B'].includes(f.variant)&&pair(f.hooks)&&pair(f.facts)&&typeof f.cta==='string'&&f.cta.length<=200&&typeof f.src==='string'&&f.src.length<=16000032&&f.src.startsWith('data:video/mp4;base64,')&&dxVideo(f.src)?f:null
 }
 const filename=(x,f)=>'BOTTOPIA-'+(x.isExample?'SAMPLE-':'')+'15s-'+f.variant+'-720x1280.mp4'
 function download(x){
  const f=get(x);if(!f)return
  const a=document.createElement('a');a.href=f.src;a.download=filename(x,f);document.body.append(a);a.click();a.remove()
 }

 // Single-track ISO BMFF, baseline AVC, no B-frames or audio. Samples are
 // length-prefixed by WebCodecs. Put the movie header before the media for seeks.
 function movie(config,samples){
  const ascii=s=>new TextEncoder().encode(s)
  const u16=(...v)=>new Uint8Array(v.flatMap(n=>[n>>>8,n]))
  const u32=(...v)=>new Uint8Array(v.flatMap(n=>[n>>>24,n>>>16,n>>>8,n]))
  const blank=n=>new Uint8Array(n)
  function box(name,...parts){
   const out=blank(8+parts.reduce((size,a)=>size+a.length,0))
   out.set(u32(out.length));out.set(ascii(name),4)
   let i=8;for(const a of parts){out.set(a,i);i+=a.length}
   return out
  }
  const full=(name,...p)=>box(name,u32(0),...p)
  const matrix=u32(65536,0,0,0,65536,0,0,0,1073741824),time=u32(0,0,FPS*1000,frames*1000)
  const ftyp=box('ftyp',ascii('isom'),u32(512),ascii('isomiso2avc1mp41'))
  const mvhd=full('mvhd',time,u32(65536),u16(256),blank(10),matrix,blank(24),u32(2))
  const tkhd=box('tkhd',u32(7,0,0,1,0,frames*1000),blank(16),matrix,u32(W*65536,H*65536))
  const mdhd=full('mdhd',time,u16(0x55c4,0))
  const hdlr=full('hdlr',u32(0),ascii('vide'),blank(12),ascii('VideoHandler\0'))
  const vmhd=box('vmhd',u32(1),blank(8))
  const dinf=box('dinf',full('dref',u32(1),box('url ',u32(1))))
  const avc1=box('avc1',blank(6),u16(1),blank(16),u16(W,H),u32(0x480000,0x480000,0),u16(1),blank(32),u16(24,65535),box('avcC',config))
  const sizes=samples.map(s=>s.bytes.length)
  const keys=samples.flatMap((s,i)=>s.key?[i+1]:[])
  function header(offset){
   const stbl=box('stbl',full('stsd',u32(1),avc1),full('stts',u32(1,frames,1000)),
    full('stss',u32(keys.length,...keys)),full('stsc',u32(1,1,frames,1)),full('stsz',u32(0,frames,...sizes)),full('stco',u32(1,offset)))
   return box('moov',mvhd,box('trak',tkhd,box('mdia',mdhd,hdlr,box('minf',vmhd,dinf,stbl))))
  }
  const moov=header(ftyp.length+header(0).length+8)
  return new Blob([ftyp,moov,u32(8+sizes.reduce((a,b)=>a+b)),ascii('mdat'),...samples.map(s=>s.bytes)],{type:'video/mp4'})
 }
 const unsupported=()=>t('이 환경에서는 H.264를 저장할 수 없습니다. 최신 Chrome에서 이 파일을 열어 주세요.','H.264 export is unavailable here. Open this file in a current version of Chrome.')
 const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i])
 const pause=ms=>new Promise(ok=>setTimeout(ok,ms))
 async function encode(draw,signal,progress,cache,key){
  if(!window.VideoFrame||!window.VideoEncoder)throw Error('codec')
  const config={codec:'avc1.42001f',width:W,height:H,bitrate:3600000,framerate:FPS,latencyMode:'realtime',avc:{format:'avc'}}
  if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('codec')
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H
  const ctx=canvas.getContext('2d',{alpha:false})
  const tick=n=>Math.round(n*1e6/FPS)
  // A fresh encoder at the 3s boundary keeps compression history from the
  // opening out of the common body. Reuse that same body for the other hook.
  async function part(start,end){
   let failure=null,description=null
   const samples=[]
   const encoder=new VideoEncoder({
    output(chunk,meta){
     if(meta?.decoderConfig?.description){
      const d=new Uint8Array(meta.decoderConfig.description)
      if(description&&!equal(description,d))failure=Error('config')
      description=d
     }
     if(chunk.timestamp!==tick(samples.length))failure=Error('timing')
     const bytes=new Uint8Array(chunk.byteLength);chunk.copyTo(bytes)
     samples.push({bytes,key:chunk.type==='key'})
    },error:e=>{failure=e}
   })
   function close(){if(encoder.state!=='closed')encoder.close()}
   signal.addEventListener('abort',close,{once:true})
   try{
    encoder.configure(config)
    for(let i=start;i<end;i++){
     if(i%6===0){progress(i);await pause(0)}
     while(encoder.encodeQueueSize>5&&!failure&&!signal.aborted)await pause(4)
     signal.throwIfAborted()
     if(failure)throw failure
     draw(ctx,i)
     const t=tick(i-start)
     const frame=new VideoFrame(canvas,{timestamp:t,duration:tick(i-start+1)-t})
     try{encoder.encode(frame,{keyFrame:cuts.includes(i)})}finally{frame.close()}
    }
    await encoder.flush()
    if(failure||!description||samples.length!==end-start||!samples[0]?.key)throw failure||Error('frames')
    return {description,samples}
   }finally{signal.removeEventListener('abort',close);close()}
  }
  try{
   const intro=await part(0,cuts[1])
   signal.throwIfAborted()
   const body=cache.key===key?cache.body:await part(cuts[1],frames)
   if(!equal(intro.description,body.description))throw Error('config')
   Object.assign(cache,{key,body})
   progress(frames)
   const blob=movie(intro.description,[...intro.samples,...body.samples])
   if(blob.size>12000000)throw Error('size')
   return blob
  }finally{canvas.width=1}
 }

 // Check glyph bounds, including overhangs, before painting. Don't crop, add
 // ellipses or rewrite time/price conditions to fit. Only break between words.
 const family='Pretendard, sans-serif'
 function lettering(ctx,text,{size,min=48,width=604,lines=2,force=false}){
  if(!text)return null
  const words=text.split(' ')
  for(let px=size;px>=min;px-=2){
   const font='790 '+px+'px '+family,spacing=-.035*px+'px'
   ctx.font=font;ctx.letterSpacing=spacing;ctx.textAlign='left';ctx.textBaseline='alphabetic'
   const measure=value=>{
    const m=ctx.measureText(value)
    const {actualBoundingBoxLeft:l,actualBoundingBoxRight:r,actualBoundingBoxAscent:a,actualBoundingBoxDescent:d}=m
    return {value,l,r,a,d,w:r+l}
   }
   const fits=r=>r.w>0&&r.w<=width&&r.a+r.d<=px*1.12
   const one=measure(text)
   let best=null,score=Infinity
   if(lines>1&&(!fits(one)||force)){
    for(let i=1;i<words.length;i++){
     const a=measure(words.slice(0,i).join(' ')),b=measure(words.slice(i).join(' '))
     const diff=Math.abs(a.w-b.w)
     if(fits(a)&&fits(b)&&diff<score){best=[a,b];score=diff}
    }
   }
   if(!best&&fits(one))best=[one]
   if(best)return {font,spacing,px,rows:best}
  }
  return null
 }
 const normalize=d=>({brand:clean(d.brand),hooks:d.hooks.map(clean),facts:d.facts.map(clean),cta:clean(d.cta),variant:d.variant,framing:d.framing})
 function compose(ctx,d,sample){
  return [
   lettering(ctx,d.brand,{size:40,min:30,width:sample?436:604,lines:1}),
   ...d.hooks.map(v=>lettering(ctx,v,{size:72,min:56,force:true})),
   ...d.facts.map(v=>lettering(ctx,v,{size:68,min:48})),
   lettering(ctx,d.cta,{size:52,min:40,lines:1}),
   sample&&lettering(ctx,t('예시','SAMPLE'),{size:30,min:26,width:175,lines:1})
  ]
 }
 function print(ctx,block,y,ink=paper,align='left',accent=''){
  if(!block)return
  const {font,spacing,px,rows}=block
  ctx.font=font;ctx.letterSpacing=spacing;ctx.textAlign='left';ctx.textBaseline='alphabetic'
  rows.forEach((r,i)=>{
   ctx.fillStyle=i&&accent?accent:ink
   const x=(align==='left'?54:align==='right'?666-r.w:(W-r.w)/2)+r.l
   ctx.fillText(r.value,x,y+(r.a-r.d)/2+(i-(rows.length-1)/2)*1.18*px)
  })
 }
 const segment=i=>i<cuts[1]?0:i<cuts[2]?1:i<cuts[3]?2:3
 const shades=['#553823','#39342e','#655b83','#33382d','#58402c','#54301e','#1b4035','#51271f','#4f2f36']
 function artwork(img,x){
  const background=document.createElement('canvas')
  background.width=W;background.height=H
  const bg=background.getContext('2d',{alpha:false}),sw=img.naturalWidth,sh=img.naturalHeight
  const portrait=sw/sh<.85,face=x.isExample&&[0,1,3].includes(x.template)
  const cover=Math.max(W/sw,H/sh),contain=Math.min(W/sw,H/sh)
  bg.fillStyle=shades[x.template]||dark;bg.fillRect(0,0,W,H)
  bg.filter='blur(44px)'
  bg.drawImage(img,(W-sw*cover*1.3)/2,(H-sh*cover*1.3)/2,sw*cover*1.3,sh*cover*1.3)
  bg.filter='none';bg.fillStyle='#0b0e1278';bg.fillRect(0,0,W,H)
  function render(d,blocks){
   const [brand,hookA,hookB,first,second,cta,sample]=blocks
   const fit=d.framing==='fit',focus=[.5,.5]
   if(d.framing==='left')focus[0]=.15
   if(d.framing==='right')focus[0]=.85
   if(d.framing==='top')focus[1]=.12
   if(d.framing==='bottom')focus[1]=.88
   return (c,i)=>{
    const cut=segment(i),start=cuts[cut],u=(i-start)/(cuts[cut+1]-start)
    const enter=1-(1-Math.min(1,(i-start)/12))**3
    const box=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
    function shade(y1,y2,opacity){
     const g=c.createLinearGradient(0,y1,0,y2)
     g.addColorStop(0,'rgba(7,9,12,'+opacity+')');g.addColorStop(1,'rgba(7,9,12,0)')
     box(g,0,0,W,H)
    }
    function photo(y,h,z,dx,dy){
     const base=fit?Math.min(contain,W/sw,h/sh):Math.max(W/sw,h/sh)
     const scale=base*(1+(z-1)*(base>1 ? .23 : 1)),w=sw*scale,b=sh*scale
     const at=(f,o)=>Math.min(1,Math.max(0,f+o))
     const left=(W-w)*(w<=W ? .5 : at(focus[0],dx))
     const top=y+(h-b)*(b<=h ? .5 : at(focus[1],dy))
     c.save();c.beginPath();c.rect(0,y,W,h);c.clip()
     if(x.template===2&&x.isExample)box('#dfdcec',0,y,W,h)
     c.drawImage(img,left,top,w,b);c.restore()
    }
    c.imageSmoothingQuality='high';c.drawImage(background,0,0)
    if(cut===0){
     // Reveal the subject immediately. Keep faces clear in the portrait examples.
     photo(fit&&!portrait?414:0,fit&&!portrait?698:H,1+.12*u,-.05*u,0)
     shade(face?228:413,face?346:600,.75)
     if(face)shade(610,466,.7)
     const hook=d.variant==='A'?hookA:hookB
     print(c,hook,(face?688:340)+8*(1-enter),paper,'left',green)
    }else if(cut===1){
     // The product remains lit below the caption. A local scrim protects
     // only the text, even on a bright white uploaded background.
     if(fit&&!portrait)photo(70,654,1.23-.16*u,.38*(u-.5),-.04)
     else photo(0,H,1.17-.12*u,.37*(u-.5),-.04)
     shade(228,332,.73)
     const center=714+10*(1-enter),depth=first?.rows.length===2?90:55
     const grad=c.createLinearGradient(0,center-depth-126,0,center+depth+126)
     grad.addColorStop(0,'#090b0d00');grad.addColorStop(.25,'#090b0dc4')
     grad.addColorStop(.75,'#090b0dc4');grad.addColorStop(1,'#090b0d00')
     box(grad,0,0,W,H)
     box(green,54,center-depth-11,42+88*enter,6)
     print(c,first,center)
    }else if(cut===2){
     box(dark,0,0,W,H)
     const edge=462-26*enter
     if(fit)c.drawImage(background,0,edge,W,H-edge,0,edge,W,H-edge)
     photo(edge,H-edge,1+.1*u,.1-.14*u,-.18)
     box(green,0,edge-5,W,5)
     print(c,second,338+8*(1-enter),green)
    }else{
     // Lift the hero above the fixed CTA, leaving the lower app chrome
     // area free of all copy. No imitation button or clickable affordance.
     if(fit&&!portrait)photo(18,682,1.16-.16*u,.1*u,0)
     else {
      const lift=face?34:198
      photo(-lift,H,1.14-.13*u,0,.07*u)
      shade(H-lift,H-lift-160,.4)
     }
     shade(234,393,.8)
     box(dark,0,700,W,100)
     print(c,cta,750,green,'center')
    }
    print(c,brand,211)
    print(c,sample,210,'#eceef1','right')
   }
  }
  return {render,low:mode=>(mode==='fit'?contain:cover)>1}
 }
 function fields(session){
  const x=session.x,chosen='ABC'.indexOf(x.design)
  // Sample-only prompts describe the existing nine fixtures. A user's
  // own photo never inherits sample claims from an inferred industry.
  const example=x.isExample&&x.sample>=0&&session.explicitSample
  const confirmed=k=>session.retained.has(k)?'':x[k]
  const product=example||session.customProduct||session.explicitSample?confirmed('sector'):''
  const brand=confirmed('store'),area=confirmed('region')
  const prompts=t(
   [['언제 시간이 되세요?','예약을 고민 중이세요?'],['오늘 어디로 갈까요?','잠깐 들러 볼까요?'],['어떤 걸 찾으세요?','가까이 살펴볼까요?']],
   [['When works for you?','Ready to book?'],['Where to today?','Stop by for a visit?'],['What are you looking for?','Take a closer look?']])[x.goal]||['','']
  if(/라테|라떼|커피|latte|coffee/i.test(product))prompts[0]=t('오늘 뭐 마실까요?','What are you sipping today?')
  const first=example||session.customLines.has(chosen)?x.lines[chosen]:product?prompts[0]:''
  const alternate=example?x.lines[chosen===0?2:0]:product?(first===prompts[1]?prompts[0]:prompts[1]):''
  const details=t(
   ['산책복, 매장에서 입어 봐요','평일 오후 헤어 커트','아침을 여는 한 방울','햇살 아래 프로필 사진','점심 뒤 시원한 라테 한 잔','버터 향이 나는 아침','첫 1km를 함께 달려요','포크에 감기는 파스타','계절을 담은 꽃다발'],
   ['Try on a jacket in store','Weekday afternoon haircuts','One drop to start your day','Portraits in the sunlight','A cool latte after lunch','Buttery layers for breakfast','Run your first kilometer with us','A forkful of pasta','A bouquet for the season'])
  const detail=example&&!session.customProduct&&chosen===1?details[x.template]:product
  return {brand,hooks:[first,alternate],variant:'A',facts:[detail,area],cta:t(['예약 문의하기','매장에 들러 보세요','상품 보러 가기'],['Ask about bookings','Visit the shop','View product'])[x.goal]||'',framing:'fit'}
 }
 function actionState(x){
  const b=$('[data-a="p12:film"]')
  if(b)b.dataset.saved=x.film14?'true':'false'
 }
 function reset(session,clear=false){
  delete session.x.film14
  if(clear)delete session.filmCache
  actionState(session.x)
 }
 function open(session){
  const x=session.x
  const base=fields(session),previous=session.filmBase
  const d=session.filmDraft??=structuredClone(base)
  // Refresh only defaults. Preserve manual line edits when returning from
  // the creative form, even if one of the underlying plan fields changed.
  if(previous){
   for(const k of ['brand','cta'])if(d[k]===previous[k])d[k]=base[k]
   for(const k of ['hooks','facts'])for(const i of [0,1])if(d[k][i]===previous[k][i])d[k][i]=base[k][i]
  }
  session.filmBase=base
  const formats=t(['사진 전체','중앙 확대','왼쪽 중심','오른쪽 중심','위쪽 중심','아래쪽 중심'],['Fit photo','Fill center','Focus left','Focus right','Focus top','Focus bottom'])
  const labels=t(['상호','첫 문구 A','첫 문구 B','상품·특징','지역·조건','행동 유도 문구'],['Brand','Opening A','Opening B','Product detail','Area or detail','Call to action'])
  const placeholders=t(['가게 이름','눈길을 끌 한 문장','다른 시작 문구','상품이나 특징 한 가지','위치 또는 정확한 조건','다음에 할 일'],['Your brand','A short opening','Another opening','One product detail','Location or exact terms','Next action'])
  const stamps=['','A','B','3–6.5','6.5–10','10–15']
  const values=[d.brand,...d.hooks,...d.facts,d.cta]
  function row(i){
   return '<div class="f14-field">'+(i===0?'<label for="f14-0">'+labels[i]+'</label>':'<button type="button" data-shot="'+i+'" aria-label="'+labels[i]+' '+stamps[i]+'">'+stamps[i]+'</button>')+
    '<input type="text" id="f14-'+i+'" data-line="'+i+'" aria-label="'+labels[i]+'" placeholder="'+placeholders[i]+'" value="'+esc(values[i])+'" maxlength="100" autocomplete="off" spellcheck="false"></div>'
  }
  modal(t('15초 광고 영상','15-second ad')+'<small>9:16　720 × 1280　'+t('무음','Silent')+'</small>',
   `<div class="adfilm14">
    <div class="f14-stage">
     <div class="f14-frame"><canvas width="720" height="1280" role="img"></canvas><div hidden class="f14-guide"></div></div>
     <div class="f14-settings">
      <label><span>${t('사진 구도','Framing')}</span><select id="f14-fit" aria-label="${t('사진 구도','Framing')}">${opts(['fit','center','left','right','top','bottom'].map((v,i)=>[v,formats[i]]),d.framing)}</select></label>
      <label><input type="checkbox" id="f14-safe">${t('안전 영역','Safe area')}</label>
      <small id="f14-detail"></small>
     </div>
     <div class="f14-transport">
      <button type="button" id="f14-play"></button>
      <input type="range" id="f14-seek" min="0" max="359" step="1" value="0" aria-label="${t('영상 위치','Playhead')}">
      <span id="f14-clock"></span>
     </div>
    </div>
    <div class="f14-copy">
     ${row(0)}
     <h3>${t('첫 3초','First 3 seconds')}<span>${t('A 또는 B를 골라 비교하세요','Select A or B to compare')}</span></h3>
     ${row(1)}${row(2)}
     <h3>${t('공통 장면','Shared scenes')}<span>${t('3초부터 두 영상이 같습니다','Identical after 3 seconds')}</span></h3>
     ${row(3)}${row(4)}${row(5)}
     <p>${t('한 장면에 한 가지 정보만 담으세요. 날짜와 조건은 원문대로 확인하세요.','Use one detail per scene. Check dates and terms against the source.')}</p>
     <div class="f14-result" role="status" aria-live="polite"></div>
     <div class="f14-actions"><progress max="360" value="0" hidden></progress><button type="button" id="f14-cancel" hidden>${t('취소','Cancel')}</button><button type="button" id="f14-download" class="p12-primary"></button></div>
    </div>
   </div>`,'f14-dialog')
  const root=$('.adfilm14'),q=s=>$(s,root),all=s=>$$(s,root)
  const canvas=q('canvas'),ctx=canvas.getContext('2d',{alpha:false})
  const controls={play:q('#f14-play'),seek:q('#f14-seek'),save:q('#f14-download'),status:q('.f14-result'),progress:q('progress'),cancel:q('#f14-cancel')}
  const inputs=all('[data-line]'),shots=all('[data-shot]'),cache=session.filmCache??={}
  let anim=0,frame=0,art=null,draw=null,blocks=null,active=null,stamp=0,prevented=false
  const live=()=>root.isConnected&&pop.open
  const running=()=>anim!==0
  const main=()=>d.variant==='A'?1:2
  function note(text='',error=false){
   controls.status.textContent=text||(prevented?unsupported():'');controls.status.dataset.error=String(error||prevented)
  }
  function display(i){
   frame=Math.max(0,Math.min(frames-1,i))
   const shot=segment(frame),time=frame===frames-1?15:frame/FPS
   const current=shot?shot+2:main()
   if(draw)draw(ctx,frame)
   if(root.dataset.current!==String(current)){
    root.dataset.current=String(current)
    shots.forEach(b=>{
     const k=Number(b.dataset.shot)
     if(k<3)b.setAttribute('aria-pressed',String(k===main()))
     b.parentElement.dataset.active=String(k===current)
     if(k===current)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')
    })
   }
   canvas.setAttribute('aria-label',[d.brand,clean(inputs[current].value)].filter(Boolean).join(' · '))
   controls.seek.value=String(frame)
   const txt=time.toFixed(1)+' / 15s'
   q('#f14-clock').textContent=txt;controls.seek.setAttribute('aria-valuetext',txt)
  }
  function refresh(){
   if(art){
    const hint=[x.isExample?t('예시 사진','Sample photo'):'',session.retained.has('industry')?t('가게 정보에서 업종 확인','Check industry in business details'):'',art.low(d.framing)?t('저해상도 · 확대 최소화','Low resolution · reduced zoom'):''].filter(Boolean)
    q('#f14-detail').textContent=hint.join(' · ')
    const n=normalize(d)
    blocks=compose(ctx,n,x.isExample);draw=art.render(n,blocks)
    inputs.forEach((input,i)=>{
     const bad=!blocks[i]&&(i!==3-main()||!!clean(input.value))
     input.setAttribute('aria-invalid',String(bad))
     if(bad)input.setAttribute('aria-describedby','f14-validation');else input.removeAttribute('aria-describedby')
    })
   }
   controls.save.innerHTML=ico('Download',18)+t(d.variant+'안 MP4 저장','Save '+d.variant+' as MP4')
   display(frame)
  }
  function stop(){
   cancelAnimationFrame(anim);anim=0
   controls.play.innerHTML=ico('Play',18);controls.play.setAttribute('aria-label',t('재생','Play'))
  }
  function advance(now){
   if(!live())return stop()
   const n=Math.floor((now-stamp)*FPS/1000)
   if(n>frame)display(n)
   if(n>=frames)return stop()
   anim=requestAnimationFrame(advance)
  }
  controls.play.onclick=()=>{
   if(running())return stop()
   if(frame===frames-1)display(0)
   controls.play.innerHTML=ico('Pause',18);controls.play.setAttribute('aria-label',t('일시 정지','Pause'))
   stamp=performance.now()-frame/FPS*1000;anim=requestAnimationFrame(advance)
  }
  controls.seek.oninput=()=>{stop();display(+controls.seek.value)}
  q('#f14-safe').onchange=e=>{q('.f14-guide').hidden=!e.target.checked}
  function markEdit(){
   if(x.film14){
    const a=x.film14,b=normalize(d),k=letters.indexOf(a.variant)
    if(a.brand!==b.brand||a.cta!==b.cta||a.hooks[k]!==b.hooks[k]||a.facts.some((v,i)=>v!==b.facts[i])||a.framing!==b.framing){
     delete x.film14;actionState(x)
    }
   }
  }
  function check(i){
   if(blocks&&!blocks[i]){
    const help=clean(inputs[i].value)?t('문구가 길어요. 뜻과 조건을 유지해 줄여 주세요.','Too long. Shorten this line without changing the terms.'):t('문구를 입력해 주세요.','Enter the text for this scene.')
    note(labels[i]+' · '+help,true)
   }
  }
  function seek(i){
   stop();note()
   if(i===1||i===2)d.variant=letters[i-1]
   frame=i<3?0:cuts[i-2]
   refresh();check(i)
  }
  shots.forEach(b=>{b.onclick=()=>seek(+b.dataset.shot)})
  inputs.forEach((input,i)=>{
   input.onfocus=()=>seek(i)
   input.oninput=()=>{
    const v=input.value
    if(i===0)d.brand=v
    else if(i<3)d.hooks[i-1]=v
    else if(i<5)d.facts[i-3]=v
    else d.cta=v
    markEdit();seek(i)
   }
  })
  q('#f14-fit').onchange=e=>{d.framing=e.target.value;markEdit();stop();refresh();note()}
  function lock(busy){
   for(const el of all('button,select,input'))el.disabled=busy
   controls.save.disabled=busy||!art||prevented
   controls.play.disabled=!art||busy
   controls.cancel.disabled=false
   controls.save.hidden=busy
   controls.cancel.hidden=controls.progress.hidden=!busy
   if(busy){controls.progress.value=0;controls.cancel.focus({preventScroll:true})}
  }
  controls.status.id='f14-validation'
  controls.cancel.onclick=()=>active?.abort()
  controls.save.onclick=async()=>{
   if(!art||active||!live())return
   stop();refresh()
   for(const i of [0,main(),3,4,5])if(!blocks[i]){
    inputs[i].focus();seek(i);inputs[i].scrollIntoView({block:'center'});return
   }
   const source=normalize(d)
   const key=JSON.stringify([source.brand,source.facts,source.cta,source.framing])
   const ctrl=new AbortController()
   active=ctrl
   lock(true)
   let timedOut=false
   const timer=setTimeout(()=>{timedOut=true;ctrl.abort()},90000)
   try{
    const blob=await encode(draw,ctrl.signal,n=>{
     if(!live()){ctrl.abort();return}
     controls.progress.value=n
     note(t('영상 만드는 중','Encoding video')+' · '+Math.floor(n/frames*100)+'%')
    },cache,key)
    ctrl.signal.throwIfAborted()
    const src=await dxData(blob)
    if(!live()||ctrl.signal.aborted)return
    const f={...source,width:W,height:H,duration:15,src}
    saveFile(blob,filename(x,f))
    x.film14=f;actionState(x)
    note(t(source.variant+'안 다운로드를 시작했습니다. 마지막으로 저장한 영상이 계획에 포함됩니다.','Download started for '+source.variant+'. The plan keeps the last exported film.'))
   }catch(e){
    if(!live())return
    if(timedOut)note(t('저장 시간이 초과되었습니다. 다시 시도해 주세요.','Export timed out. Try again.'),true)
    else if(ctrl.signal.aborted)note(t('영상 저장을 취소했습니다.','Export cancelled.'))
    else if(e.message==='codec'||e.name==='NotSupportedError')note(unsupported(),true)
    else note(t('영상 저장에 실패했습니다. 다시 시도하거나 Chrome에서 열어 주세요.','Could not save the video. Retry or open this file in Chrome.'),true)
   }finally{
    clearTimeout(timer);active=null
    if(live()){lock(false);controls.save.focus({preventScroll:true})}
   }
  }
  pop.addEventListener('close',function cleanup(){
   if(live())return
   pop.removeEventListener('close',cleanup)
   stop();active?.abort();canvas.width=1
  })
  stop();refresh();lock(false)
  const img=new Image()
  img.src=x.photo||[raw.walk,raw[123],raw.pack,raw[55],raw.cafe,raw.bread,raw.run,raw.pasta,raw.flowers][x.template]
  Promise.all([img.decode(),document.fonts.load('790 72px Pretendard')]).then(()=>{
   if(!live())return
   art=artwork(img,x)
   refresh()
   if(!window.VideoEncoder||!window.VideoFrame){prevented=true;note(unsupported(),true)}
   lock(false)
  }).catch(()=>{if(live())note(t('영상용 사진을 열 수 없습니다. 다른 사진을 선택하세요.','Could not read the photo. Please select another.'),true)})
 }
 return {open,get,reset,download,actionState}
})()
