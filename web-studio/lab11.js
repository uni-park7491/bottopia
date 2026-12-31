/* Studio controls shared by the image and motion workspaces. Keep inputs and
   preview shortcuts scoped to the current screen; no external requests. */
const lab11=(()=>{
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 function connect(){
  if(work.mode==='image')imageSetup();
  studio14.connect();
  const dock=$('.s10-dock'),input=$('[data-w=prompt]',dock);
  input.addEventListener('keydown',e=>{
   if(e.key==='Enter'&&!e.isComposing&&(e.ctrlKey||e.metaKey)&&!e.repeat){
    e.preventDefault();creativeAct('preview');
   }
  });
  dock.addEventListener('paste',e=>{
   if(e.defaultPrevented||e.clipboardData?.getData('text/plain'))return;
   const media=e.clipboardData?.files?.[0];
   if(media&&!abort){e.preventDefault();upload(media,'selectRef')}
  });
  // Keep a pasted line or composition visible without stretching the page for long scripts.
  const resize=()=>{
   if(input.rows<2)return;
   input.style.height='0px';
   input.style.height=Math.max(38,Math.min(input.scrollHeight+2,Math.max(90,innerHeight*.19)))+'px';
  };
  input.addEventListener('input',resize);resize();
  for (const card of $$('.s10-card[data-loop]')){
    const play=()=>{
     if(reduced())return;
     let clip=card.querySelector('video');
     if(!clip){
      const item=get(card.dataset.loop);

      if(!item||item.type!=='video')return;
      clip=document.createElement('video');clip.muted=true;clip.playsInline=true;clip.loop=true;
      clip.src=item.src;clip.poster=item.poster||'';clip.setAttribute('aria-hidden','true');card.prepend(clip);
     }
     clip.play().catch(()=>{if(clip.isConnected)stop()});
    };
    const stop=()=>{const clip=card.querySelector('video');if(clip){clip.pause();clip.removeAttribute('src');clip.load();clip.remove()}};
    card.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')play()});
    card.addEventListener('pointerleave',stop);
    card.addEventListener('focus',()=>{if(card.matches(':focus-visible'))play()});
    card.addEventListener('blur',stop);
  }
 }
 function motion(){
  const from=work;
  work={...from,mode:'video',id:source().id,model:modes9.video?.model||models.video[0],resolution:modes9.video?.resolution||'',duration:modes9.video?.duration||8,requestAudio:!!modes9.video?.requestAudio};
  pausePreview=false;draw();creativeAct('settings');
 }
 async function still(){
  const canvas=$('#out'),original=work,player=clean,button=$('[data-a="make6:frame"]');
  if(!canvas||!player?.whenPainted||abort||button?.disabled)return;
  if(button)button.disabled=true;
  try{
   pausePreview=true;player.pause();togglePlay();
   const second=player.time().toFixed(2);
   const ready=await player.whenPainted();
   if(player!==clean||!pausePreview||abort||player.time().toFixed(2)!==second)return;
   if(!ready)return toast(t('프레임을 읽을 수 없습니다.','Could not capture this frame.'));
   const format=canvas.width+' × '+canvas.height;
   const label=t('프레임 ','Frame ')+second+'s';
   // Preserve the visible composition including grade and text. This is the preview size.
   const metadata={name:label,ratio:original.ratio,type:'image',prompt:original.prompt,duration:5};
   const snapshot=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   if(!snapshot)return toast(t('프레임을 읽을 수 없습니다.','Could not capture this frame.'));
   if(route!=='studio'||original!==work||!canvas.isConnected||player!==clean||abort)return;
   const id=await put(snapshot,metadata);
   if(route!=='studio'||original!==work||!canvas.isConnected||player!==clean||abort)return;
   work={...newWork(),id,mode:'image',ratio:metadata.ratio,prompt:metadata.prompt,model:modes9.image?.model||models.image[0],resolution:modes9.image?.resolution||''};
   draw();creativeAct('settings');
   toast(t('미리보기에서 가져온 이미지','Captured preview')+' · '+format+(get(id)?.temporary?t(' · 이 창에만 보관',' · This tab only'):''));
  }finally{if(button)button.disabled=false}
 }
 let group='all',layout='focus';
 const sets={
  all:['111','110','166','27','55'],
  faces:['4','123','55','27','110'],
  animals:['119','166','37','16','walk'],
  scene:['31','111','11','16','90']
 };
 const samples=()=>sets[group];
 function imageSetup(){
  const desk=$('.s10'),controls=$('.s10-controls'),top=$('.s10-links');
  desk.classList.add('lab-image');desk.dataset.layout=layout;
  const actions=document.createElement('div');actions.className='lab-choices';
  const labels=[['all',t('필터','Filter')],['faces',t('인물','People')],['animals',t('동물','Animals')],['scene',t('장면','Scenes')]];
  actions.innerHTML='<label class="lab-filter">'+ico('SlidersHorizontal',15)+'<span>'+labels.find(l=>l[0]===group)[1]+'</span><select aria-label="'+t('예시 필터','Sample filter')+'">'+opts([['all',t('모든 예시','All samples')],...labels.slice(1)],group)+'</select></label>'+
   '<button type="button" class="lab-layout" aria-label="'+t('예시 목록 보기','Grid view')+'" aria-pressed="'+(layout==='grid')+'">'+ico(layout==='grid'?'GalleryHorizontalEnd':'Grid2x2',15)+'<span>'+(layout==='grid'?t('크게','Focus'):t('격자','Grid'))+'</span></button>';
  top.prepend(actions);
  $('select',actions).onchange=e=>{group=e.target.value;draw();$('.lab-filter button')?.focus({preventScroll:true})};
  $('.lab-layout').onclick=()=>{layout=layout==='focus'?'grid':'focus';draw();$('.lab-layout')?.focus({preventScroll:true})};
  const count=document.createElement('div');count.className='lab-qty';count.setAttribute('role','group');count.setAttribute('aria-label',t('색감 비교 수','Number of color proofs'));
  count.title=t('한 가지 소재를 최대 네 가지 색감으로 비교합니다.','Compare up to four color treatments of one source.');
  const countValue=()=>Math.max(1,Math.min(4,Math.round(+work.proofs)||1));
  count.innerHTML='<button type="button" aria-label="'+t('비교 수 줄이기','Fewer color proofs')+'">'+ico('Minus',15)+'</button><output></output><button type="button" aria-label="'+t('비교 수 늘리기','More color proofs')+'">'+ico('Plus',15)+'</button>';
  const [less,more]=$$('button',count);
  function sync(){
   const n=countValue();
   $('output',count).textContent=n+' / 4';less.disabled=n===1;more.disabled=n===4;
   $('.s10-preview').innerHTML=(n===1?t('미리보기','Preview'):t('색감 비교','Compare')+' × '+n)+ico('ArrowRight',15);
   $('.lab-count-hint')?.remove();
   if(n>1){
    const help=document.createElement('span');help.className='lab-count-hint';
    help.textContent=t('비교 후 한 가지 색감을 골라 저장할 수 있습니다.','Select one color treatment to save after comparing.');
    $('.s10-caption').after(help);
   }
  }
  less.onclick=()=>{work.proofs=countValue()-1;sync();cacheStudio9();preview()};
  more.onclick=()=>{work.proofs=countValue()+1;sync();cacheStudio9();preview()};
  controls.append(count);sync();
  const tone=document.createElement('label');tone.className='select lab-tone';
  tone.innerHTML=ico('Palette',15)+'<span>'+looks().find(v=>v[0]===work.look)[1]+'</span>'+ico('ChevronDown',13)+'<select aria-label="'+t('색감','Color treatment')+'">'+opts(looks(),work.look)+'</select>';
  $('select',tone).onchange=e=>changeCreative('look',e.target.value);
  count.before(tone);
 }
 function proofSet(){
   const cur=$('.lab-proof');cur?.remove();
   if(work.mode!=='image')return;
   const ink=$('.lab-tone span'),dropdown=$('.lab-tone select');
   if(ink&&dropdown){ink.textContent=looks().find(v=>v[0]===work.look)[1];dropdown.value=work.look;dropdown.refresh?.()}
   if(!(work.proofs>1))return;
   const row=document.createElement('div');row.className='lab-proof';
   const colors=looks(),list=colors.slice(0,work.proofs);
   if(!list.some(v=>v[0]===work.look))list[list.length-1]=colors.find(v=>v[0]===work.look);
   const cleanups=[];
   for(const [key,label] of list){
    const b=document.createElement('button');
    b.type='button';b.setAttribute('aria-pressed',String(key===work.look));
    b.innerHTML='<canvas></canvas><span>'+label+'</span>';
    b.onclick=()=>{changeCreative('look',key);$('.lab-proof [aria-pressed=true]')?.focus({preventScroll:true})};
    row.append(b);
    cleanups.push(BotoRender.preview($('canvas',b),{...settings(),look:key,motion:false}));
   }
   $('.c6-frame').after(row);
   const main=clean;
   clean=()=>{main?.();for(const close of cleanups)close()};
 }
 return {connect,motion,still,samples,proofSet}
})();
