/* The global browser and the editor use the same catalogue. Filters are local
   to the dialog. Settings only leave the dialog through the commit action. */
const models11=(()=>{
 const kindName=k=>k==='image'?t('이미지','Image'):k==='video'?t('영상','Video'):t('전체','All');
 const hasImage=m=>m.modes.some(x=>['image-edit','image-to-video','reference-to-video'].includes(x));
 const ids=new Set(catalog7.map(m=>m.id));
 const stored=k=>{const a=readStore(k,[]);return Array.isArray(a)?[...new Set(a)].filter(x=>ids.has(x)):[]};
 let saved=stored('starModels'),recent=stored('recentModels');
 const qualities=['360p','480p','540p','720p','768p','1080p','1K','1.5K','2K','4K','8K'];
 function parse(value){
   const text=value.trim().toLowerCase().replace(/나노\s+바나나/g,'나노바나나').replace(/해피\s*완\s*프라임/g,'해피완프라임').replace(/(시|씨)\s*드?\s*댄스/g,'시댄스').replace(/(\d+)\s+(초|seconds?|secs?|s)\b/gi,'$1s').replace(/(\d+)\s+초/g,'$1초');
   const specs={terms:[],seconds:[],res:[]};
   for(const term of text.split(/\s+/).filter(Boolean)){
     const res=qualities.find(r=>r.toLowerCase()===term);
     if(res) specs.res.push(res);
     else if(/^\d+(초|seconds?|secs?|s)$/.test(term))specs.seconds.push(parseInt(term,10));
     else if(/^(오디오|소리|audio|sound)$/.test(term))specs.audio=true;
     else if(/^(참조|참고|레퍼런스|reference|ref)$/.test(term))specs.ref=true;
     else specs.terms.push(shelf.clean(term));
   }
   return specs
 }
 // The quick list follows the studio's model button. A full selector remains
 // available for comparisons or for small viewports where overlays hit the keyboard.
 function positionQuick(anchor){
   const rect=(anchor.closest('.lab-modelhead')||anchor).getBoundingClientRect(),w=302,edge=10,gap=7;
   const adjacent=!!anchor.closest('.lab-video')&&rect.right+w+gap<innerWidth-edge;
   const above=rect.top-edge-gap,below=innerHeight-rect.bottom-edge-gap;
   const h=Math.min(448,adjacent?innerHeight-2*edge:Math.max(above,below));
   const top=adjacent?Math.max(edge,Math.min(rect.top,innerHeight-edge-h)):above>below?rect.top-gap-h:rect.bottom+gap;
   const left=adjacent?rect.right+gap:Math.max(edge,Math.min(rect.left,innerWidth-w-edge));
   for(const [name,value] of Object.entries({top,left,h,w}))pop.style.setProperty('--m11-'+name,Math.round(value)+'px')
 }
   function matches(m,spec){
     const key=shelf.clean(m.name+' '+m.id+' '+m.company);
     return spec.terms.every(q=>/^magi[0-9]*$/.test(q)?shelf.clean(m.id).startsWith(q):key.includes(q))&&spec.seconds.every(s=>m.seconds.includes(s))&&spec.res.every(r=>m.res.includes(r))&&(!spec.audio||m.audio)&&(!spec.ref||hasImage(m))
   }
 function lookup(query){const spec=parse(query);return catalog7.filter(m=>matches(m,spec))}
 // Switching media from the model list should restore the same settings as
 // the Image/Video tabs. Explicit search terms and filters take precedence.
 function studioDefaults(base,kind){
   if(base.mode===kind)return base;
   return {...base,resolution:'',duration:kind==='video'?8:5,...modes9[kind]};
 }
 function pick(m,query){
   const spec=parse(query);
   if(!matches(m,spec))return;
   remember(m.id);returnAd=false;
   const base=studioDefaults(work,m.kind);
   work=shelf.normalize({...base,mode:m.kind,model:m.name,resolution:spec.res[0]||base.resolution,duration:spec.seconds[0]||base.duration});
   go('studio')
 }
 function open(initial='all'){
   const browse=initial==='browse',isGraph=route==='canvas'&&!browse,base=isGraph?canvasRecipe():{...work};
   if(!base)return toast(t('작품 노드를 먼저 추가하세요.','Add an output first.'));
   const anchor=route==='studio'&&initial==='all'?$$('[data-a="sv:models"]').find(el=>el.matches(':focus')&&el.offsetWidth)||$$('[data-a="sv:models"]').find(el=>el.offsetWidth):null;
   let quick=!!(anchor&&anchor.offsetWidth&&innerWidth>=810&&innerHeight>=550);
   let kind=browse?'all':base.mode,filter=initial==='fresh'?'fresh':'all',selected=browse?'':shelf.picked(base).id;
   let quality='',duration='',sound=false,ref=false,choices=[],spec;
   const title=browse?t('모델 둘러보기','Browse models'):t('모델 선택','Choose a model');
   const head='<div class="sv-tools"><div class="sv-tabs"></div><label class="'+(browse?'h9-search':'')+'">'+ico('Search',17)+'<input type="search" autocomplete="off" maxlength="90" placeholder="'+(quick?t('모델 검색','Search models'):t('모델, 제작사, 4K, 15초','Model, provider, 4K, 15s'))+'" aria-label="'+t('모델 검색','Find a model')+'"></label></div>';
   modal(title,'<section class="sv-sheet">'+head+'<div class="sv-filters'+(browse?' h9-tags':'')+'"></div><div class="sv-scroll" role="group" aria-label="'+t('모델 목록','Models')+'"></div>'+(browse?'':'<div class="sv-foot"><span aria-live="polite"></span><button type="button" id="sv-done"></button></div>')+'</section>','sv-modal m11');
   const list=$('.sv-scroll'),tabs=$('.sv-tabs'),filters=$('.sv-filters'),done=$('#sv-done'),input=$('.sv-tools input'),heading=$('#pop .mhead h2');
   heading.id='m11-title';pop.setAttribute('aria-labelledby',heading.id);
   pop.addEventListener('close',()=>pop.removeAttribute('aria-labelledby'),{once:true});
   if(quick){
     pop.classList.add('m11-quick');
     const expand=document.createElement('button');
     expand.className='m11-expand';expand.type='button';expand.title=t('전체 모델과 필터','All models and filters');expand.setAttribute('aria-label',expand.title);expand.innerHTML=ico('SlidersHorizontal',17);
     $('.sv-tools').append(expand);
     const align=()=>{if(quick&&pop.open)positionQuick(anchor)};
     const onResize=()=>{if(innerWidth<810||innerHeight<550)expand.click();else align()};
     const release=()=>{window.removeEventListener('resize',onResize);quick=false;pop.classList.remove('m11-quick');expand.remove()};
     expand.onclick=()=>{release();paint();input.focus({preventScroll:true})};
     window.addEventListener('resize',onResize);pop.addEventListener('close',release,{once:true});
     align()
   }
   function clear(){quality=duration='';sound=ref=false;filter='all'}
   function filtersUI(){
     const all=catalog7.filter(m=>kind==='all'||m.kind===kind);
     const group=(browse?['all','image','video']:['image','video']);
     tabs.innerHTML=group.map(k=>'<button data-kind="'+k+'" data-ninefilter="'+k+'" aria-pressed="'+(kind===k)+'">'+(k==='all'?'':ico(k==='image'?'Image':'Video',16))+kindName(k)+' <small>'+catalog7.filter(m=>k==='all'||m.kind===k).length+'</small></button>').join('');
     const pick=(key,name,options,value)=>'<label class="m11-spec" data-set="'+!!value+'"><select data-spec="'+key+'" aria-label="'+name+'">'+opts([['',name],...options],value)+'</select><span aria-hidden="true">'+esc(options.find(o=>o[0]===value)?.[1]||name)+ico('ChevronDown',13)+'</span></label>';
     const resolutions=qualities.filter(q=>all.some(m=>m.res.includes(q))).map(q=>[q,q]);
     const times=[...new Set(all.flatMap(m=>m.seconds))].sort((a,b)=>a-b).map(n=>[''+n,n+t('초','s')]);
     const chip=(k,name,on,icon='')=>'<button data-sieve="'+k+'" '+(k==='fresh'?'data-ninefilter="fresh" ':'')+'aria-pressed="'+on+'" title="'+name+'" aria-label="'+name+'">'+(icon?ico(icon,16):'')+'<span>'+name+'</span>'+'</button>';
     filters.innerHTML=chip('all',t('전체','All'),filter==='all'&&!quality&&!duration&&!sound&&!ref)+chip('fresh',t('신규 ','New ')+all.filter(m=>m.fresh).length,filter==='fresh')+chip('liked',t('즐겨찾기','Saved'),filter==='liked','Star')+chip('recent',t('최근 선택','Recent'),filter==='recent','Clock3')+
     '<i class="m11-sep"></i>'+pick('resolution',t('해상도','Resolution'),resolutions,quality)+(kind!=='image'?pick('seconds',t('길이','Duration'),times,duration):'')+chip('ref',t('이미지 입력','Image input'),ref)+(kind!=='image'?chip('audio',t('오디오','Audio'),sound,'AudioLines'):'');
   }
   function draft(m){
     const state=isGraph?base:studioDefaults(base,m.kind);
     return shelf.normalize({...state,mode:m.kind,model:m.name,resolution:quality||spec.res[0]||state.resolution,duration:+duration||spec.seconds[0]||state.duration})
   }
   function quickRow(m,on){
     const audio=m.audio?'<i aria-label="'+t('오디오','Audio')+'" title="'+t('오디오','Audio')+'">'+ico('AudioLines',14)+'</i>':'';
     const meta=[m.res.at(-1),m.kind==='image'?shelf.info(m):shelf.info(m).split(' · ').find(v=>/^\d/.test(v))].filter(Boolean);
     return '<article class="sv-line" data-current="'+on+'"><button class="sv-item" data-model-id="'+m.id+'" aria-pressed="'+on+'">'+shelf.mark(m)+'<div><strong>'+esc(m.name)+'</strong>'+audio+(m.fresh?'<em>NEW</em>':'')+'<p>'+meta.map(x=>'<b>'+esc(x)+'</b>').join('')+'</p></div>'+(on?ico('Check',16):'')+'</button></article>'
   }
   function row(m){
     const on=selected===m.id, star=saved.includes(m.id);
     if(quick)return quickRow(m,on);
     const parts=shelf.info(m).split(' · '), max=m.res.at(-1);
     const meta=[m.company,...parts].map(v=>v===t('오디오','Audio')?'<i class="m11-audio" title="'+v+'" aria-label="'+v+'">'+ico('AudioLines',15)+'</i>':'<i>'+esc(v)+'</i>').join('');
     return '<article class="sv-line" data-current="'+on+'"><button class="sv-item'+(browse?' h9-result':'')+'" data-model-id="'+m.id+'" '+(browse?'':'aria-pressed="'+on+'"')+'>'+shelf.mark(m)+'<div><strong>'+esc(m.name)+'</strong>'+(m.fresh?'<em>NEW</em>':'')+'<p>'+meta+(max?'<i class="m11-mini">'+esc(max)+'</i>':'')+'</p></div><aside class="m11-col">'+(max?'<b title="'+esc(m.res.join(' · '))+'">'+esc(max)+'</b>':'')+(browse?'<small>'+kindName(m.kind)+ico('ArrowUpRight',14)+'</small>':on?ico('Check',16):'')+'</aside></button><button class="sv-pin" data-pin="'+m.id+'" aria-label="'+esc(m.name)+' '+t('즐겨찾기','Save model')+'" aria-pressed="'+star+'">'+ico('Star',18)+'</button></article>'
   }
   function empty(){
     const other=kind==='image'?'video':'image';
     const alt=kind==='all'||!input.value.trim()?0:catalog7.filter(m=>m.kind===other&&matches(m,spec)).length;
     const fallback=alt?'<button class="sv-unfilter" data-alt="'+other+'">'+kindName(other)+' '+alt+t('개 보기',' found')+ico('ArrowRight',16)+'</button>':'';
     const hint=filter==='liked'&&!saved.length?t('모델 옆의 별을 눌러 자주 쓰는 모델을 저장하세요.','Star a model to keep it here.'):filter==='recent'&&!recent.length?t('모델을 선택하면 여기에 표시됩니다.','Models you use will appear here.'):t('조건에 맞는 모델이 없습니다.','No models match these settings.');
     return '<div class="sv-none"><p>'+hint+'</p>'+fallback+'<button data-reset-models class="sv-unfilter">'+t('검색 조건 초기화','Clear filters')+'</button></div>'
   }
   function paint(keep=false){
     const before=list.scrollTop;
     spec=parse(input.value);
     const all=catalog7.filter(m=>kind==='all'||m.kind===kind);
     choices=all.filter(m=>(filter==='all'||filter==='fresh'&&m.fresh||filter==='liked'&&saved.includes(m.id)||filter==='recent'&&recent.includes(m.id))&&(!quality||m.res.includes(quality))&&(!duration||m.seconds.includes(+duration))&&(!ref||hasImage(m))&&(!sound||m.audio)&&matches(m,spec));
     if(filter==='recent')choices.sort((a,b)=>recent.indexOf(a.id)-recent.indexOf(b.id));
     if(!browse&&!choices.some(m=>m.id===selected))selected=choices[0]?.id||'';
     const picks=['seedream-5.5','nano-banana-3','nano-banana-2.1','seedance-2.6','magi-2.5','happywan-prime','kling-4.5-preview'];
     const featured=choices.filter(m=>picks.includes(m.id)&&(kind!=='all'||!['nano-banana-2.1','kling-4.5-preview'].includes(m.id)));
     if(choices.length===all.length&&filter==='all'&&!input.value.trim()&&featured.length){
       const heading=v=>'<h3 class="m11-group">'+v+'</h3>';
       list.innerHTML=heading(t('추천 모델','Recommended'))+featured.map(row).join('')+heading(t('다른 모델','More models'))+choices.filter(m=>!featured.includes(m)).map(row).join('')
     }else list.innerHTML=choices.map(row).join('')||empty();
     list.scrollTop=keep?before:0;
     heading.innerHTML=title+' <span class="sv-total" aria-live="polite">'+choices.length+' / '+all.length+'</span>';
     if(!browse){
       const m=choices.find(x=>x.id===selected), cfg=m&&draft(m);
       const detail=cfg?[cfg.ratio,cfg.resolution,kind==='video'?cfg.duration+t('초','s'):''].filter(Boolean).join(' · '):'';
       $('.sv-foot span').innerHTML='<b>'+esc(m?.name||t('선택할 모델이 없습니다','No model selected'))+'</b>'+(cfg?'<small>'+esc(detail)+'</small>':'');
       done.textContent=t('모델 적용','Apply model');done.disabled=!m
     }
   }
   function commit(m){
     if(!m)return;
     if(isGraph&&JSON.stringify(base)!==JSON.stringify(canvasRecipe())){closePop();return toast(t('노드를 다시 선택해 주세요.','Reselect the output.'))}
     const {model,mode,duration,ratio,resolution,requestAudio}=draft(m);
     const patch={model,mode,duration,ratio,resolution};
     if(!isGraph&&mode==='video'&&m.audio)patch.requestAudio=!!requestAudio;
     closePop();
     if(isGraph){
       if(!applyCanvas(patch))return toast(t('노드를 확인해 주세요.','Check the node.'));
       agent.render();$('.bgx-selected .sv-pick')?.focus({preventScroll:true})
     }else if(browse){
       returnAd=false;Object.assign(work,patch);go('studio')
     }else{
       const edit=$('.c6-edit'),pos=edit?.scrollTop||0,scroll=$('.lab-scroll')?.scrollTop||0,openSections=$$('.c6-edit details[open]').map(x=>x.id);
       Object.assign(work,patch);
       if(base.mode!==mode)go('studio');else draw();
       for(const key of openSections){const section=document.getElementById(key);if(section)section.open=true}
       if(edit&&$('.c6-edit'))$('.c6-edit').scrollTop=pos;
       if(scroll&&$('.lab-scroll'))$('.lab-scroll').scrollTop=scroll;
       const resume=anchor?.classList.contains('lab-model')?$('.lab-model'):$('.sv-studio');
       if(resume?.offsetWidth)resume.focus({preventScroll:true})
     }
     remember(m.id)
   }
   const focus=(el)=>{el?.focus({preventScroll:true});el?.scrollIntoView({block:'nearest',inline:'nearest'})};
   filtersUI();paint();list.querySelector('[data-current=true]')?.scrollIntoView({block:'nearest'});
   input.oninput=()=>paint();
   input.onkeydown=e=>{
     if(e.isComposing||e.altKey||e.metaKey||e.ctrlKey)return;
     if(e.key==='ArrowDown'){e.preventDefault();focus(list.querySelector('[data-current=true] .sv-item')||list.querySelector('.sv-item'))}
     if(e.key==='Enter'&&choices.length===1){e.preventDefault();commit(choices[0])}
   };
   list.onkeydown=e=>{
     if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
     const column=$$(e.target.matches('.sv-pin')?'.sv-pin':'.sv-item',list),i=column.indexOf(e.target);
     if(i<0)return;
     e.preventDefault();focus(column[e.key==='Home'?0:e.key==='End'?column.length-1:Math.max(0,Math.min(column.length-1,i+(e.key==='ArrowDown'?1:-1)))])
   };
   filters.onchange=e=>{
     const {spec}=e.target.dataset;
     if(!spec)return;
     if(spec==='resolution')quality=e.target.value;else duration=e.target.value;
     filtersUI();paint();focus(filters.querySelector('[data-spec="'+spec+'"]'))
   };
   $('.sv-sheet').onclick=e=>{
     const btn=e.target.closest('button');if(!btn)return;
     const {kind:k,sieve,modelId,pin,alt}=btn.dataset;
     if(btn.hasAttribute('data-reset-models')){clear();input.value='';selected=browse?'':shelf.picked(base).id;filtersUI();paint();return focus(input)}
     if(k||alt){
       clear();kind=k||alt;selected=!browse&&kind===base.mode?shelf.picked(base).id:'';
       filtersUI();paint();return focus(alt?list.querySelector('.sv-item'):tabs.querySelector('[aria-pressed=true]'))
     }
     if(sieve){
       if(sieve==='all')clear();
       else if(sieve==='audio')sound=!sound;
       else if(sieve==='ref')ref=!ref;
       else filter=filter===sieve?'all':sieve;
       filtersUI();paint();return focus(filters.querySelector('[data-sieve="'+sieve+'"]'))
     }
     if(pin){
       saved=saved.includes(pin)?saved.filter(id=>id!==pin):[pin,...saved];storeIt('starModels',saved);
       paint(true);return focus(list.querySelector('[data-pin="'+pin+'"]')||list.querySelector('.sv-pin')||filters.querySelector('[data-sieve=liked]'))
     }
     if(modelId){
       if(browse||quick)return commit(choices.find(x=>x.id===modelId));
       selected=modelId;paint(true);return focus(list.querySelector('[data-model-id="'+modelId+'"]'))
     }
     if(btn===done)commit(choices.find(x=>x.id===selected))
   };
   if(innerWidth>900||quick)input.focus({preventScroll:true})
 }
 function remember(id){if(!ids.has(id))return;recent=[id,...recent.filter(x=>x!==id)].slice(0,12);storeIt('recentModels',recent)}
 return {open,lookup,pick}
})();
