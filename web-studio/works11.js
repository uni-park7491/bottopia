/* Standalone library and viewer, sharing the editor's existing asset registry. */
;(()=>{
  const label=a=>a.type==='video'?t('영상','Video'):t('이미지','Image');
  const type=a=>a.recipe?t('저장한 시안','Draft'):a.blob?t('내 파일','File'):t('예시','Sample');
  const token=s=>String(s||'').normalize('NFC').toLowerCase().replace(/\s+/g,'');
  const shortDate=a=>a.savedAt?new Date(a.savedAt).toLocaleDateString(lang==='ko'?'ko-KR':'en-US',{month:'short',day:'numeric'}):'';
  const starTitle=on=>on?t('북마크 해제','Remove bookmark'):t('북마크','Bookmark');

  const listing=()=>thumbMode==='samples'?creativePool(false):thumbMode==='saved'?bookmarks.slice().reverse().map(get).filter(Boolean):personal;
  let view='',lastID='',search='',kind='all',sort='recent',model='',days='';
  let size=Number(readStore('librarySize',1)),native=!!readStore('libraryAspect',false);
  if(![0,1,2].includes(size))size=1;
  const choices=()=>[['all',t('내 작업','My work')],['saved',t('북마크','Bookmarks')],['samples',t('예시 소재','Samples')]];
  function fresh(){kind='all';sort='recent';search='';days=model=''}
  function preferences(all){
    const models=[...new Set(all.map(a=>a.model).filter(Boolean))];
    const period=all.some(a=>a.savedAt);
    const dateRow=period?'<label>'+t('저장 시점','File date')+'<select id="wk-period">'+opts([['',t('전체 기간','All dates')],['1',t('최근 24시간','Last 24 hours')],['7',t('최근 7일','Last 7 days')],['30',t('최근 30일','Last 30 days')]],days)+'</select></label>':'';
    const modelRow=models.length?'<label>'+t('모델','Model')+'<select id="wk-model">'+opts([['',t('전체 모델','All models')],...models],model)+'</select></label>':'';
    const title=t('보기와 필터','View & filters');
    return '<details class="wk-options"><summary title="'+title+'" aria-label="'+title+'">'+ico('SlidersHorizontal',17)+'</summary><div class="wk-fly"><div><b>'+title+'</b><button id="wk-reset">'+t('초기화','Reset')+'</button></div>'+
    modelRow+dateRow+'<label>'+t('표시 비율','Thumbnails')+'<select id="wk-aspect">'+opts([['square',t('정사각형','Square')],['native',t('원본 비율','Original')]],native?'native':'square')+'</select></label>'+
    '<label>'+t('크기','Size')+'<input id="wk-size" aria-label="'+t('타일 크기','Tile size')+'" type="range" min="0" max="2" step="1" value="'+size+'"></label></div></details>'
  }
  function applyView(){
    const box=$('.wk-grid');
    box.classList.toggle('wk-native',native);
    box.dataset.size=size;
    const ctl=$('.wk-options summary');
    if(ctl)ctl.classList.toggle('wk-active',!!(days||model));
    const sizeControl=$('#wk-size');
    if(sizeControl)sizeControl.setAttribute('aria-valuetext',t(['작게','보통','크게'],['Small','Medium','Large'])[size]);
  }
  function installPreferences(){
    const fly=$('.wk-options');
    if(!fly)return;
    fly.onkeydown=e=>{if(e.key==='Escape'){fly.open=false;$('summary',fly).focus()}};
    fly.onfocusout=e=>{if(e.relatedTarget&&!fly.contains(e.relatedTarget))fly.open=false};
    const el=$('#wk-model');
    if(el)el.onchange=e=>{model=e.target.value;refresh()};
    const dates=$('#wk-period');
    if(dates)dates.onchange=e=>{days=e.target.value;refresh()};
    $('#wk-size').oninput=e=>{size=+e.target.value;storeIt('librarySize',size);applyView()};
    $('#wk-aspect').onchange=e=>{native=e.target.value==='native';storeIt('libraryAspect',native);applyView()};
    $('#wk-reset').onclick=()=>{size=1;native=false;storeIt('librarySize',size);storeIt('libraryAspect',native);fresh();library();$('.wk-options summary')?.focus()};
  }
  document.addEventListener('pointerdown',e=>{
    if(route!=='library')return;
    const menu=$('.wk-options[open]');if(menu&&!menu.contains(e.target))menu.open=false
  });
  function tile(a){
    const on=bookmarks.includes(a.id),isV=a.type==='video',name=esc(nameOf(a));
    const source=isV&&(a.poster?.startsWith('data:image')||a.poster?.startsWith('/boto/'))?
    '<video class="fill" muted playsinline loop preload="none" poster="'+a.poster+'" data-play9="'+a.id+'"></video>':media(a).replace('<img ','<img loading="lazy" ');
    const desc=a.temporary?t('이 탭에만 저장','This tab only'):a.recipe?a.model||type(a):a.blob?shortDate(a):a.ratio;
    return '<article class="wk-item"><div class="wk-frame"><button class="art" data-a="inspect:'+a.id+'" aria-label="'+name+'">'+source+
      (isV?'<span>'+ico('Play',13)+clock8(a.duration)+'</span>':'')+'</button>'+
      ib('star:'+a.id,'Bookmark',starTitle(on),'wk-star','aria-pressed="'+on+'"')+'</div>'+
      '<div class="wk-foot">'+'<button type="button" data-id="'+a.id+'" class="wk-name" title="'+name+'">'+name+'</button>'+
      '<span>'+esc(desc)+'</span>'+ib('reuse:'+a.id,'ArrowUpRight',t('스튜디오에서 열기','Open in Studio')+' · '+name,'wk-go')+'</div></article>'
  }
  // Only one data-a="inspect" per item. Keep arrow-key stepping in the visible grid.
  function grid(items){
    const el=$('.wk-grid');el.innerHTML=items.map(tile).join('');
    for(const b of $$('.wk-name',el)){
      b.onclick=()=>inspect(get(b.dataset.id))
    }
  }
  function refresh(){
    const earliest=days?Date.now()-Number(days)*86400000:0;
    const items=listing(),q=token(search),list=items.filter(a=>(!model||a.model===model)&&(!days||a.savedAt>=earliest)&&(kind==='all'||kind===a.type||kind==='draft'&&a.recipe||kind==='file'&&a.blob&&!a.recipe)&&(!q||[a.e,a.k,a.name,a.model,a.p,a.q,a.prompt].some(x=>token(x).includes(q))));
    if(sort==='name')list.sort((a,b)=>nameOf(a).localeCompare(nameOf(b),lang,{numeric:true}));
    else if(sort==='old')list.reverse();
    grid(list);applyView();
    $('.wk-count').textContent=list.length.toLocaleString();
    $('.wk-zero').hidden=!!list.length;
    $$('.wk-filters button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===kind))
  }
  function shelfEmpty(){
    const saved=thumbMode==='saved',demo=['27','night','55','119','16','166'].map(get);
    $('.wk-main').innerHTML='<div class="wk-welcome">'+ico(saved?'Bookmark':'FolderOpen',28)+
    '<h2>'+(saved?t('마음에 드는 작품을 모아 보세요','Keep your favorite work here'):t('첫 작업을 시작하세요','Start your first project'))+'</h2><p>'+
    (saved?t('작품 오른쪽 위의 북마크를 누르면 여기에 저장됩니다.','Choose the bookmark in the top right of a work to save it here.'):t('이미지나 영상을 끌어다 놓거나 스튜디오에서 시안을 저장하세요.','Drop an image or video here, or save a draft from Studio.'))+'</p><div>'+
    (saved?btn('openGallery',t('작품 둘러보기','Explore works'),'wk-btn','Images'):btn('v6:image',t('이미지 만들기','Create image'),'wk-btn','Image')+btn('v6:video',t('영상 만들기','Create video'),'wk-btn','Film'))+'</div></div>'+
    '<div class="wk-suggest"><h2>'+t('리믹스할 예시 소재','Samples to remix')+'</h2>'+btn('lib:samples',t('전체 보기','View all')+ico('ChevronRight',15),'wk-more')+'</div><div class="wk-grid"></div>';
    grid(demo)
  }
  library=function(){
    if(view!==thumbMode||personal[0]?.id!==lastID)fresh();
    view=thumbMode;lastID=personal[0]?.id;
    const all=listing();
    if(model&&!all.some(a=>a.model===model))model='';
    if(days&&!all.some(a=>a.savedAt))days='';
    app.innerHTML='<div class="wrap lib wk"><header class="wk-header"><h1>'+t('보관함','Library')+'</h1><div class="wk-tabs">'+
    choices().map(([v,l])=>btn('lib:'+v,l,'wk-tab','','aria-pressed="'+(v===thumbMode)+'"')).join('')+
    '</div>'+btn('upload:library',t('업로드','Upload'),'wk-new','Upload')+'</header><div class="wk-main"></div></div>';
    if(!all.length)return shelfEmpty();
    const types=[['all',t('전체','All')],['image',t('이미지','Images')],['video',t('영상','Videos')]];
    if(view==='all')types.push(['draft',t('시안','Drafts')],['file',t('업로드','Uploads')]);
    const order=[['recent',view==='samples'?t('추천순','Featured'):t('최신순','Newest')],['name',t('이름순','Name')]];
    if(view!=='samples')order.push(['old',t('오래된순','Oldest')]);
    const hint=all.some(a=>a.model)?t('이름, 모델, 프롬프트 검색','Search names, models, prompts'):t('이름, 프롬프트 검색','Search names and prompts');
    const placeholder=t('작품 검색','Search works');
    $('.wk-main').innerHTML='<div class="wk-tools"><div class="wk-filters">'+types.map(([k,l])=>'<button type="button" data-kind="'+k+'">'+l+'</button>').join('')+
    '<span class="wk-count" aria-live="polite"></span></div><label class="wk-search">'+ico('Search',16)+'<input type="search" aria-label="'+hint+'" placeholder="'+placeholder+'" title="'+hint+'" maxlength="100" value="'+esc(search)+'"></label>'+
    '<label class="wk-sort"><select aria-label="'+t('정렬 기준','Sort by')+'">'+opts(order,sort)+'</select>'+ico('ChevronDown',16)+'</label>'+preferences(all)+'</div>'+
    '<div class="wk-grid"></div><div class="wk-zero" hidden><p>'+t('조건에 맞는 작품이 없습니다.','No matching works.')+'</p><button type="button" class="wk-btn">'+t('검색 초기화','Clear filters')+'</button></div>';
    installPreferences();
    $('.wk-search input').oninput=e=>{search=e.target.value;refresh()};
    $('.wk-sort select').onchange=e=>{sort=e.target.value;refresh()};
    $('.wk-filters').onclick=e=>{if(e.target.dataset.kind){kind=e.target.dataset.kind;refresh()}};
    $('.wk-zero button').onclick=()=>{fresh();library();$('.wk-search input')?.focus()};
    refresh()
  };
  async function copyPrompt(value,b){
    const status=$('.wk-status',pop);
    try{
      await navigator.clipboard.writeText(value);
      b.innerHTML=ico('Check',16)+t('복사됨','Copied');
      setTimeout(()=>{b.innerHTML=ico('Copy',16)+t('복사','Copy')},1800)
    }catch{
      if(!b.isConnected)return;
      const node=$('.wk-text',pop),r=document.createRange(),sel=getSelection();
      r.selectNodeContents(node);sel.removeAllRanges();sel.addRange(r);
      status.textContent=t('선택한 문장을 직접 복사하세요.','Copy the selected text manually.')
    }
  }
  inspect=function(a){
    if(!a)return;
    const all=$$('[data-a^="inspect:"]',app),i=all.findIndex(b=>b.dataset.a==='inspect:'+a.id);
    pop.dataset.current=a.id;
    const nav=i>=0&&all.length>1?'<div class="wk-steps">'+ib('switchWork:prev','ChevronLeft',t('이전 작품','Previous work'),'wk-step')+'<span>'+(i+1)+' / '+all.length+'</span>'+ib('switchWork:next','ChevronRight',t('다음 작품','Next work'),'wk-step')+'</div>':'';
    const visual=media(a,'wk-media',true).replace('<video ','<video controls '),p=promptOf(a),isV=a.type==='video',on=bookmarks.includes(a.id);
    const facts=[label(a),isV?clock8(a.duration):'',a.blob&&!a.recipe?'':a.ratio,shortDate(a)].filter(Boolean);
    const model=a.recipe?[a.model||a.recipe.model,a.recipe.resolution].filter(Boolean).join(' · '):'';
    const edit=a.recipe&&get(a.recipe.id)?t('이어서 편집','Resume editing'):a.blob?t('스튜디오에서 열기','Open in Studio'):t('리믹스하기','Remix in Studio');
    modal(esc(nameOf(a)),'<div class="wk-body"><div class="wk-display">'+visual+'</div><section class="wk-info">'+
    '<div class="wk-spec"><span>'+type(a)+'</span><button type="button" class="wk-enlarge" aria-pressed="false" aria-label="'+t('크게 보기','Larger preview')+'">'+ico('Expand')+'</button><button type="button" class="wk-mark" aria-label="'+starTitle(on)+'" aria-pressed="'+on+'">'+ico('Bookmark')+'</button>'+
    (a.blob?ib('file8:'+a.id,'Download',t('파일 받기','Download file'),'wk-get'):'')+'</div>'+
    '<div class="wk-data">'+facts.map(v=>'<span>'+esc(v)+'</span>').join('')+'<span class="wk-resolution" hidden></span></div>'+
    (model?'<div class="wk-model">'+t('시안 설정','Draft settings')+' <b>'+esc(model)+'</b></div>':'')+
    (p?'<div class="wk-caption"><b>'+t('프롬프트','Prompt')+'</b><button type="button" class="wk-copy" aria-live="polite">'+ico('Copy',16)+t('복사','Copy')+'</button></div><div class="wk-text" tabindex="0">'+esc(p)+'</div><small class="wk-status" role="status"></small>':'')+
    (a.temporary?'<small>'+t('이 탭에만 저장됩니다. 파일을 내려받으세요.','This tab only. Download a copy before closing.')+'</small>':'')+
    '<div class="wk-actions">'+btn('reuse:'+a.id,edit,'wk-new','Pencil')+(!isV?btn('make6:animate-'+a.id,t('영상으로 만들기','Animate image'),'wk-btn','Film'):'')+
    btn('useNode:'+a.id,t('캔버스에서 열기','Open in Canvas'),'wk-btn','Workflow')+
    btn('dx-art:'+a.id,t('이 소재로 광고 시작','Plan an ad with this'),'wk-plan','Megaphone')+'</div></section></div>','wide view8 wk-view');
    $('.mhead h2',pop).insertAdjacentHTML('afterend',nav);
    const el=$('.wk-media',pop),size=$('.wk-resolution',pop);
    el.setAttribute('aria-label',nameOf(a));if(!isV)el.alt=nameOf(a);
    for(const btn of $$('.wk-spec button',pop))btn.title=btn.getAttribute('aria-label');
    const measure=()=>{const w=el.naturalWidth||el.videoWidth,h=el.naturalHeight||el.videoHeight;if(w&&h){size.hidden=false;size.textContent=w+' × '+h}};
    el.addEventListener(isV?'loadedmetadata':'load',measure,{once:true});measure();
    $('.wk-mark',pop).onclick=e=>{
      const b=e.currentTarget;act('star:'+a.id);
      const yes=bookmarks.includes(a.id);
      b.setAttribute('aria-pressed',yes);b.setAttribute('aria-label',starTitle(yes));b.title=starTitle(yes);b.focus({preventScroll:true});
      if(!yes&&(route==='library'&&thumbMode==='saved'||!$('[data-a="inspect:'+a.id+'"]',app)))$('.wk-steps',pop)?.remove()
    };
    $('.wk-enlarge',pop).onclick=e=>{
      const large=pop.classList.toggle('wk-large');
      e.currentTarget.setAttribute('aria-pressed',large);
      e.currentTarget.setAttribute('aria-label',large?t('원래 크기','Restore size'):t('크게 보기','Larger preview'));
      e.currentTarget.title=e.currentTarget.getAttribute('aria-label');pop.scrollTop=0
    };
    if(p)$('.wk-copy',pop).onclick=e=>copyPrompt(p,e.currentTarget)
  }
})();
