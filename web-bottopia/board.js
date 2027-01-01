// CUTLOOP board. World coordinates are independent of the current screen.
// Stored projects contain editable text and settings, never uploaded media.
const W=272,H=220,PORT=101;
const types=['text','image','video'];
const ratios=['16:9','9:16','1:1'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const size=x=>new TextEncoder().encode(x).length;
const tr=(kr,en)=>typeof document!=='undefined'&&document.documentElement.lang.startsWith('en')?en:kr;
const name=type=>({text:tr('텍스트','Text'),image:tr('이미지','Image'),video:tr('영상','Video')})[type];
const key=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');
const degrees=board=>{
  const adjacent=new Map(board.nodes.map(n=>[n.id,[]]));
  const parent=new Map(board.nodes.map(n=>[n.id,[]]));
  for(const e of board.edges){adjacent.get(e.from).push(e.to);parent.get(e.to).push(e.from)}
  return {adjacent,parent};
};

function read(data){
  if(!data)return {title:tr('새 캔버스','New canvas'),nodes:[],edges:[]};
  if(typeof data.title!=='string'||data.title.length>160||!Array.isArray(data.nodes)||data.nodes.length>500||
    !Array.isArray(data.edges)||data.edges.length>2000||size(JSON.stringify(data))>2000000)throw Error(tr('캔버스 파일을 확인해 주세요.','Invalid board.'));
  const ids=new Set();
  for(const n of data.nodes){
    if(!n||typeof n.id!=='string'||!n.id||n.id.length>128||ids.has(n.id)||!types.includes(n.type)||typeof n.text!=='string'||
      !Number.isFinite(n.x)||!Number.isFinite(n.y))throw Error(tr('노드 형식이 잘못됐습니다.','Invalid node.'));
    ids.add(n.id);
  }
  for(const e of data.edges)if(!e||!ids.has(e.from)||!ids.has(e.to))throw Error(tr('연결을 확인해 주세요.','Invalid connection.'));
  return structuredClone(data);
}

function connect(board,from,to,beforeAdd) {
  const {adjacent}=degrees(board);
  if(!adjacent.has(from)||!adjacent.has(to)||from===to||adjacent.get(from).includes(to)||board.edges.length>=2000)return false;
  const seen=new Set(),stack=[to];
  while(stack.length){
    const id=stack.pop();
    if(id===from)return false;
    if(seen.has(id))continue;
    seen.add(id);stack.push(...adjacent.get(id));
  }
  beforeAdd?.();board.edges.push({id:key(),from,to});return true;
}

function promptFor(board,id){
  const {parent}=degrees(board),byId=new Map(board.nodes.map(n=>[n.id,n]));
  const done=new Set(),seen=new Set(),parts=[];
  function append(current){
    if(done.has(current))return;
    if(seen.has(current))throw Error(tr('순환 연결을 끊어 주세요.','Remove the circular connection.'));
    seen.add(current);
    for(const previous of parent.get(current))append(previous);
    const text=byId.get(current).text.trim();if(text)parts.push(text);
    seen.delete(current);done.add(current);
  }
  append(id);return parts.join('\n\n');
}

function arrange(board,vertical=false){
  const {adjacent,parent}=degrees(board);
  const count=new Map(),levels=new Map(),queue=[];
  for(const node of board.nodes){
    const n=parent.get(node.id).length;
    count.set(node.id,n);levels.set(node.id,0);if(!n)queue.push(node.id);
  }
  for(const id of queue)for(const next of adjacent.get(id)){
    levels.set(next,Math.max(levels.get(id)+1,levels.get(next)));
    count.set(next,count.get(next)-1);if(count.get(next)===0)queue.push(next);
  }
  const rows=new Map();
  for(const [i,n] of board.nodes.entries()){
    const col=board.edges.length?levels.get(n.id):i;
    const row=rows.get(col)||0;rows.set(col,row+1);
    n.x=(vertical?row:col)*(W+90);n.y=(vertical?col:row)*(H+70);
  }
  return board;
}

// Save the newest snapshot after an in-flight request settles. Never report a
// stale save as current. A rejected write stays pending for explicit retry.
function saveQueue(write,status,delay=350){
  let pending=null,inFlight=null,timer,failed=false;
  function flush(){
    clearTimeout(timer);
    if(inFlight)return inFlight;
    if(!pending)return Promise.resolve();
    inFlight=drain().finally(()=>{inFlight=null});
    return inFlight;
  }
  async function drain(){
    failed=false;
    while(pending!==null){
      const body=pending;pending=null;status('saving');
      try{
        if(size(body)>2000000)throw Error(tr('2MB 한도를 넘었습니다. 텍스트나 노드를 줄여 주세요.','Over 2 MB. Remove text or nodes.'));
        await write(JSON.parse(body));
      }catch(e){
        if(pending===null)pending=body;
        clearTimeout(timer);failed=true;status('error',e?.message);break;
      }
    }
    if(!failed)status('saved');
  }
  return {
    put(board){
      pending=JSON.stringify(board);
      clearTimeout(timer);
      if(!failed){status('pending');timer=setTimeout(flush,delay)}
    },
    flush,dirty:()=>!!pending||!!inFlight,failed:()=>failed
  };
}

export const boardGraph={read,connect,promptFor,arrange,saveQueue};
const paths={
  text:'M4 4H20M12 4V20M8 20H16',image:'M3 4H21V20H3ZM4 17L10 11L14 15L16 13L21 18M16 8H17V9H16Z',
  video:'M3 5H21V19H3ZM3 9H21M7 5V9M12 5V9M17 5V9M10 12L14 14L10 16Z',
  plus:'M4 12H20M12 4V20',minus:'M4 12H20',pointer:'M5 3L7 20L11 15L15 21L18 19L14 13L21 12Z',
  pan:'M12 2V22M2 12H22M9 5L12 2L15 5M9 19L12 22L15 19M5 9L2 12L5 15M19 9L22 12L19 15',
  undo:'M9 5L3 11L9 17M3 11H15Q21 11 21 17V19',redo:'M15 5L21 11L15 17M21 11H9Q3 11 3 17V19',
  fit:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',trash:'M4 6H20M6 6L7 21H17L18 6M9 6V3H15V6M10 10V17M14 10V17',
  copy:'M8 8H21V21H8ZM4 16H3V3H16V4',more:'M5 12H5.1M12 12H12.1M19 12H19.1',
  horizontal:'M2 9H8V15H2ZM16 9H22V15H16ZM8 12H16',vertical:'M9 2H15V8H9ZM9 16H15V22H9ZM12 8V16',
  send:'M4 12H20M13 5L20 12L13 19',down:'M4 16V20H20V16M12 3V15M6 9L12 15L18 9',
};
const icon=what=>`<svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="${what==='more'?3:1.7}" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[what]}"/></svg>`;
const button=(cmd,label,glyph=cmd,show=false)=>`<button type="button" data-bc="${cmd}" aria-label="${label}" title="${label}">${glyph?icon(glyph):''}${show?'<span>'+label+'</span>':''}</button>`;
const curve=(a,b)=>{
  const distance=clamp(Math.abs(b.x-a.x)*.55,55,300);
  return 'M'+a.x+' '+a.y+'C'+(a.x+distance)+' '+a.y+' '+(b.x-distance)+' '+b.y+' '+b.x+' '+b.y;
};

export function mountBoard(root,{data=null,onSave,onTransfer,localDraft=false}){
  const board=read(data);
  const host=document.createElement('section');host.className='clb';root.replaceChildren(host);
  const q=(s,r=host)=>r.querySelector(s);
  const mob=matchMedia('(max-width: 760px)').matches;
  let tool=mob?'pan':'pointer',hold=false,drag=null,pinch=null,pending=null,selected=new Set(),edge=-1,menuPoint=null;
  let noticeId,disposed=false,lastText='',lastEdit=0;
  const view={x:0,y:0,z:1},pointers=new Map(),elements=new Map();
  const history=[],future=[];
  const labels={
    pointer:tr('영역 선택','Select area'),pan:tr('화면 이동','Pan'),
    undo:tr('실행 취소','Undo'),redo:tr('다시 실행','Redo'),
    horizontal:tr('가로 정리','Arrange horizontally'),vertical:tr('세로 정리','Arrange vertically'),
    fit:tr('전체 보기','Fit all'),plus:tr('확대','Zoom in'),minus:tr('축소','Zoom out'),
    copy:tr('선택 복제','Duplicate'),trash:tr('선택 삭제','Delete selection'),more:tr('더 보기','More'),
    down:tr('캔버스 저장본 받기','Download board'),start:tr('텍스트 → 이미지 → 영상','Text → Image → Video'),
    image:tr('이미지 작업','Open image'),video:tr('영상 작업','Open video'),
  };
  const actionButton=(cmd,show=false)=>button(cmd,labels[cmd],cmd,show);
  const nodeButtons=()=>types.map(k=>button('add-'+k,name(k),k,true)).join('');
  host.innerHTML=`<div class="clb-head">
    <input maxlength="160" class="clb-title" placeholder="${tr('제목 없는 캔버스','Untitled board')}" aria-label="${tr('캔버스 이름','Canvas title')}">
    <button type="button" data-bc="save" aria-live="polite"></button>
    <div class="clb-group">${actionButton('undo')}${actionButton('redo')}${actionButton('horizontal')}${actionButton('vertical')}${actionButton('down')}${actionButton('more')}</div>
  </div>
  <div class="clb-surface" tabindex="0" aria-label="${tr('노드 캔버스','Node canvas')}">
    <div class="clb-world"><svg class="clb-lines" width="1" height="1"></svg><div class="clb-cards"></div></div>
    <div class="clb-intro">
      <h1>${tr('어떤 장면부터 시작할까요?','Where does your scene begin?')}</h1>
      <p>${tr('노드의 오른쪽 점에서 다음 노드의 왼쪽 점까지 연결하세요.','Connect the right dot to the left dot on another node.')}</p>
      ${button('start',labels.start,'plus',true)}
    </div>
    <div class="clb-top">
      <div class="clb-group">${actionButton('pointer')}${actionButton('pan')}</div>
      <div class="clb-group clb-add">${nodeButtons()}</div>
    </div>
    <div class="clb-selector" hidden></div>
    <div class="clb-menu" hidden></div>
    <div class="clb-message" role="status" hidden></div>
    <div class="clb-bottom">
      <div class="clb-group clb-zoom">${actionButton('minus')}<button type="button" data-bc="reset" title="100%">100%</button>${actionButton('plus')}${actionButton('fit')}</div>
      <div class="clb-group clb-chosen" hidden><span></span>${actionButton('copy')}${actionButton('trash')}</div>
    </div>
  </div>`;
  const surface=q('.clb-surface'),world=q('.clb-world'),lines=q('.clb-lines'),cards=q('.clb-cards'),title=q('.clb-title'),menu=q('.clb-menu'),save=q('[data-bc="save"]');
  title.value=board.title;
  const ev=new AbortController(),listen=(el,type,fn,opts={})=>el.addEventListener(type,fn,{...opts,signal:ev.signal});
  const node=id=>board.nodes.find(n=>n.id===id);
  const viewport=()=>({x:surface.clientWidth/2,y:surface.clientHeight/2});
  const local=e=>{const r=surface.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
  const point=p=>({x:(p.x-view.x)/view.z,y:(p.y-view.y)/view.z});
  const zoomTo=(p,z,anchor=point(p))=>{
    view.z=clamp(z,.12,2.4);view.x=p.x-anchor.x*view.z;view.y=p.y-anchor.y*view.z;transform();
  };
  function transform(){
    world.style.transform=`translate(${view.x}px,${view.y}px) scale(${view.z})`;
    const grid=view.z<.5?72:24;
    surface.style.backgroundSize=grid*view.z+'px '+grid*view.z+'px';
    surface.style.backgroundPosition=view.x+'px '+view.y+'px';
    q('[data-bc=reset]').textContent=Math.round(view.z*100)+'%';
  }
  function fit(){
    const pts=board.nodes,center=viewport();
    if(!pts.length){zoomTo(center,1,{x:0,y:0});return}
    const x=Math.min(...pts.map(n=>n.x)),y=Math.min(...pts.map(n=>n.y));
    const w=Math.max(...pts.map(n=>n.x))+W-x,h=Math.max(...pts.map(n=>n.y))+H-y;
    zoomTo(center,Math.min(1.05,(surface.clientWidth-64)/w,(surface.clientHeight-155)/h),{x:x+w/2,y:y+h/2});
  }
  function note(text){
    const el=q('.clb-message');el.textContent=text;el.hidden=!text;
    clearTimeout(noticeId);noticeId=setTimeout(()=>{el.hidden=true},3800);
  }
  function status(stage,error){
    if(disposed)return;
    save.dataset.status=stage;
    save.textContent=({idle:tr('저장','Save'),pending:tr('저장 대기','Pending'),saving:tr('저장 중','Saving'),saved:tr('저장됨','Saved'),error:tr('저장 재시도','Retry save')})[stage];
    if(localDraft&&stage==='idle')save.textContent=tr('기기 저장','Device');
    if(localDraft&&stage==='saved')save.textContent=tr('기기 저장됨','On device');
    save.title=error||(localDraft?tr('이 브라우저에 초안 저장','Save draft on this browser'):save.textContent);
    if(error)note(error);
  }
  status('idle');
  const queue=saveQueue(onSave,status);
  function remember(textId=''){
    const now=Date.now();
    if(!textId||textId!==lastText||now-lastEdit>750){
      history.push(JSON.stringify(board));
      while(history.length>32||history.reduce((n,s)=>n+s.length,0)>8000000)history.shift();
    }
    lastText=textId;lastEdit=now;future.length=0;
  }
  function changed(){queue.put(board);controls()}
  function undo(redo){
    const stack=redo?future:history;
    if(!stack.length)return;
    (redo?history:future).push(JSON.stringify(board));
    Object.assign(board,JSON.parse(stack.pop()));title.value=board.title;
    selected.clear();pending=null;edge=-1;lastText='';render();changed();
  }
  function controls(){
    for(const [key,stack] of [['undo',history],['redo',future]])q('[data-bc='+key+']').disabled=!stack.length;
    for(const key of ['pointer','pan'])q('[data-bc='+key+']').setAttribute('aria-pressed',String(key===tool));
    surface.classList.toggle('clb-pan',tool==='pan'||hold);
    q('.clb-intro').hidden=!!board.nodes.length;
    const chosen=q('.clb-chosen');chosen.hidden=!selected.size&&edge<0;
    q('[data-bc=copy]',chosen).hidden=edge>=0;
    q('span',chosen).textContent=edge>=0?tr('연결','Link'):selected.size+tr('개',' selected');
    for(const [id,el] of elements){el.classList.toggle('clb-current',selected.has(id));el.classList.toggle('clb-pending',pending===id)}
  }
  function wires(end){
    const map=new Map(board.nodes.map(n=>[n.id,n]));
    const curveFrom=(a,b)=>curve({x:a.x+W,y:a.y+PORT},b);
    lines.innerHTML=board.edges.map((e,i)=>{
      const b=map.get(e.to);const path=curveFrom(map.get(e.from),{x:b.x,y:b.y+PORT});
      return `<g data-edge="${i}" class="${i===edge?'clb-active':''}"><path d="${path}"/><path class="clb-hit" d="${path}"/></g>`;
    }).join('');
    if(end&&map.has(pending))lines.insertAdjacentHTML('beforeend','<path class="clb-temp" d="'+curveFrom(map.get(pending),end)+'"/>');
  }
  function place(n){
    elements.get(n.id).style.transform='translate('+n.x+'px,'+n.y+'px)';
  }
  function render(){
    elements.clear();cards.replaceChildren();
    for(const n of board.nodes){
      const el=document.createElement('article');
      el.className='clb-card';el.dataset.id=n.id;el.dataset.type=n.type;
      const number=board.nodes.indexOf(n)+1;
      const select=n.type==='text'?'':`<select data-prop="ratio" aria-label="${tr('비율','Ratio')}">${ratios.map(r=>'<option>'+r+'</option>').join('')}</select>`;
      const range=n.type==='video'?`<label><input type="range" data-prop="duration" aria-label="${tr('영상 길이','Clip duration')}" min="4" max="30"><output></output></label>`:'';
      const transfer=kind=>button('send-'+kind,labels[kind],'send',true);
      el.innerHTML=`<div class="clb-handle">${icon(n.type)}<b>${name(n.type)}</b><small>${String(number).padStart(2,'0')}</small>${actionButton('more')}</div>
        <button type="button" data-port="in" aria-label="${tr('입력 연결','Connect input')} ${number}"></button>
        <button type="button" data-port="out" aria-label="${tr('출력 연결','Connect output')} ${number}"></button>
        <textarea data-prop="text" maxlength="100000" aria-label="${name(n.type)} ${number}" placeholder="${n.type==='text'?tr('아이디어나 장면을 적어 주세요.','Describe the scene…'):tr('연결한 설명에 지시를 더해 보세요.','Add to the upstream prompt…')}"></textarea>
        <div class="clb-opts">${select}${range}</div><div class="clb-transfer">${n.type==='text'?transfer('image')+transfer('video'):transfer(n.type)}</div>`;
      if(n.meta?.title&&typeof n.meta.title==='string'){
        const heading=q('.clb-handle b',el);
        heading.textContent=n.meta.title;
        heading.title=n.meta.title;
      }
      q('textarea',el).value=n.text;
      if(select)q('select',el).value=ratios.includes(n.ratio)?n.ratio:'16:9';
      if(range){const inp=q('input',el);inp.value=n.duration||6;q('output',el).textContent=inp.value+'s'}
      elements.set(n.id,el);place(n);cards.append(el);
    }
    wires();controls();transform();
  }
  function add(type,p,source=null){
    if(board.nodes.length>=500)return note(tr('노드는 500개까지 가능합니다.','Limit of 500 nodes.'));
    remember();
    const pos=p||point(viewport());
    const n={id:key(),type,text:'',x:Math.round(pos.x-W/2),y:Math.round(pos.y-H/2),ratio:'16:9',duration:6};
    if(!p&&selected.size===1){
      const previous=node([...selected][0]);
      if(previous){n.x=previous.x+W+90;n.y=previous.y}
    }
    while(board.nodes.some(a=>Math.abs(a.x-n.x)<24&&Math.abs(a.y-n.y)<24)){n.x+=40;n.y+=48}
    board.nodes.push(n);
    if(source&&!connect(board,source,n.id))note(tr('연결 수를 확인하세요.','Check the number of connections.'));
    selected=new Set([n.id]);pending=null;edge=-1;render();changed();
    const posX=n.x*view.z+view.x,posY=n.y*view.z+view.y;
    if(posX<18||posX+W*view.z>surface.clientWidth-18||posY<74||posY+H*view.z>surface.clientHeight-64)
      zoomTo(viewport(),Math.min(1,(surface.clientWidth-42)/W),{x:n.x+W/2,y:n.y+H/2});
  }
  function start(){
    if(board.nodes.length)return;
    remember();
    const row=mob;
    board.nodes=types.map((type,i)=>({id:key(),type,text:'',x:row?0:i*(W+82),y:row?i*(H+68):0,ratio:'16:9',duration:6}));
    board.edges=board.nodes.slice(1).map((n,i)=>({id:key(),from:board.nodes[i].id,to:n.id}));
    selected.add(board.nodes[0].id);render();fit();changed();
  }
  function remove(){
    if(edge<0&&!selected.size)return;
    remember();
    if(edge>=0)board.edges.splice(edge,1);
    else{
      board.nodes=board.nodes.filter(n=>!selected.has(n.id));
      board.edges=board.edges.filter(e=>!selected.has(e.from)&&!selected.has(e.to));
    }
    selected.clear();pending=null;edge=-1;render();changed();
  }
  function duplicate(){
    if(!selected.size)return;
    const nodes=board.nodes.filter(n=>selected.has(n.id));
    const edges=board.edges.filter(e=>selected.has(e.from)&&selected.has(e.to));
    if(board.nodes.length+nodes.length>500||board.edges.length+edges.length>2000)return note(tr('복제할 수 있는 개수를 넘었어요.','Too many items to duplicate.'));
    remember();
    const fresh=new Map(nodes.map(n=>[n.id,key()]));
    board.nodes.push(...nodes.map(n=>({...n,x:n.x+42,y:n.y+58,id:fresh.get(n.id)})));
    board.edges.push(...edges.map(e=>({id:key(),from:fresh.get(e.from),to:fresh.get(e.to)})));
    selected=new Set(fresh.values());pending=null;edge=-1;render();changed();
  }
  function link(id){
    const from=pending;pending=null;
    if(from&&connect(board,from,id,()=>remember())){
      selected=new Set([id]);edge=-1;wires();controls();changed();note('');
    }else{controls();wires();note(tr('같은 노드·중복·순환 연결은 만들 수 없어요.','Cannot create self, duplicate or circular links.'))}
  }
  function target(el){return el?.closest('.clb-card')?.dataset.id}
  function choose(id,extend=false){
    if(!extend)selected.clear();
    if(id){if(selected.has(id)&&extend)selected.delete(id);else selected.add(id)}
    edge=-1;controls();wires();
  }
  function close(){menu.hidden=true;menuPoint=null}
  function open(p,id,source=null){
    if(id&&!selected.has(id))choose(id);
    if(!source)pending=null;
    menuPoint={position:point(p),source};
    menu.innerHTML=(id?actionButton('copy',true)+actionButton('trash',true):nodeButtons())+
      (!source?actionButton('horizontal',true)+actionButton('vertical',true)+actionButton('fit',true)+actionButton('down',true):'');
    menu.hidden=false;
    menu.style.left=clamp(p.x,8,Math.max(8,surface.clientWidth-menu.offsetWidth-8))+'px';
    menu.style.top=clamp(p.y,8,Math.max(8,surface.clientHeight-menu.offsetHeight-8))+'px';
    controls();
  }
  async function action(event){
    const trigger=event.target.closest('[data-bc]');if(!trigger)return;
    const cmd=trigger.dataset.bc,id=target(trigger),at=trigger.closest('.clb-menu')?menuPoint:null;
    close();
    if(cmd==='more'){
      const r=trigger.getBoundingClientRect();return open(local({clientX:r.left,clientY:r.bottom+6}),id);
    }
    if(cmd.startsWith('add-'))return add(cmd.slice(4),at?.position,at?.source||pending);
    if(cmd.startsWith('send-')){
      const mode=cmd.slice(5),n=node(id);
      try{
        const prompt=promptFor(board,id);
        if(!prompt)return note(tr('설명을 입력하거나 다른 노드를 연결하세요.','Enter a prompt or connect a node.'));
        if(prompt.length>5000)return note(tr('연결한 설명을 5,000자 이내로 줄여 주세요.','Shorten the combined prompt to 5,000 characters.'));
        if(queue.failed())return note(tr('저장에 실패했습니다. 이동 전에 저장을 재시도하거나 파일을 내려받아 주세요.','Retry saving or download a copy before leaving.'));
        if(queue.dirty())await queue.flush();
        if(queue.failed()||disposed)return;
        await onTransfer({mode,prompt,ratio:ratios.includes(n.ratio)?n.ratio:'16:9',duration:Number.isInteger(n.duration)?clamp(n.duration,4,30):6});
      }catch(e){note(e.message||tr('작업을 열 수 없습니다.','Could not open editor.'))}
      return;
    }
    if(cmd==='start')return start();
    if(cmd==='save'){
      if(!queue.dirty())queue.put(board);
      return queue.flush();
    }
    if(cmd==='down'){
      const a=document.createElement('a');
      a.download='Bottopia-board.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(board)],{type:'application/json'}));
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);return;
    }
    if(cmd==='copy')return duplicate();
    if(cmd==='trash')return remove();
    if(cmd==='undo'||cmd==='redo')return undo(cmd==='redo');
    if(cmd==='pointer'||cmd==='pan'){tool=cmd;controls();return}
    if(cmd==='fit')return fit();
    if(cmd==='horizontal'||cmd==='vertical'){remember();arrange(board,cmd==='vertical');render();fit();changed();return}
    if(['minus','plus','reset'].includes(cmd))zoomTo(viewport(),cmd==='reset'?1:view.z*(cmd==='plus'?1.25:.8));
  }
  const rect=q('.clb-selector'),center2=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const capture=e=>{surface.setPointerCapture(e.pointerId);if(e.cancelable)e.preventDefault()};
  function startDrag(e){
    if(e.button===2||e.target.closest('.clb-menu,.clb-intro,.clb-top,.clb-bottom,[data-bc]'))return;
    if(e.target.closest('.clb-card')&&e.button===1)e.preventDefault();
    close();
    const p=local(e),id=target(e.target),port=e.target.closest('[data-port]')?.dataset.port;
    if(!pointers.size&&e.target.closest('textarea,input,select,label')){
      if(id&&!selected.has(id))choose(id);
      if(e.pointerType==='touch')pointers.set(e.pointerId,p);
      return;
    }
    pointers.set(e.pointerId,p);
    if(pointers.size>2){pointers.delete(e.pointerId);return}
    if(pointers.size===2){
      if(drag?.kind==='nodes'&&drag.moved)changed();
      const [a,b]=pointers.values();
      pinch={anchor:point(center2(a,b)),z:view.z,distance:Math.max(1,distance(a,b))};
      for(const pointer of pointers.keys()){
        if(!surface.hasPointerCapture(pointer))surface.setPointerCapture(pointer);
      }
      drag=null;pending=null;wires();rect.hidden=true;controls();capture(e);return;
    }
    capture(e);
    surface.focus({preventScroll:true});
    const base={start:p,pointer:e.pointerId};
    if(port==='out'){pending=pending===id?null:id;choose(id);if(pending)drag={...base,kind:'wire'};return}
    if(port==='in'){if(pending)link(id);else note(tr('먼저 출발 노드의 오른쪽 점을 선택하세요.','First pick a right-hand output dot.'));return}
    if(pending&&id&&id!==pending){link(id);return}
    pending=null;
    if(e.target.closest('[data-edge]')){
      selected.clear();edge=+e.target.closest('[data-edge]').dataset.edge;wires();controls();return;
    }
    if(hold||e.button===1||(!id&&tool==='pan')){
      drag={...base,kind:'pan',ox:view.x,oy:view.y};
      return;
    }
    const extend=e.shiftKey||e.metaKey||e.ctrlKey;
    if(id){
      if(extend||!selected.has(id))choose(id,extend);
      if(!selected.has(id))return;
      drag={...base,kind:'nodes',nodes:board.nodes.filter(n=>selected.has(n.id)).map(n=>({n,x:n.x,y:n.y}))};
    }else{
      choose(null,extend);drag={...base,kind:'box',initial:new Set(selected)};
    }
  }
  function move(e){
    const p=local(e);if(!pointers.has(e.pointerId))return;
    pointers.set(e.pointerId,p);
    if(pinch&&pointers.size===2){
      const [a,b]=pointers.values();zoomTo(center2(a,b),pinch.z*distance(a,b)/pinch.distance,pinch.anchor);return;
    }
    if(!drag||drag.pointer!==e.pointerId)return;
    const dx=p.x-drag.start.x,dy=p.y-drag.start.y;
    if(!drag.moved&&Math.hypot(dx,dy)<3)return;
    if(drag.kind==='nodes'&&!drag.moved)remember();
    drag.moved=true;
    if(drag.kind==='wire')wires(point(p));
    else if(drag.kind==='pan'){view.x=drag.ox+dx;view.y=drag.oy+dy;transform()}
    else if(drag.kind==='nodes'){
      for(const {n,x,y} of drag.nodes){n.x=Math.round(x+dx/view.z);n.y=Math.round(y+dy/view.z);place(n)}
      wires();
    }else{
      const left=Math.min(drag.start.x,p.x),top=Math.min(drag.start.y,p.y);
      rect.hidden=false;Object.assign(rect.style,{left:left+'px',top:top+'px',width:Math.abs(dx)+'px',height:Math.abs(dy)+'px'});
      const a=point({x:left,y:top}),b=point({x:left+Math.abs(dx),y:top+Math.abs(dy)});
      selected=new Set(drag.initial);
      for(const n of board.nodes)if(n.x<b.x&&n.x+W>a.x&&n.y<b.y&&n.y+H>a.y)selected.add(n.id);
      controls();
    }
  }
  function end(e){
    if(e.type==='lostpointercapture'&&e.target!==surface)return;
    pointers.delete(e.pointerId);if(pointers.size<2)pinch=null;
    if(!drag||drag.pointer!==e.pointerId)return;
    const prev=drag;drag=null;rect.hidden=true;
    if(prev.kind==='nodes'&&prev.moved)changed();
    if(prev.kind==='wire'){
      const id=target(document.elementFromPoint(e.clientX,e.clientY));
      if(e.type!=='pointerup')pending=null;
      else if(prev.moved&&id)link(id);
      else if(prev.moved)open(local(e),null,pending);
      else note(tr('다음 노드의 왼쪽 점을 누르세요.','Select another node’s input.'));
      controls();wires();
    }
  }
  listen(surface,'pointerdown',startDrag);
  listen(surface,'pointermove',move);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(surface,type,end);
  listen(surface,'contextmenu',e=>{
    if(e.target.closest('textarea,input,select'))return;
    e.preventDefault();open(local(e),target(e.target));
  });
  listen(surface,'dblclick',e=>{
    if(!e.target.closest('.clb-card,button,.clb-menu,[data-edge]'))open(local(e));
  });
  listen(surface,'wheel',e=>{
    if(e.target.closest('.clb-menu,textarea,select,input'))return;
    e.preventDefault();
    if(e.shiftKey){view.x-=e.deltaX||e.deltaY;transform()}
    else zoomTo(local(e),view.z*Math.exp(-clamp(e.deltaY,-180,180)*.002));
  },{passive:false});
  listen(host,'click',e=>{
    if(e.detail===0&&e.target.closest('[data-port]')){
      const el=e.target.closest('[data-port]'),id=target(el);
      if(el.dataset.port==='out'){pending=id;choose(id)}else if(pending)link(id);
      return;
    }
    void action(e);
  });
  listen(host,'input',e=>{
    const field=e.target.dataset.prop;
    if(e.target===title){remember('title');board.title=title.value;changed();return}
    if(!field)return;
    const n=node(target(e.target));if(!n)return;
    remember(n.id+'-'+field);
    n[field]=field==='duration'?+e.target.value:e.target.value;
    if(field==='duration')q('output',elements.get(n.id)).textContent=n.duration+'s';
    changed();
  });
  listen(host,'keydown',e=>{
    if(e.isComposing||e.target.closest('textarea,input,select'))return;
    const mod=e.metaKey||e.ctrlKey,lower=e.key.toLowerCase();
    if(e.key==='Escape'){close();pending=null;choose(null);return}
    if(e.key===' '&&!e.target.closest('button')){e.preventDefault();hold=true;controls();return}
    if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove();return}
    if(mod&&['a','d','z','y','s'].includes(lower)){
      e.preventDefault();
      if(lower==='a'){selected=new Set(board.nodes.map(n=>n.id));edge=-1;controls();wires()}
      if(lower==='d')duplicate();
      if(lower==='z'||lower==='y')undo(e.shiftKey||lower==='y');
      if(lower==='s')save.click();
    }
  });
  listen(window,'keyup',e=>{if(e.key===' '){hold=false;controls()}});
  listen(window,'blur',()=>{hold=false;controls()});
  listen(window,'beforeunload',e=>{if(queue.dirty()){e.preventDefault();e.returnValue=''}});
  listen(window,'pagehide',()=>{if(!queue.failed())queue.flush()});
  listen(document,'visibilitychange',()=>{if(document.hidden&&!queue.failed())queue.flush()});
  render();fit();
  const stop=()=>{
    if(disposed)return;
    disposed=true;ev.abort();clearTimeout(noticeId);
    if(drag?.kind==='nodes'&&drag.moved)queue.put(board);
    if(!queue.failed())queue.flush();
    host.remove();
  };
  stop.dirty=queue.dirty;
  stop.flush=queue.flush;
  stop.failed=queue.failed;
  stop.snapshot=()=>structuredClone(board);
  return stop;
}
