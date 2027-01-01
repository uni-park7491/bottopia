// Bottopia. Browser-only shot notation. No generative services are called here.
const t=(kr,en)=>typeof document!=='undefined'&&document.documentElement.lang?.startsWith('en')?en:kr;
function esc(value) {
  return String(value).replace(/[<>&'"]/g,x=>'&#'+x.charCodeAt(0)+';');
}
const opts=(pairs,selected)=>pairs.map(([value,label])=>
  '<option value="'+esc(value)+'"'+(value===selected?' selected':'')+'>'+esc(label)+'</option>').join('');
function ico(key,size=16) {
  const lines={
    ArrowRight:'M4 12H20M13 5L20 12L13 19',ArrowLeft:'M20 12H4M11 5L4 12L11 19',ArrowUpRight:'M6 18L18 6M6 6H18V18',
    Plus:'M4 12H20M12 4V20',Trash2:'M4 6H20M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17',
    Copy:'M8 8H21V21H8ZM4 16H3V3H16V4',Pencil:'M3 21L4 16L17 3L21 7L8 20ZM14 6L18 10',
    FolderOpen:'M3 19V4H10L13 7H20V9M3 20L6 11H22L19 20Z',
    Upload:'M4 16V20H20V16M12 15V3M6 9L12 3L18 9',Download:'M4 16V20H20V16M12 3V15M6 9L12 15L18 9',
    CircleAlert:'M12 3L22 21H2ZM12 10V14M12 17V17.2',CircleDot:'M12 2V7M12 17V22M2 12H7M17 12H22',
    Play:'M6 4L20 12L6 20Z',Pause:'M8 4V20M16 4V20',Check:'M4 13L9 18L20 6',
    FileText:'M5 3H14L19 8V21H5ZM14 3V8H19M9 12H15M9 16H14'
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${lines[key]||lines.FileText}"/></svg>`;
}
function dialog(title,html,root) {
  const element=document.createElement('dialog');
  element.className='dr-dialog';
  element.innerHTML=`<header><h2>${title}</h2><button type="button" aria-label="${t('닫기','Close')}">×</button></header>${html}`;
  element.querySelector('header button').onclick=()=>element.close();
  element.onclose=()=>element.remove();
  root.append(element);element.showModal();return element;
}


const director = (() => {
  const prefix = 'cutloop.direction.v1.';
  const activeKey = prefix+'last';
  const version = 'cutloop-shots/1';
  const labels = {
    size:[['wide','와이드','Wide'],['full','풀 샷','Full shot'],['medium','미디엄','Medium'],['close','클로즈업','Close-up'],['detail','디테일','Detail']],
    angle:[['level','눈높이','Eye level'],['low','로우 앵글','Low angle'],['high','하이 앵글','High angle'],['over','수직 부감','Overhead'],['dutch','더치 앵글','Dutch angle']],
    move:[['still','고정','Static'],['push','줌 인','Zoom in'],['pull','줌 아웃','Zoom out'],['pan','가로 이동','Pan'],['track','인물 추적','Tracking'],['arc','반원 이동','Arc']],
    gaze:[['left','왼쪽','Left'],['right','오른쪽','Right'],['front','정면','Forward'],['back','뒤쪽','Away'],['down','아래','Down']],
    plate:[['grid','스튜디오','Studio'],['dusk','황혼','Dusk'],['night','밤','Night'],['day','주광','Daylight']],
  };
  const lenses=[18,24,35,50,85,100,135];
  const formats=['16:9','9:16','1:1'];
  const readable=(field,value)=>{const v=labels[field].find(a=>a[0]===value);return t(v[1],v[2])};
  const n2=x=>String(x).padStart(2,'0');
  const code=n=>n2(Math.floor(n/60))+':'+n2(n%60);
  const total=cuts=>cuts.reduce((sum,x)=>sum+x.duration,0);
  const fov=lens=>Math.round(360*Math.atan(18/lens)/Math.PI);
  const defaultShot=()=>({scene:0,actor:0,action:'',end:'',line:'',duration:6,lens:35,size:'medium',angle:'level',move:'still',gaze:'right',sx:28,sy:57,ex:54,ey:52});
  function create(sample=false){
    const p={format:version,title:t('새 프로젝트','Untitled project'),style:'',ratio:'16:9',cast:[{name:'',look:''}],places:[{name:'',setting:'',plate:'grid'}],cuts:[defaultShot()]};
    if(!sample)return p;
    p.title=t('막차가 떠난 뒤','After the last train');
    p.style=t('손으로 그린 셀 애니메이션, 짙은 남색 그림자와 호박빛 반사광','Hand-drawn cel animation, navy shadows and amber reflections');
    p.cast[0]={name:t('연우','Yeon'),look:t('짧은 검은 머리, 노란 우비, 왼손에 빨간 우산','Short black hair, yellow raincoat, red umbrella in left hand')};
    p.places[0]={name:t('역 앞 골목','Station alley'),setting:t('비가 갠 밤, 화면 오른쪽에서 간판 불빛이 들어온다.','After a night shower. Neon light falls from screen right.'),plate:'night'};
    p.cuts=[
      {...defaultShot(),action:t('골목을 달리다 멀리서 들리는 방울 소리에 멈춘다.','Runs down the alley, stopping at a distant chime.'),end:t('우산을 내리고 오른쪽을 본다.','Lowers umbrella and looks right.'),size:'wide',lens:24,move:'track',sx:18,sy:63,ex:49,ey:58},
      {...defaultShot(),action:t('젖은 신발 옆에서 은빛 열쇠를 발견한다.','Spots a silver key next to a wet shoe.'),end:t('오른손을 열쇠 쪽으로 뻗는다.','Reaches for the key with the right hand.'),duration:4,lens:50,angle:'high',gaze:'down',move:'push',sx:49,sy:58,ex:59,ey:69},
      {...defaultShot(),action:t('열쇠를 쥐자 골목 끝 가로등이 차례로 켜진다.','Takes the key. Streetlights come on one by one.'),end:t('손을 편 채 고개를 든다.','Opens hand and looks up.'),duration:5,size:'close',lens:85,angle:'low',sx:59,sy:69,ex:62,ey:44},
    ];
    return p;
  }
  // Reconstruct values rather than merging uploaded JSON into application state.
  function decode(rawText){
    if(typeof rawText!=='string'||rawText.length>2000000)throw Error('size');
    const obj=JSON.parse(rawText);
    function check(ok){if(!ok)throw Error('invalid shot list')}
    function text(v,max=500){check(typeof v==='string'&&v.length<=max);return v}
    function int(n,min,max){check(Number.isInteger(n)&&n>=min&&n<=max);return n}
    function one(v,list){check(list.includes(v));return v}
    function option(v,k){return one(v,labels[k].map(o=>o[0]))}
    function list(v){check(Array.isArray(v)&&v.length>0&&v.length<=100);return v}
    check(obj?.format===version);
    const cast=list(obj.cast).map(c=>({name:text(c.name,80),look:text(c.look)}));
    const places=list(obj.places).map(p=>({name:text(p.name,80),setting:text(p.setting),plate:option(p.plate,'plate')}));
    const cuts=list(obj.cuts).map(c=>({
      scene:int(c.scene,0,places.length-1),actor:int(c.actor,0,cast.length-1),action:text(c.action,1000),end:text(c.end),line:text(c.line),
      duration:int(c.duration,4,30),lens:one(c.lens,lenses),size:option(c.size,'size'),angle:option(c.angle,'angle'),move:option(c.move,'move'),gaze:option(c.gaze,'gaze'),
      sx:int(c.sx,0,100),sy:int(c.sy,0,100),ex:int(c.ex,0,100),ey:int(c.ey,0,100),
    }));
    return {format:version,title:text(obj.title,100),style:text(obj.style),ratio:one(obj.ratio,formats),cast,places,cuts};
  }
  function continuity(p,i){
    const current=p.cuts[i],prev=p.cuts[i-1];
    if(!prev||prev.actor!==current.actor||prev.scene!==current.scene)return [];
    const warnings=[];
    if(Math.hypot(current.sx-prev.ex,current.sy-prev.ey)>15)warnings.push(t('시작 위치가 이전 컷의 끝과 달라요.','Start is away from the previous end mark.'));
    if((current.ex-current.sx)*(prev.ex-prev.sx)<-100)warnings.push(t('이전 컷과 이동 방향이 반대예요.','Screen direction reverses.'));
    if(['left','right'].includes(prev.gaze)&&['left','right'].includes(current.gaze)&&prev.gaze!==current.gaze)warnings.push(t('시선이 반대편으로 바뀌어요.','The eyeline switches sides.'));
    return warnings;
  }
  function summary(p,i,video=true){
    const c=p.cuts[i],a=p.cast[c.actor],b=p.places[c.scene],prev=p.cuts[i-1];
    const same=prev&&prev.scene===c.scene&&prev.actor===c.actor;
    const position=(x,y)=>t('왼쪽에서 '+x+'%, 위에서 '+y+'%',x+'% from left, '+y+'% from top');
    const fields=[
      p.style, [a.name,a.look].filter(Boolean).join(' · '),[b.name,b.setting].filter(Boolean).join(' · '),
      [p.ratio,readable('size',c.size),c.lens+' mm',readable('angle',c.angle),t('시선 ','Gaze ')+readable('gaze',c.gaze)].join(' · '),
      same&&prev.end?t('이전 컷의 마지막 동작 · ','Match the last frame · ')+prev.end:'',
      video?code(0)+'–'+code(c.duration)+' · '+readable('move',c.move)+' · '+position(c.sx,c.sy)+' → '+position(c.ex,c.ey):position(c.sx,c.sy),
      c.action,
      video&&c.line?t('대사 · ','Dialogue · ')+c.line:'',
      video&&c.end?t('마지막 프레임 · ','Final frame · ')+c.end:'',
    ];
    return fields.filter(Boolean).join('\n');
  }
  function shotList(p){
    let start=0;
    return [p.title+' · '+p.ratio+' · '+code(total(p.cuts)),...p.cuts.map((c,i)=>{
      const time=code(start)+' – '+code(start+c.duration);start+=c.duration;
      return ['S'+n2(c.scene+1)+' / C'+n2(i+1)+'　'+time,summary(p,i),...continuity(p,i).map(w=>'! '+w)].join('\n');
    })].join('\n\n');
  }
  function download(p,format){
    const file=document.createElement('a');
    file.download=(p.title.replace(/[^\p{L}\p{N} ._-]/gu,'').trim().slice(0,64)||'Bottopia')+'-shots.'+format;
    file.href=URL.createObjectURL(new Blob([format==='json'?JSON.stringify(p,null,2):shotList(p)],{type:format==='json'?'application/json':'text/plain;charset=utf-8'}));
    file.click();setTimeout(()=>URL.revokeObjectURL(file.href),3000);
  }
  const memory=new Map();
  let currentId,selected=0;
  function startProject(p,id=Array.from(crypto.getRandomValues(new Uint8Array(18)),n=>n.toString(16).padStart(2,'0')).join('')){
    if(id!==currentId)selected=0;
    currentId=id;memory.set(id,p);
  }
  function openLocal(id){
    if(!/^[0-9a-f-]{36}$/i.test(id||''))return false;
    const project=memory.get(id)||decode(localStorage.getItem(prefix+id));
    startProject(project,id);return true;
  }
  function restore(){
    if(currentId)return;
    try{if(openLocal(localStorage.getItem(activeKey)))return}catch{}
    startProject(create(true));
  }
  function field(id,label,value,limit=80,rows=0){
    const attr='data-field="'+id+'" maxlength="'+limit+'"';
    return `<label><span>${label}</span>${rows?'<'+'textarea '+attr+' rows="'+rows+'">'+esc(value)+'</textarea>':'<input '+attr+' value="'+esc(value)+'">'}</label>`;
  }
  function select(id,label,choices,chosen){
    return `<label><span>${label}</span><select data-field="${id}">${opts(choices,String(chosen))}</select></label>`;
  }
  function button(action,label,icon='',cls='',disabled=false){
    return `<button type="button" data-dir="${action}" class="${cls}" aria-label="${esc(label)}" title="${esc(label)}" ${disabled?'disabled':''}>${icon?ico(icon,16):''}<span>${esc(label)}</span></button>`;
  }
  function mount(app,mode,onTransfer,onSwitch){
    restore();
    const anime=mode==='anime';
    const root=document.createElement('div');root.className='dr-studio';
    app.replaceChildren(root);
    const $=(query,scope=root)=>scope.querySelector(query);
    let pop,noticeTimer;
    const toast=message=>{
      let note=$('.dr-notice');
      if(!note){note=document.createElement('div');note.className='dr-notice';note.setAttribute('role','status');root.append(note)}
      note.textContent=message;clearTimeout(noticeTimer);
      noticeTimer=setTimeout(()=>note.remove(),4000);
    };
    function modal(title,html){pop=dialog(title,html,root)}
    function closePop(){pop?.close()}

    let p=memory.get(currentId),cursor=0,playback=null,selection='start',saved=false,drag=null,proof='video';
    const shot=()=>p.cuts[selected];
    const actor=()=>p.cast[shot().actor],place=()=>p.places[shot().scene];
    const names={anime:t('애니메 스튜디오','Anime Studio'),director:t('디렉터 모드','Director mode')};
    const cName=i=>'C'+n2(i+1);
    const groupTitle=(label,extra='')=>`<div class="dr-row dr-group"><h2>${label}</h2>${extra}</div>`;
    const file=()=>$('#dr-file',root);
    function persist(){
      try{
        localStorage.setItem(prefix+currentId,JSON.stringify(p));
        localStorage.setItem(activeKey,currentId);saved=true;
      }catch{saved=false}
      const status=$('.dr-state',root);
      if(status){status.textContent=saved?t('이 브라우저에 저장됨','Saved in this browser'):t('저장 공간 부족 · 파일로 내보내세요','Storage unavailable · export a copy');status.classList.toggle('dr-warn',!saved)}
    }
    function stop(){
      if(playback)cancelAnimationFrame(playback);
      playback=null;
      const b=$('[data-dir="play"]',root);if(b){b.innerHTML=ico('Play',15);b.ariaLabel=t('동선 재생','Play blocking')}
    }
    function setup(){
      const c=shot();
      const opt=(key,label)=>select(key,label,labels[key].map(([v,k,e])=>[v,t(k,e)]),c[key]);
      return `<div class="dr-inspector">
        ${groupTitle(anime?t('캐릭터','Character'):t('카메라','Camera'))}
        ${anime?`<div class="dr-add">${select('actor',t('등장인물','Cast'),p.cast.map((a,i)=>[String(i),a.name||t('인물 ','Character ')+n2(i+1)]),c.actor)}${button('actor+',t('인물 추가','Add character'),'Plus','dr-icon',p.cast.length>=100)}</div>
          ${field('name',t('이름','Name'),actor().name)}
          ${field('look',t('외모 · 의상 · 소품','Appearance · wardrobe · props'),actor().look,500,3)}
          ${groupTitle(t('배경','Setting'))}
          <div class="dr-add">${select('scene',t('장면','Scene'),p.places.map((b,i)=>[String(i),'S'+n2(i+1)+' · '+(b.name||t('새 장면','New scene'))]),c.scene)}${button('scene+',t('장면 추가','Add scene'),'Plus','dr-icon',p.places.length>=100)}</div>
          ${field('location',t('장소','Location'),place().name)}
          ${field('setting',t('시간대 · 조명 · 배경','Time · lighting · background'),place().setting,500,2)}
          ${field('style',t('작품 전체의 작화 방식','Visual style for all shots'),p.style,500,2)}
          <p class="dr-hint">${t('같은 인물과 장면을 쓰는 컷에 함께 반영됩니다.','Edits apply to every shot using this character or scene.')}</p>`:
          `<div class="dr-2">${select('lens',t('렌즈','Lens'),lenses.map(x=>[String(x),x+' mm']),c.lens)}${opt('size',t('샷 크기','Framing'))}
            ${opt('angle',t('카메라 각도','Angle'))}${opt('move',t('카메라 움직임','Movement'))}
            ${opt('gaze',t('시선','Eyeline'))}${select('ratio',t('화면 비율','Format'),formats.map(x=>[x,x]),p.ratio)}</div>
          <p class="dr-hint">${t('35mm 풀프레임 기준 수평 화각','Full-frame horizontal field of view')} <b id="dr-fov">${fov(c.lens)}°</b></p>
          ${groupTitle(t('인물 동선','Blocking'))}
          <div class="dr-2">${['sx','sy','ex','ey'].map((k,i)=>`<label><span>${i<2?t('시작 ','Start '):t('종료 ','End ')}${i%2?'Y':'X'} · <output id="dr-${k}">${c[k]}%</output></span><input type="range" data-field="${k}" min="0" max="100" value="${c[k]}"></label>`).join('')}</div>
          <p class="dr-hint">${t('구도 화면에서 시작점과 종료점을 직접 움직일 수 있어요.','Drag the start and end marks directly in the viewfinder.')}</p>
          ${groupTitle(t('장면','Scene'))}
          ${select('scene',t('배경','Location'),p.places.map((b,i)=>[String(i),'S'+n2(i+1)+' · '+b.name]),c.scene)}
          ${select('actor',t('인물','Character'),p.cast.map((a,i)=>[String(i),a.name||t('인물 ','Character ')+n2(i+1)]),c.actor)}
          ${button('other',t('인물·배경 편집','Edit cast and scene'),'Pencil','dr-text')}`}
      </div>`;
    }
    function rail(){
      return `<aside class="dr-rail">
        ${groupTitle(t('샷리스트','Shot list'),'<span class="dr-meta" id="dr-total"></span>')}
        <div id="dr-items"></div>
        <div class="dr-row dr-addcuts">${button('add',t('컷 추가','Add shot'),'Plus','',p.cuts.length>=100)}${button('dup',t('컷 복제','Duplicate shot'),'Copy','dr-icon',p.cuts.length>=100)}</div>
      </aside>`;
    }
    function stage(){
      const c=shot();
      return `<section class="dr-stage">
        <div class="dr-row dr-top"><strong>${cName(selected)}　<span id="dr-time"></span></strong>
          <div>${button('prev',t('앞으로 이동','Move earlier'),'ArrowLeft','dr-icon',!selected)}
          ${button('next',t('뒤로 이동','Move later'),'ArrowRight','dr-icon',selected===p.cuts.length-1)}
          ${button('del',t('컷 삭제','Delete cut'),'Trash2','dr-icon',p.cuts.length===1)}</div>
        </div>
        <div class="dr-monitor">
          <div class="dr-map" data-ratio="${p.ratio}" style="--ratio:${p.ratio.split(':')[0]/p.ratio.split(':')[1]}">
            <div id="dr-plate"></div>
            <div id="dr-grid"></div>
            <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path id="dr-path" fill="none" stroke="#e1ff8d" vector-effect="non-scaling-stroke" stroke-width="2" stroke-dasharray="5 4"/></svg>
            <div id="dr-person" aria-hidden="true">${ico('CircleDot',18)}</div>
            <button data-mark="start" aria-label="${t('시작점','Start mark')}">A</button><button data-mark="end" aria-label="${t('종료점','End mark')}">B</button>
            <span id="dr-frame-label"></span><small>${t('동선 도식','Blocking guide')}</small>
          </div>
        </div>
        <div class="dr-row dr-play">
          <button data-dir="play" aria-label="${t('동선 재생','Play blocking')}">${ico('Play',15)}</button>
          <span id="dr-position"></span>
          <input type="range" data-seek min="0" max="1000" step="1" value="0" aria-label="${t('컷 재생 위치','Shot position')}">
          <span class="dr-meta" id="dr-length"></span>
        </div>
        <div class="dr-2 dr-mark">
          <div class="dr-row">${button('start',t('시작점 A','Start A'))}${button('end',t('종료점 B','End B'))}</div>
          ${select('plate',t('장면 참고 배경','Scene reference'),labels.plate.map(([v,k,e])=>[v,t(k,e)]),place().plate)}
        </div>
        <div class="dr-form">
          <label class="dr-duration"><span>${t('컷 길이','Duration')}　<output id="dr-dur"></output></span><input type="range" min="4" max="30" step="1" data-field="duration" value="${c.duration}"></label>
          ${field('action',t('이 컷의 행동','Action'),c.action,1000,2)}
          <div class="dr-2">${field('end',t('끝 동작 · 다음 컷으로 연결','End pose · carry forward'),c.end,500,2)}${field('line',t('대사','Dialogue'),c.line,500,2)}</div>
        </div>
        <div id="dr-check"></div>
      </section>`;
    }
    function render(){
      stop();cursor=0;drag=null;selection='start';
      root.innerHTML=`<header class="dr-header">
        <div class="dr-id">
          <h1>${names[mode]}</h1>
          <input data-field="title" aria-label="${t('프로젝트 이름','Project name')}" maxlength="100" value="${esc(p.title)}" placeholder="${t('프로젝트 이름','Project name')}">
          <span class="dr-state" role="status"></span>
        </div>
        <div class="dr-row">${button('other',names[anime?'director':'anime'],'ArrowUpRight','dr-text')}${button('new',t('새 프로젝트','New project'),'Plus','dr-icon')}
        ${button('open',t('열기','Open'),'FolderOpen')}${button('export',t('내보내기','Export'),'Download')}</div>
        <input type="file" id="dr-file" accept=".json,application/json" hidden>
      </header>
      <div class="dr-layout">${rail()}${stage()}${setup()}</div>
      <section class="dr-delivery">
        ${groupTitle(t('선택한 컷의 지시문','Shot prompt'),'<div class="dr-row">'+button('image',t('이미지','Image'))+button('video',t('영상','Video'))+'</div>')}
        <div class="dr-out"><pre id="dr-prompt"></pre>
        <div>${button('copy',t('복사','Copy'),'Copy')}${button('send',t('작업으로 열기','Open in Studio'),'ArrowUpRight','dr-go')}</div></div>
      </section>`;
      refresh();
      const active=$('#dr-items [aria-current]',root),list=$('#dr-items',root);
      list.scrollTop=Math.max(0,active.offsetTop-list.offsetTop-120);
      list.scrollLeft=Math.max(0,active.offsetLeft-list.offsetLeft-30);
      const board=$('.dr-map',root);
      const position=e=>{
        if(drag===null)return;
        const rect=board.getBoundingClientRect();
        const x=Math.round(100*Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width)));
        const y=Math.round(100*Math.max(0,Math.min(1,(e.clientY-rect.top)/rect.height)));
        shot()[selection[0]+'x']=x;shot()[selection[0]+'y']=y;updateMap();updateContinuity();updatePrompt();
      };
      board.onkeydown=e=>{
        const mark=e.target.dataset.mark;
        if(!mark)return;
        if(['Enter',' '].includes(e.key)){selection=mark;cursor=mark==='end'?1:0;updateMap();return}
        if(!['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(e.key))return;
        e.preventDefault();stop();selection=mark;
        const key=mark[0]+(['ArrowUp','ArrowDown'].includes(e.key)?'y':'x');
        shot()[key]=Math.max(0,Math.min(100,shot()[key]+(['ArrowUp','ArrowLeft'].includes(e.key)?-1:1)*(e.shiftKey?5:1)));
        refresh();persist();
      };
      board.onpointerdown=e=>{
        if(e.button!==0||drag!==null)return;
        stop();selection=e.target.closest('[data-mark]')?.dataset.mark||selection;
        drag=e.pointerId;cursor=selection==='end'?1:0;
        board.setPointerCapture(e.pointerId);position(e);
      };
      board.onpointermove=e=>{if(e.pointerId===drag)position(e)};
      board.onlostpointercapture=()=>{drag=null;persist()};
      file().onchange=async()=>{
        const f=file().files?.[0];if(!f)return;
        file().value='';
        try{
          if(f.size>4000000)throw Error();
          const loaded=decode(await f.text());
          if(!root.isConnected)return;
          startProject(loaded);p=loaded;render();
        }catch{toast(t('올바른 Bottopia 샷리스트 JSON 파일을 선택해 주세요.','Choose a valid Bottopia shot list JSON.'))}
      };
      persist();
    }
    function updateMap(){
      const c=shot(),map=$('.dr-map',root);
      const [rw,rh]=p.ratio.split(':').map(Number);
      map.style.setProperty('--ratio',String(rw/rh));
      const plate=$('#dr-plate',root);
      const image=place().plate;
      plate.dataset.src=image;
      const shade={high:'20%',low:'80%',over:'0%',level:'50%',dutch:'50%'}[c.angle];
      plate.style.backgroundPosition='center '+shade;
      $('#dr-grid',root).style.setProperty('--horizon',shade);
      const scale=1+Math.max(0,c.lens-35)/175;
      plate.style.setProperty('--focus',scale);
      $('#dr-path',root).setAttribute('d','M'+c.sx+' '+c.sy+' L'+c.ex+' '+c.ey);
      for(const key of ['start','end']){
        const el=$('[data-mark="'+key+'"]',root);
        const left=c[key[0]+'x'],top=c[key[0]+'y'];
        el.style.left='clamp(14px,'+left+'%,calc(100% - 14px))';
        el.style.top='clamp(14px,'+top+'%,calc(100% - 14px))';
        el.setAttribute('aria-pressed',String(selection===key));
        $('[data-dir="'+key+'"]',root).setAttribute('aria-pressed',String(selection===key));
      }
      for(const key of ['sx','sy','ex','ey']){
        const out=$('#dr-'+key,root);if(out){out.textContent=c[key]+'%';$('[data-field="'+key+'"]',root).value=c[key]}
      }
      $('#dr-frame-label',root).textContent=[c.lens+' mm',readable('size',c.size),readable('angle',c.angle)].join('   /   ');
      if(!anime)$('#dr-fov',root).textContent=fov(c.lens)+'°';
      paint();
    }
    function paint(){
      const c=shot(),v=cursor;
      const pip=$('#dr-person',root),plate=$('#dr-plate',root);
      pip.style.left=(c.sx+(c.ex-c.sx)*v)+'%';pip.style.top=(c.sy+(c.ey-c.sy)*v)+'%';
      const scale={wide:.7,full:.9,medium:1.15,close:1.5,detail:2}[c.size];
      pip.style.transform='translate(-50%,-50%) scale('+scale+')';
      const z=c.move==='push'?v:c.move==='pull'?1-v:c.move==='still'?0:.5;
      const x=c.move==='pan'?12*(.5-v):c.move==='track'?(c.sx-c.ex)*v*.1:c.move==='arc'?8*Math.cos(v*Math.PI):0;
      plate.style.transform='translateX('+x+'%) rotate('+(c.angle==='dutch'?-8:0)+'deg) scale(calc(var(--focus) * '+(1.14+z*.35)+'))';
      $('#dr-position',root).textContent=(v*c.duration).toFixed(1)+'s';
      $('[data-seek]',root).value=Math.round(v*1000);
    }
    function play(){
      if(playback){stop();return}
      if(cursor>=1)cursor=0;
      const b=$('[data-dir="play"]',root);b.innerHTML=ico('Pause',15);b.ariaLabel=t('일시 정지','Pause');
      const start=performance.now()-cursor*shot().duration*1000;
      function frame(now){
        cursor=Math.min(1,Math.max(0,(now-start)/(shot().duration*1000)));paint();
        if(cursor<1)playback=requestAnimationFrame(frame);else stop();
      }
      playback=requestAnimationFrame(frame);
    }
    function updatePrompt(){
      $('#dr-prompt',root).textContent=summary(p,selected,proof==='video');
      for(const key of ['video','image'])$('[data-dir="'+key+'"]',root).setAttribute('aria-pressed',String(key===proof));
      $('[data-dir="send"] span',root).textContent=proof==='video'?t('영상 작업으로 열기','Open video editor'):t('이미지 작업으로 열기','Open image editor');
      $('[data-dir="send"]',root).setAttribute('aria-label',$('[data-dir="send"] span',root).textContent);
    }
    function updateContinuity(){
      const prev=p.cuts[selected-1],c=shot(),same=prev&&prev.scene===c.scene&&prev.actor===c.actor;
      const warnings=continuity(p,selected);
      $('#dr-check',root).innerHTML=`<div class="dr-row"><strong>${t('컷 연결','Continuity')}</strong>${same?button('match',t('이전 끝점에 맞추기','Match last mark'),'Check','dr-text'):''}</div>
        <p>${same?esc(prev.end)||t('이전 컷의 끝 동작을 입력해 주세요.','Add the previous shot’s end pose.'):prev?t('장면이나 인물이 바뀌는 컷입니다.','Scene or character changes here.'):t('첫 컷의 끝 동작은 다음 컷의 지시문에 이어집니다.','Your final pose carries to the next matching shot.')}</p>
        ${warnings.map(w=>'<p class="dr-warn">'+ico('CircleAlert',14)+w+'</p>').join('')}`;
    }
    function refresh(){
      const c=shot(),time=total(p.cuts.slice(0,selected));
      $('#dr-time',root).textContent=code(time)+' – '+code(time+c.duration);
      $('#dr-total',root).textContent=p.cuts.length+' / '+code(total(p.cuts));
      $('#dr-length',root).textContent=c.duration+'s';
      $('#dr-dur',root).textContent=c.duration+t('초','s');
      $('#dr-items',root).innerHTML=p.cuts.map((x,i)=>`<button type="button" data-dir="cut-${i}" ${selected===i?'aria-current="true"':''}>
        <span>S${n2(x.scene+1)}　<b>${cName(i)}</b>${continuity(p,i).length?ico('CircleAlert',14):''}<i>${x.duration}s</i></span>
        <strong>${esc(x.action)||t('동작 입력','Describe action')}</strong><small>${esc(p.cast[x.actor].name)} · ${x.lens} mm · ${readable('size',x.size)}</small>
      </button>`).join('');
      updateMap();updateContinuity();updatePrompt();
    }
    function edit(e){
      const key=e.target.dataset.field;
      if(e.target.hasAttribute('data-seek')){stop();cursor=+e.target.value/1000;paint();return}
      if(!key)return;
      const value=e.target.value;
      if(['title','style','ratio'].includes(key))p[key]=value;
      else if(key==='look'||key==='name')actor()[key]=value;
      else if(['location','setting','plate'].includes(key))place()[key==='location'?'name':key]=value;
      else if(['actor','scene','lens','duration','sx','sy','ex','ey'].includes(key))shot()[key]=+value;
      else if(Object.hasOwn(shot(),key))shot()[key]=value;
      if(key==='scene'||key==='actor'){render();return}
      if(key==='location'||key==='name'){
        const menu=$('[data-field="'+(key==='name'?'actor':'scene')+'"]',root);
        menu.selectedOptions[0].textContent=(key==='location'?'S'+n2(shot().scene+1)+' · ':'')+value;
      }
      if(['duration','sx','sy','ex','ey'].includes(key))stop();
      refresh();persist();
    }
    function projects(){
      const rows=new Map(memory);
      try{
        for(let i=0;i<localStorage.length;i++){
          const key=localStorage.key(i);if(!key?.startsWith(prefix)||key===activeKey)continue;
          const id=key.slice(prefix.length);
          if(!/^[0-9a-f-]{36}$/i.test(id)||rows.has(id))continue;
          try{rows.set(id,decode(localStorage.getItem(key)))}catch{}
        }
      }catch{}
      const list=[...rows];
      modal(t('프로젝트 열기','Open project'),`<div class="dr-projects">
        ${button('import',t('JSON 파일 가져오기','Import JSON'),'Upload')}
        ${list.map(([id,item],i)=>button('load-'+i,(item.title||t('제목 없음','Untitled'))+' · '+code(total(item.cuts)),currentId===id?'Check':'Folder')).join('')}
      </div>`);
      $('.dr-projects',pop).onclick=e=>{
        const key=e.target.closest('[data-dir]')?.dataset.dir;if(!key)return;
        closePop();
        if(key==='import')return file().click();
        const [id,project]=list[+key.slice(5)];
        startProject(project,id);p=project;render();
      };
    }
    function confirmAction(label,details,action){
      modal(esc(label),`<div class="dr-projects"><p>${esc(details)}</p>${button('confirm',label,'ArrowRight','dr-go')}</div>`);
      $('[data-dir="confirm"]',pop).onclick=()=>{closePop();action()};
    }
    function send(){
      if(!shot().action.trim()){
        toast(t('이 컷의 행동을 입력해 주세요.','Describe this shot’s action.'));
        $('[data-field="action"]',root).focus();return;
      }
      const c=shot(),draft=summary(p,selected,proof==='video');
      if(draft.length>5000){toast(t('지시문을 5,000자 이내로 줄여 주세요.','Shorten the prompt to 5,000 characters.'));return}
      const packet={mode:proof,prompt:draft,ratio:p.ratio,duration:c.duration};
      Promise.resolve().then(()=>onTransfer(packet)).catch(()=>toast(t('작업을 열지 못했습니다. 지시문을 복사해 주세요.','Could not open editor. Copy the prompt instead.')));
    }
    async function action(e){
      const key=e.target.closest('[data-dir]')?.dataset.dir;
      if(!key||e.target.closest('.dr-dialog'))return;
      if(key==='play')return play();
      if(key==='other')return onSwitch(anime?'director':'anime');
      if(key==='open')return projects();
      if(key==='new'){const next=create();startProject(next);p=next;render();$('[data-field=title]',root).select();return}
      if(key==='export'){
        modal(t('프로젝트 내보내기','Export project'),`<div class="dr-projects">${button('json',t('편집용 프로젝트 · JSON','Editable project · JSON'),'FileJson')}${button('txt',t('샷리스트와 지시문 · TXT','Shot list and prompts · TXT'),'FileText')}</div>`);
        $('.dr-projects',pop).onclick=e=>{const fmt=e.target.closest('[data-dir]')?.dataset.dir;if(fmt){download(p,fmt);closePop()}};return;
      }
      if(key==='image'||key==='video'){proof=key;updatePrompt();return}
      if(key==='send')return send();
      if(key==='copy'){
        try{await navigator.clipboard.writeText($('#dr-prompt',root).textContent);toast(t('지시문을 복사했습니다.','Prompt copied.'))}
        catch{const range=document.createRange();range.selectNodeContents($('#dr-prompt',root));const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);toast(t('선택한 지시문을 복사해 주세요.','Copy the selected prompt.'))}
        return;
      }
      if(key==='start'||key==='end'){stop();selection=key;cursor=key==='start'?0:1;updateMap();return}
      if(key==='match'){
        const prev=p.cuts[selected-1];if(!prev)return;
        shot().sx=prev.ex;shot().sy=prev.ey;refresh();persist();return;
      }
      if(key==='del'&&p.cuts.length>1){
        confirmAction(t('컷 삭제','Delete shot'),cName(selected)+' · '+shot().action,()=>{
          p.cuts.splice(selected,1);selected=Math.min(selected,p.cuts.length-1);render();
        });return;
      }
      if(key==='actor+'&&p.cast.length<100){shot().actor=p.cast.push({name:'',look:''})-1;render();$('[data-field=name]',root).focus();return}
      if(key==='scene+'&&p.places.length<100){shot().scene=p.places.push({name:'',setting:'',plate:'grid'})-1;render();$('[data-field=location]',root).focus();return}
      if(key==='prev'||key==='next'){
        const to=selected+(key==='prev'?-1:1);
        if(!p.cuts[to])return;
        [p.cuts[selected],p.cuts[to]]=[p.cuts[to],shot()];selected=to;
      }else if((key==='add'||key==='dup')&&p.cuts.length<100){
        const next={...shot()};
        if(key==='add')Object.assign(next,{action:'',end:'',line:'',sx:next.ex,sy:next.ey});
        p.cuts.splice(selected+1,0,next);selected++;
      }else if(key.startsWith('cut-'))selected=+key.slice(4);
      else return;
      render();
    }
    root.onclick=action;root.oninput=edit;
    root.ondrop=e=>{e.preventDefault();e.stopPropagation();toast(t('열기 메뉴에서 프로젝트 파일을 불러오세요.','Import projects from Open.'))};
    render();
    return ()=>{stop();clearTimeout(noticeTimer);pop?.close();root.remove()};

  }
  return {mount,create,decode,continuity,summary,shotList};
})();

export const shotPlan = Object.freeze({
  create:director.create, decode:director.decode, continuity:director.continuity,
  summary:director.summary, shotList:director.shotList
});
export function mountDirector(root,{mode='director',onTransfer,onModeChange}) {
  let cleanup;
  function change(next){
    if(onModeChange)return onModeChange(next);
    cleanup?.();
    cleanup=director.mount(root,next,onTransfer,change);
  }
  cleanup=director.mount(root,mode,onTransfer,change);
  return ()=>cleanup?.();
}
