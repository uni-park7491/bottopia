/* The studio is local. The upper contact sheet shows the original media.
   Only the proof, below the composer, shows framing, motion and the grade. */
const studio14=(()=>{
 const thumb=a=>a.poster||(a.type==='image'?a.src:raw[310]);
 // iOS and Android can move the visual viewport without changing 100dvh
 // when the keyboard opens. Follow the visible window, ignoring pinch zoom.
 function keyboard(){
  const vv=window.visualViewport;if(!vv)return;
  const typing=innerWidth<1000&&vv.scale===1&&innerHeight-vv.height>105;
  const panel=$('#assistant');
  panel.toggleAttribute('data-keyboard',typing);
  if(!typing)return;
  panel.style.setProperty('--keyboard-y',vv.offsetTop+'px');
  panel.style.setProperty('--keyboard-h',vv.height+'px');
  const input=document.activeElement;
  if(input?.matches('.s10-dock textarea')&&!input.matches(':disabled')){
   const rect=input.getBoundingClientRect();
   const bottom=vv.height+vv.offsetTop-12;
   if(rect.bottom>bottom)scrollBy({top:rect.bottom-bottom,behavior:'instant'})
  }
 }
 window.visualViewport?.addEventListener('resize',keyboard);
 window.visualViewport?.addEventListener('scroll',keyboard);
 function reel(primary,items){
  const selected=!!work.id;
  const keepPrimary=selected||work.prompt.trim()||work.mode==='video'||items.includes(primary);
  const reel=keepPrimary?[primary,...items.filter(item=>item.id!==primary.id)]:items;
  return reel.slice(0,5).map((item,index)=>{
   const movie=item.type==='video',active=item.id===work.id;
   const action=active?t('시안 미리보기','Preview draft'):t('소재 적용','Use sample');
   const title=nameOf(item),desc=active&&work.prompt?.trim()?work.prompt.trim():promptOf(item)||'';
   const label=t('예시','Sample');
   const corner=(!index?'<span>'+(selected?ico('Check',14)+t('선택한 소재','Selected'):label)+'</span>':'')+
    (movie?'<span>'+ico('Play',11)+clock8(item.duration)+'</span>':'');
   const sub=!index&&desc?'<small>'+esc(desc.slice(0,180))+'</small>':'';
   return btn('make6:sample-'+item.id,
    '<img src="'+thumb(item)+'" draggable="false" alt="">'+
    '<span class="s14-corner">'+corner+'</span>'+
    '<span class="s14-caption"><b>'+esc(title)+'</b>'+sub+'</span>'+
    '<span class="s14-enter">'+ico(active?'CirclePlay':'ArrowUpRight',17)+'</span>',
    's10-card','',(movie?'data-loop="'+item.id+'" ':'')+'title="'+esc(title)+' · '+action+'" aria-label="'+esc(title)+' · '+action+'" aria-pressed="'+active+'"')
  }).join('')
 }
 function panels(){
  return '<div class="lab-panels">'+[['help',t('예시','Samples'),'Images'],['history',t('최근 작업','Recent'),'Clock3']].map(([id,name,icon])=>
    '<button type="button" data-panel="'+id+'" aria-pressed="'+(id==='help')+'">'+ico(icon,15)+name+'</button>').join('')+'</div>'
 }
 function history(){
   const list=personal.filter(a=>a.type===work.mode);
   $('.lab-history').innerHTML=list.length?
    '<div class="lab-list">'+list.map(item=>btn('make6:asset-'+item.id,
    '<img alt="" src="'+thumb(item)+'"><strong>'+esc(nameOf(item))+'</strong><span>'+(item.type==='video'?clock8(item.duration)+' · ':'')+item.ratio+'</span>','')).join('')+'</div>':
    '<div>'+ico('Clock3',25)+'<h2>'+t('아직 저장한 작업이 없습니다','No recent work yet')+'</h2><p>'+t('올린 파일과 저장한 시안이 여기에 표시됩니다.','Your uploads and saved drafts will appear here.')+'</p>'+
    btn('upload:selectRef',t('파일 올리기','Upload a file'),'soft','Upload')+'</div>'
 }
 const glyphs={
  still:'M4 6h16v12H4z M10 10v4 M14 10v4',
  push:'M3 3l6 6m-5 0h5V4 M21 21l-6-6m5 0h-5v5 M21 3l-6 6m5 0h-5V4 M3 21l6-6m-5 0h5v5',
  pull:'M9 9L3 3m0 5V3h5 M15 15l6 6m0-5v5h-5 M15 9l6-6m0 5V3h-5 M9 15l-6 6m0-5v5h5',
  pan:'M3 12h18 M7 8l-4 4 4 4m10-8 4 4-4 4'
 };
 function symbol(key,value){
  if(key==='camera')return '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[value]+'"/></svg>';
  if(key==='ratio'){
   const [x,y]=value.split(':').map(Number),scale=16/Math.max(x,y);
   return '<i aria-hidden="true" class="s14-ratio" style="width:'+Math.round(x*scale)+'px;height:'+Math.round(y*scale)+'px"></i>'
  }
  if(key==='tone')return '<i aria-hidden="true" class="s14-tone" data-look="'+value+'"><img src="'+thumb(source())+'" alt=""></i>';
  return ico(key==='filter'?'SlidersHorizontal':'Scan',15)
 }
 // Keep the original form fields for persistence and programmatic access. A
 // single keyboard-driven listbox handles pointer, touch and keyboard input.
 let closeOpen=null;
 function bind(select){
  const wrap=select.parentElement,key=select.dataset.w||(wrap.classList.contains('lab-tone')?'tone':'filter');
  const slot=document.createElement('div'),button=document.createElement('button');
  const label=select.getAttribute('aria-label'),id='s14-'+key;
  slot.className='s14-field '+(key==='filter'?'lab-filter':key==='tone'?'lab-tone':'');
  wrap.replaceWith(slot);slot.append(button,select);
  select.tabIndex=-1;select.setAttribute('aria-hidden','true');
  button.type='button';button.className='s14-choice';button.dataset.choice=key;
  if(key==='camera')button.dataset.step='move';
  button.setAttribute('aria-haspopup','listbox');button.setAttribute('aria-expanded','false');
  function sync(){
   const text=select.selectedOptions[0]?.textContent||'';
   button.innerHTML=(key==='tone'?ico('Palette',15):key==='camera'?ico('Camera',16):key==='resolution'?'':symbol(key,select.value))+'<span>'+esc(text)+'</span>'+ico('ChevronDown',13);
   button.title=label+' · '+text;button.setAttribute('aria-label',button.title)
  }
  select.addEventListener('change',sync);select.refresh=sync;sync();
  function show(){
   if(button.getAttribute('aria-expanded')==='true'){closeOpen?.(true);return}
   closeOpen?.();
   const panel=document.createElement('div'),events=new AbortController(),opts={signal:events.signal};
   const title=key==='camera'?t('카메라 움직임','Camera motion'):label;
   panel.className='s14-menu';panel.innerHTML='<div class="s14-menu-title">'+esc(title)+'</div><div role="listbox" id="'+id+'" aria-label="'+esc(title)+'" tabindex="0"></div>';
   const list=panel.lastElementChild;
   let current=select.selectedIndex;
   const options=[...select.options].map((option,index)=>{
    const row=document.createElement('div');
    row.id=id+'-'+index;row.setAttribute('role','option');row.setAttribute('aria-selected',String(index===current));
    row.dataset.value=option.value;
    if(key==='camera')row.dataset.move=option.value;
    row.innerHTML='<i>'+symbol(key,option.value)+'</i><span>'+esc(option.textContent)+'</span>'+ico('Check',15);
    row.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')move(index,false)});
    row.onclick=()=>choose(index);list.append(row);return row
   });
   document.body.append(panel);
   button.setAttribute('aria-controls',id);button.setAttribute('aria-expanded','true');
   function align(){
    if(!button.isConnected){dismiss();return}
    const rect=button.getBoundingClientRect(),edge=10,top=window.visualViewport?.offsetTop||0;
    const bottom=top+(window.visualViewport?.height||innerHeight);
    const above=rect.top-top-2*edge,below=bottom-rect.bottom-2*edge;
    panel.style.maxHeight=Math.max(96,Math.max(above,below))+'px';
    const y=below<panel.offsetHeight&&above>below?rect.top-8-panel.offsetHeight:rect.bottom+8;
    const x=Math.min(rect.left,document.documentElement.clientWidth-edge-panel.offsetWidth);
    panel.style.top=Math.max(top+edge,y)+'px';panel.style.left=Math.max(edge,x)+'px'
   }
   function move(i,scroll=true){
    current=(i+options.length)%options.length;
    options.forEach((el,j)=>el.classList.toggle('is-current',j===current));
    list.setAttribute('aria-activedescendant',options[current].id);
    if(scroll)options[current].scrollIntoView({block:'nearest'})
   }
   function dismiss(restore=false){
    events.abort();panel.remove();button.setAttribute('aria-expanded','false');button.removeAttribute('aria-controls');closeOpen=null;
    if(restore)button.focus({preventScroll:true})
   }
   function choose(i){
    const v=select.options[i].value;
    dismiss(true);if(v===select.value)return;
    select.value=v;select.dispatchEvent(new Event('change',{bubbles:true}));
    $('[data-choice="'+key+'"]')?.focus({preventScroll:true})
   }
   closeOpen=dismiss;
   list.onkeydown=e=>{
    if(e.isComposing||e.metaKey||e.ctrlKey)return;
    if(e.key==='Tab'){dismiss(true);return}
    const to={ArrowDown:current+1,ArrowUp:current-1,Home:0,End:options.length-1}[e.key];
    if(to!==undefined)move(to);
    else if(e.key==='Escape')dismiss(true);
    else if(['Enter',' '].includes(e.key))choose(current);
    else if(e.key.length===1){
      const at=options.findIndex(o=>o.textContent.toLowerCase().startsWith(e.key.toLowerCase()));if(at>=0)move(at)
    }else return;
    e.stopPropagation();e.preventDefault()
   };
   const leave=e=>{if(!panel.contains(e.target)&&!button.contains(e.target))dismiss()};
   document.addEventListener('pointerdown',leave,{...opts,capture:true});
   document.addEventListener('focusin',leave,opts);
   window.addEventListener('resize',align,opts);
   window.visualViewport?.addEventListener('resize',align,opts);
   window.addEventListener('scroll',()=>dismiss(),opts);
   align();list.focus({preventScroll:true});move(current)
  }
  button.onclick=show;
  button.onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();show()}}
 }
 function connect(){
  closeOpen?.();
  const desk=$('.s10');
  if(returnAd&&campaign?.key===lastCreative14?.key&&lastCreative14?.text){
   const note=document.createElement('div'),previous=lastCreative14
   note.className='compare14'
   note.innerHTML='<div><b>'+esc(previous.metric)+'</b><span>'+esc(previous.text)+'</span></div><button type="button">'+ico('Plus',14)+t('문구 가져오기','Add copy')+'</button>';
   $('button',note).onclick=()=>{
    const field=$('[data-w="prompt"]',desk);
    if(field.value.includes(previous.text)){field.focus();return}
    field.value=[field.value,previous.text].filter(Boolean).join('\n')
    field.dispatchEvent(new Event('input',{bubbles:true}))
    field.focus();field.setSelectionRange(field.value.length,field.value.length)
   }
   $('.s10-box',desk).prepend(note)
  }
  for(const b of $$('.lab-panels button',desk))b.onclick=()=>{
   desk.dataset.panel=b.dataset.panel;
   if(desk.dataset.panel==='history')history();
   for(const tab of $$('.lab-panels button',desk))tab.setAttribute('aria-pressed',String(tab===b));
  };
  if(work.mode==='video'){
   if(shelf.picked(work).audio){
    const audio=document.createElement('label');audio.className='lab-audio';
    audio.title=t('설정 파일에만 반영됩니다. 시안은 무음입니다.','Brief only. Local drafts are silent.');
    audio.innerHTML='<input type="checkbox" '+(work.requestAudio?'checked':'')+'>'+ico('AudioLines',15)+t('오디오 요청','Request audio');
    $('input',audio).onchange=e=>{work.requestAudio=e.target.checked;cacheStudio9()};
    $('.s10-graph').before(audio)
   }else delete work.requestAudio;
   const range=$('[data-w=duration]');
   const refresh=()=>range.style.setProperty('--played',(range.max>0?100*range.value/range.max:100)+'%');
   range.addEventListener('input',refresh);refresh()
  }
  for(const select of $$('.s10-start select'))bind(select)
 }
 return {connect,reel,panels}
})();
