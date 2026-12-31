let cfKind='all',pausePreview=false,previewTimer=0,previewCursor=null;
const creativePool=(local=true)=>[...(local?personal:[]),...catalogue.filter(a=>a.kind!=='ad'),...catalogue.filter(a=>a.kind==='ad')];
const cfIDs=['111','16','110','sky','166','55','night','90','27','31','11','4'];
function creativeRail(){
 const board=$('#cf-cards');if(!board)return;
 $('#cf-tabs').innerHTML=[['all',t('전체','All')],['image',t('이미지','Image')],['video',t('영상','Video')]].map(([id,k])=>btn('make6:rail-'+id,k,'bt-tab','','aria-pressed="'+(cfKind===id)+'"')).join('');
 const items=(cfKind==='all'?['111','16','110','sky','166','55']:cfIDs).map(get).filter(a=>a&&(cfKind==='all'||a.type===cfKind)).slice(0,6);
 board.dataset.type=cfKind;board.innerHTML=items.map(a=>`<article><button class="art" data-a="inspect:${a.id}" aria-label="${esc(nameOf(a))}">${media(a)}<span>${ico(a.type==='video'?'Play':'Image',14)}${a.type==='video'?clock8(a.duration):''}</span></button>${btn('reuse:'+a.id,esc(nameOf(a))+ico('ArrowUpRight',16),'cf-title')}</article>`).join('');
}
let undoScene9=null;
const modes9={};
function cacheStudio9(){
  modes9[work.mode]={model:work.model,resolution:work.resolution,duration:work.duration,ratio:work.ratio};
  if(work.mode==='video')modes9.video.requestAudio=!!work.requestAudio;
  // Restore a draft only within the current tab and only on an actual Studio reload.
  try{sessionStorage.setItem('bot9.studio9.controls',JSON.stringify({...modes9[work.mode],mode:work.mode,id:work.id,proofs:work.proofs,requestAudio:work.requestAudio,look:work.look,zoom:work.zoom,focusX:work.focusX,focusY:work.focusY,style:work.style,camera:work.camera,title:work.title,brand:work.brand}))}catch{}
}
let recoverStudio9=['#studio','#image','#video'].includes(location.hash)&&performance.getEntriesByType('navigation')[0]?.type==='reload';
function recallStudio9(){
 if(!recoverStudio9)return;recoverStudio9=false;
 try{
  const c=JSON.parse(sessionStorage.getItem('bot9.studio9.controls'));
  if(!c||(location.hash!=='#studio'&&location.hash!=='#'+c.mode)||!['image','video'].includes(c.mode)||!models[c.mode].includes(c.model)||(c.id&&!get(c.id))||!ratios.includes(c.ratio)||!looks().some(([k])=>k===c.look)||!moves().some(([k])=>k===c.camera)||!['clean','bold','editorial'].includes(c.style))return;
  if(![c.duration,c.zoom,c.focusX,c.focusY].every(Number.isFinite)||c.zoom<1||c.zoom>2||[c.focusX,c.focusY].some(z=>z<0||z>100)||typeof c.title!=='string'||typeof c.brand!=='string'||c.title.length>70||c.brand.length>35)return;
  for(const k of ['model','resolution','duration','ratio','mode','id','look','zoom','focusX','focusY','style','camera','title','brand'])work[k]=c[k];
  if([1,2,3,4].includes(c.proofs))work.proofs=c.proofs;
  if(typeof c.requestAudio==='boolean')work.requestAudio=c.requestAudio;
  topbar()
 }catch{}
}
function showStage9(){
 const canvas=$('#out'),frame=canvas?.parentElement;if(!frame)return;
 const dialog=document.createElement('dialog'),trigger=$('[data-a="make6:enlarge"]');
 dialog.className='c9-screen';dialog.setAttribute('aria-label',t('큰 미리보기','Expanded preview'));
 dialog.innerHTML='<div><span>'+esc(nameOf(source()))+'</span><button type="button" aria-label="'+t('닫기','Close')+'">'+ico('X',20)+'</button></div>';
 dialog.append(canvas);
 dialog.querySelector('button').onclick=()=>dialog.close();
 dialog.onclose=()=>{frame.append(canvas);dialog.remove();trigger?.focus({preventScroll:true})};
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
 document.body.append(dialog);dialog.showModal()
}
function creativeAct(v){
 const [act,id]=v.split('-');
 if(act==='enlarge')return showStage9();
 if(act==='frame')return lab11.still();
 if(act==='motion')return lab11.motion();
 if(act==='fresh')return shelf.open('fresh');
 if(act==='rewind'&&undoScene9){
  const backup=undoScene9;undoScene9=null;
  if(backup.owner!==work||backup.example!==work.prompt)return;
  work.id=backup.id;work.prompt=backup.prompt;draw();$('[data-w=prompt]').focus({preventScroll:true});return
 }
 if(act==='draft')return renderTo('makeDraft');
 if(act==='download'){const item=get(id);if(item?.blob)saveFile(item.blob,'Bottopia-'+Date.now()+'.'+(item.type==='image'?'png':item.blob.type.includes('mp4')?'mp4':'webm'));return}
 if(act==='rail'){cfKind=id;creativeRail();$('#cf-tabs [aria-pressed=true]')?.focus({preventScroll:true});return}
 if(act==='start'){returnAd=false;return go('studio')}
 if(act==='settings'||act==='preview'){
  const behavior=matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
  if(act==='preview'){
   const frame=$('.s10-work');frame.scrollIntoView({block:'start',behavior});frame.focus({preventScroll:true})
  }else{
   const dock=$('.s10-dock'),bottom=$('.s10-start').getBoundingClientRect().bottom+scrollY;
   scrollTo({top:Math.max(0,bottom-innerHeight),behavior:'instant'});
   if(innerWidth>=875)$('[data-w=prompt]',dock).focus({preventScroll:true})
  }
  return
 }
 if(act==='reset'){
  const def=shelf.normalize({...newWork(),mode:work.mode,model:models[work.mode][0]});
  if(!Object.keys(def).some(key=>def[key]!==work[key])&&!work.requestAudio&&!(work.proofs>1))return creativeAct('confirm');
 modal(t('작업을 초기화할까요?','Reset your draft?'),'<p>'+t('이 화면의 편집 내용만 지웁니다. 보관함의 파일은 그대로 남습니다.','Only the current edits will be cleared. Your library is unchanged.')+'</p><div class="confirm8">'+btn('close',t('계속 편집','Keep editing'))+btn('make6:confirm',t('초기화','Reset'),'primary')+'</div>');return
 }
 if(act==='confirm'){undoScene9=null;delete modes9[work.mode];const m=work.mode;work=newWork();work.mode=m;work.model=models[m][0];pausePreview=false;return draw()}
 if(act==='animate'){newAsset(get(id),'video');return go('studio')}
 if(act==='sample'){
  const item=get(id);if(!item)return;
  if(work.id===item.id)return creativeAct('preview');
  const preset=!work.prompt.trim()||work.prompt===promptOf(source());
  if(preset)work.prompt=promptOf(item);
  work.id=id;work.ratio=item.ratio;work.focusX=work.focusY=50;work.zoom=1;
  if(item.type==='video'){work.duration=item.duration;pausePreview=false}
  undoScene9=null;draw();
  $('[data-a="make6:sample-'+id+'"]')?.focus({preventScroll:true});return
 }
 if(act==='asset'){const a=get(id);if(a){work.id=id;work.ratio=a.ratio;work.focusX=work.focusY=50;work.zoom=1;if(a.type==='video'&&work.mode!=='video'){work.mode='video';work.duration=modes9.video?.duration||a.duration;work.model=modes9.video?.model||models.video[0];work.resolution=modes9.video?.resolution||'';work.requestAudio=!!modes9.video?.requestAudio}draw()}return}
 if(act==='play'){pausePreview=!pausePreview;pausePreview?clean?.pause?.():clean?.play?.();togglePlay();return}
 if(act==='look')return changeCreative('look',id);
 if(act==='prompt'&&work.prompt.trim()&&work.prompt!==promptOf(source())){
 modal(t('예시로 바꿀까요?','Use the sample prompt?'),'<p>'+t('예시를 적용한 뒤 다시 편집하기 전까지 이전 글을 복원할 수 있습니다.','You can restore your text until you edit the sample.')+'</p><div class="confirm8">'+btn('close',t('취소','Cancel'))+btn('make6:replace',t('바꾸기','Replace'),'primary')+'</div>');return
 }
 if(act==='prompt'||act==='replace'){const selected=source(),example=promptOf(selected);if(!example)return;undoScene9=work.prompt!==example?{owner:work,id:work.id,prompt:work.prompt,example}:undoScene9;work.id=selected.id;work.prompt=example;draw();$('[data-w="prompt"]').focus();return}
 if(act==='brief'){dump({...work,asset:source().id,reference:nameOf(source()),previewOnly:true},'Bottopia-Studio');return}
}
const looks=()=>[['original',t('원본','Original')],['film',t('필름','Film')],['mono',t('흑백','Mono')],['warm',t('따뜻하게','Warm')],['cool',t('차갑게','Cool')]];
const moves=()=>[['still',t('고정','Static')],['push',t('줌 인','Zoom in')],['pull',t('줌 아웃','Zoom out')],['pan',t('가로 이동','Pan')]];
function exportSize8(o){
 const [x,y]=o.ratio.split(':').map(Number),px=o.mode==='video'?720:1080;
 return (px*x/Math.min(x,y))+' × '+(px*y/Math.min(x,y))
}
function studio(){
 Prompt9.recall();recallStudio9(); shelf.normalize(work);Prompt9.save();cacheStudio9();
 const video=work.mode==='video',a=source(),o=work;
 const slider=(k,label,min,max,step=1)=>`<label class="c6-range">${label}<input data-w="${k}" type="range" min="${min}" max="${max}" step="${step}" value="${o[k]}"><output>${fmtRange(k)}</output></label>`;
 const title=(name,action='')=>`<div class="c6-caption"><b>${name}</b>${action}</div>`;
 const model=shelf.picked(work),fresh=catalog7.filter(m=>m.kind===o.mode&&m.fresh).length;
 const usable=ratios.filter(r=>!ratios.some(x=>model.ratio.includes(x))||model.ratio.includes(r));
 const catalog=[a,...cfIDs.map(get).filter(i=>i&&i.id!==a.id&&i.kind!=='ad')].slice(0,8);
 const undo=undoScene9?.owner===work&&undoScene9.example===work.prompt;
 const choices=(video?['night','city','4','sky','186']:lab11.samples()).map(get).filter(Boolean);
 const sampleAction=undo?btn('make6:rewind',t('원문 복원','Restore text'),'c6-little','Undo2'):promptOf(a)?btn('make6:prompt',t('예시 적용','Use sample'),'c6-little','Copy'):'';
 const previewButton=btn('make6:preview',t('미리보기','Preview')+ico('ArrowRight',17),'s10-preview','','data-step="edit" data-panel="preview" title="'+t('미리보기','Preview')+' (⌘ / Ctrl + Enter)" aria-keyshortcuts="Control+Enter Meta+Enter"');
 app.innerHTML=`<div class="c6-desk s10 lab-${o.mode}" data-panel="help">
 <div class="c6-edit" tabindex="-1">
 <div class="s10-start">
 <div class="s10-top">
  <div class="c6-type">${['image','video'].map((m,i)=>btn('mode:'+m,i?t('영상','Video'):t('이미지','Image'),'',i?'Film':'Image','aria-pressed="'+(o.mode===m)+'"')).join('')}</div>
  ${studio14.panels()}
  <div class="s10-links">${btn('make6:fresh',t('신규 모델 ','New models ')+'<b>'+fresh+'</b>','c6-little c9-fresh') }
  ${ib('nav:library','FolderOpen',t('보관함 열기','Open library'),'c6-icon')}${ib('make6:reset','RotateCcw',t('초기화','Reset'),'c6-icon')}</div>
 </div>
 <div class="s10-hero">
 <h1 class="s14-hidden">${video?t('영상 만들기','Create video'):t('이미지 만들기','Create image')}</h1>
 <div class="s14-reel" role="group" aria-label="${t('참고 소재','Reference media')}">${studio14.reel(a,choices)}</div>
 <section class="lab-history"></section>
 <div class="s10-box">
 <section class="s10-dock" tabindex="-1" aria-label="${t('제작 설정','Creation settings')}">
 <div class="c9-prompt">
 ${ib('upload:selectRef','Plus',t('파일 올리기','Upload file'),'s14-upload')}
 <textarea data-w="prompt" rows="2" spellcheck="false" aria-label="${t('프롬프트','Prompt')}" placeholder="${video?t('장면과 움직임을 설명해 주세요.','Describe the scene and motion.'):t('이미지의 분위기와 구도를 설명해 주세요.','Describe the mood and composition.')}"></textarea>
 </div>
 <div class="s10-controls">
 <button type="button" data-a="sv:models" class="sv-studio" aria-haspopup="dialog" aria-label="${t('모델 선택','Choose model')} · ${esc(o.model)}" title="${esc(o.model)}">${shelf.mark(model)}<b>${esc(o.model)}</b>${ico('ChevronDown',14)}</button>
 ${control('ratio',o.ratio==='16:9'?'RectangleHorizontal':o.ratio==='1:1'?'Square':'RectangleVertical',usable,o.ratio,t('화면 비율','Aspect ratio'))}
 ${model.res.length?control('resolution','Scan',model.res,o.resolution,t('모델 해상도','Model resolution')):''}
 ${video?`${control('camera','Camera',moves(),o.camera,t('카메라','Camera'))}
 <label class="c6-range">${ico('Timer',15)}<input type="range" data-w="duration" min="0" max="${model.seconds.length-1}" step="1" value="${model.seconds.indexOf(o.duration)}" aria-label="${t('영상 길이','Duration')}" aria-valuetext="${o.duration}s" ${model.seconds.length===1?'disabled':''}><output>${fmtRange('duration')}</output></label>`:''}
 </div>
 ${previewButton}
 </section>
 <div class="s10-caption">
 <div class="s10-media"><button type="button" data-a="pick" title="${t('보관함에서 선택','Choose from library')}"><img alt="" src="${a.poster||(a.type==='image'?a.src:raw[27])}"><span>${o.id?'':t('예시 · ','Sample · ')}${esc(nameOf(a))}</span>${ico('ChevronDown',13)}</button>
 ${o.id?ib('unref','X',t('선택 해제','Clear selection'),'c6-icon'):''}</div>
 ${sampleAction}
 ${ib('make6:brief','FileJson',t('설정 파일 받기','Download settings'),'c6-icon s14-brief')}
 ${btn('nav:canvas',t('캔버스에서 열기','Open in Canvas')+ico('ArrowUpRight',15),'c6-little s10-graph')}
 </div>
 </div>
 </div>
 </div>
 <section class="s10-work" tabindex="-1" aria-label="${t('시안 미리보기','Draft preview')}">
 <div class="s10-tools">
 <div class="c6-row"><h2>${t('시안 편집','Edit draft')}</h2>${btn('make6:settings',t('프롬프트','Prompt'),'c6-little','ChevronUp','data-step="create"')}</div>
 <div class="lab-export">
 <div>${btn('sv:models',shelf.mark(model)+'<b>'+esc(o.model)+'</b>'+ico('ChevronDown',14),'lab-model')}${btn('make6:settings',esc([o.ratio,o.resolution].filter(Boolean).join(' · ')),'lab-values')}</div>
 ${video?btn('make6:frame',t('현재 프레임을 이미지로','Edit current frame'),'lab-convert','Image'):btn('make6:motion',t('영상으로 이어 만들기','Animate in Video'),'lab-convert','Film')}
 </div>
 <section>${title(t('색감','Color'))}<div class="c6-looks">${looks().map(([k,v])=>btn('make6:look-'+k,`<i data-look="${k}"><img alt="" src="${a.poster||(a.type==='image'?a.src:raw[27])}"></i>${v}`,'','','aria-pressed="'+(o.look===k)+'"')).join('')}</div></section>
 <details id="adjust"><summary>${ico('SlidersHorizontal',16)}${t('화면 구도','Framing')}${ico('ChevronDown',16)}</summary>${slider('zoom',t('확대','Zoom'),1,2,.05)}${slider('focusX',t('가로','X'),0,100)}${slider('focusY',t('세로','Y'),0,100)}</details>
 <details id="lettering" ${o.title||o.brand?'open':''}><summary>${ico('Type',16)}${t('텍스트','Text')}${ico('ChevronDown',16)}</summary>
 <input data-w="title" aria-label="${t('제목','Title')}" value="${esc(o.title)}" maxlength="70" placeholder="${t('제목','Title')}">
 <input data-w="brand" aria-label="${t('작가명','Credit')}" value="${esc(o.brand)}" maxlength="35" placeholder="${t('작가명 (선택)','Credit (optional)')}">
 <div class="styles">${tabs([['clean',t('기본','Simple')],['bold',t('볼드','Bold')],['editorial',t('매거진','Editorial')]],o.style,'style')}</div></details>
 ${btn('make6:brief',t('설정 파일 받기','Download settings'),'c6-outline','FileJson')}
 ${btn('make6:draft',video?t('영상 시안 저장','Save video draft'):t('이미지 시안 저장','Save image draft'),'c6-export c6-draft',video?'Clapperboard':'Image')}
 <small class="c6-desc">${t('선택한 소재로 만든 시안입니다. AI 생성은 실행되지 않습니다.','Local preview using your media. No AI generation.')}</small>
 </div>
 <section class="c6-view" tabindex="-1">
 <div class="c6-row"><div class="c6-tools">${btn('nav:canvas',t('캔버스','Canvas'),'c6-trans','Workflow')}${btn('make6:settings',t('프롬프트','Prompt'),'s10-back','ChevronUp')}</div><div class="c6-tools">
 ${ib('nav:library','FolderOpen',t('보관함 열기','Open library'),'c6-outline')}
 ${btn('download',t('내보내기','Export'),'c6-export','Download')}</div></div>
 <div class="c6-frame">${ib('make6:enlarge','Expand',t('크게 보기','Expand preview'),'c9-enlarge')}<canvas id="out" aria-label="${t('시안 미리보기','Preview')}"></canvas></div>
 ${video?`<div class="c6-play">${ib('make6:play','Pause',t('일시정지','Pause'),'c6-icon')}<input id="scrub" type="range" min="0" max="${o.duration}" value="0" step=".01" aria-label="${t('재생 위치','Scrub')}"><span id="timecode">0.0 / ${o.duration}s</span></div>`:''}
 <div class="c6-row c6-meta"><span id="stageMeta"></span>${btn('boto:toggle',t('보토','Boto'),'c6-open','MessageCircleMore')}</div>
 <div class="c9-railtitle"><strong>${t('소재 바꿔보기','Try another source')}</strong>${btn('pick',t('전체 보기','View all')+ico('ChevronRight',14),'c6-little')}</div>
 <div class="c6-strip" aria-label="${t('참고 자료','Source media')}">${catalog.map(i=>btn('make6:asset-'+i.id,`<img src="${i.poster||(i.type==='image'?i.src:raw[27])}" alt="">${i.type==='video'?ico('Play',13):''}`,'','','aria-pressed="'+(a.id===i.id)+'" title="'+esc(nameOf(i))+'" aria-label="'+esc(nameOf(i))+'"')).join('')}</div>

 ${returnAd?btn('toAds',t('캠페인으로 돌아가기','Back to campaign'),'soft','Megaphone'):''}
 </section></section></div></div>`;
 const prompt=$('[data-w="prompt"]',app);prompt.value=o.prompt;Prompt9.controls(prompt,null,true);lab11.connect();
 preview();
}
function fmtRange(k){return k==='duration'?work[k]+t('초','s'):k==='zoom'?Number(work[k]).toFixed(2)+'×':work[k]+'%'}
function togglePlay(){let b=$('[data-a="make6:play"]');if(!b)return;b.innerHTML=ico(pausePreview?'Play':'Pause',17);b.title=b.ariaLabel=pausePreview?t('재생','Play'):t('일시정지','Pause')}
function preview(){
 if(clean)clean();clearInterval(previewTimer);
 const c=$('#out');if(!c)return;
 c.onerror=()=>toast(t('파일을 불러올 수 없습니다.','Could not load this file.'));
 const player=BotoRender.preview(c,settings()),scrub=$('#scrub');
 const owner=work,asset=source().id;
 // Keep the playhead through same-source edits, including full form redraws.
 if(scrub&&previewCursor?.owner===owner&&previewCursor.asset===asset){
   player.seek(Math.min(previewCursor.time,work.duration));
 }else if(scrub)pausePreview=false;
 previewCursor=null;
 // The proof is below the composer, so only advance it when the user can see it.
 let inView=!('IntersectionObserver' in window),observer,disposed=false;
 function tick(){
   const time=player.time()||0;
   if(!scrub.matches(':active'))scrub.value=time;
   $('#timecode').textContent=time.toFixed(1)+' / '+work.duration+'s'
 }
 function sync(){
   if(disposed)return;
   clearInterval(previewTimer);
   if(inView&&!document.hidden&&!pausePreview){
     player.play();previewTimer=setInterval(tick,100)
   }else player.pause();
   tick()
 }
 clean=()=>{
   disposed=true;
   if(scrub)previewCursor={owner,asset,time:player.time()};
   observer?.disconnect();document.removeEventListener('visibilitychange',sync);clearInterval(previewTimer);player()
 };
 if(scrub){
  clean.pause=clean.play=sync;clean.time=player.time;clean.seek=player.seek;clean.whenPainted=player.whenPainted;
  togglePlay();scrub.max=work.duration;
  scrub.oninput=()=>{pausePreview=true;togglePlay();player.pause();player.seek(+scrub.value);sync()};
  if(!inView){
   observer=new IntersectionObserver(entries=>{inView=entries.at(-1).isIntersecting;sync()});
   observer.observe(c)
  }
  document.addEventListener('visibilitychange',sync);sync();
 }
 lab11.proofSet();
 $('#stageMeta').textContent=t('시안 ','Draft ')+exportSize8(work)+'  ·  '+(work.mode==='video'?work.duration+t('초 · 무음','s · Silent'):'PNG')
}
function changeCreative(key,v){
 if(key==='mode'){
  if(work.mode===v)return;
  setStudioMode(v);go('studio');
  $('[data-a="mode:'+v+'"]')?.focus({preventScroll:true});return
 }
 if(key==='duration'){v=shelf.picked(work).seconds[+v];$('[data-w=duration]').setAttribute('aria-valuetext',v+'s')}
 const old=source().id;
 work[key]=['duration','focusX','focusY','zoom'].includes(key)?+v:v;
 if(['resolution','model','ratio','style','camera'].includes(key)||old!==source().id){
 const focus=document.activeElement?.dataset.w,videoScroll=$('.lab-scroll')?.scrollTop||0,scroll=$('.c6-edit').scrollTop,sel=document.activeElement?.selectionStart,details=$$('.c6-edit details').map(el=>el.open),act=document.activeElement?.dataset.a;
 draw();$$('.c6-edit details').forEach((el,i)=>el.open=details[i]);$('.c6-edit').scrollTop=scroll;if(videoScroll&&$('.lab-scroll'))$('.lab-scroll').scrollTop=videoScroll;
 if(focus&&['ratio','camera','resolution'].includes(focus))$('[data-w="'+focus+'"]')?.focus({preventScroll:true});
 if(act&&/^(mode|style):/.test(act))$('[data-a="'+act+'"]')?.focus({preventScroll:true});
 if(focus==='prompt'){const el=$('[data-w="prompt"]');el.focus({preventScroll:true});el.setSelectionRange(sel,sel)}return}
 if(key==='duration')agent.context();
 if(key==='look'&&$('#assistant .sv-ideas'))agent.render();
 if(key==='prompt'){
  if(undoScene9?.owner===work&&work.prompt!==undoScene9.example){
   undoScene9=null;const prev=$('[data-a="make6:rewind"]');if(prev)prev.outerHTML=btn('make6:prompt',t('예시 적용','Use sample'),'c6-little','Copy')
  }
  Prompt9.save();return
 }
 cacheStudio9();
 if(key==='look')$$('.c6-looks button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.a==='make6:look-'+v)));
 const out=$('[data-w="'+key+'"] + output');if(out)out.textContent=fmtRange(key);
 preview()
}

function inspectDraft(a){
 modal(t('시안 완성','Draft ready'),`<div class="c6-finished">${a.type==='image'?`<img alt="" src="${a.src}">`:`<video src="${a.src}" autoplay muted playsinline controls loop></video>`}
 <p>${exportSize8(a.recipe)}　·　${a.type==='video'?a.duration+t('초 · 무음','s · Silent'):'PNG'}　·　 ${!a.temporary?t('이 브라우저의 보관함에 저장했습니다.','Saved in this browser.'):t('이 창에서만 보관됩니다.','Session only.')}</p>
 <div>${btn('close',t('계속 편집','Edit'),'soft','Pencil')}${btn('openDraft',t('내 작업 보기','My work'),'soft','Folder')}${btn('make6:download-'+a.id,t('다운로드','Download'),'primary','Download')}</div></div>`,'wide c6-result')
}
