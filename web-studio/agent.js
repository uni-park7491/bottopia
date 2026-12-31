/* Client owns all mutations. Both local and remote planners only propose changes. */
const agent=(()=>{
 const host=$('#assistant'),bridge=document.body.dataset.bridge||'';
 const panels={studio:false,canvas:innerWidth>=1190};let visible=false,mode='local',focus='',draft='',busy=false,rev=0;
 const sessions={studio:[],canvas:[]};
 // At the overlay breakpoint the dock would cover the editor. Collapse it
 // once and leave both conversations and the current unsent text intact.
 const compact=matchMedia('(max-width:999px)');
 compact.addEventListener('change',()=>{
  if(!compact.matches)return;
  panels.studio=panels.canvas=false;
  if(!visible)return;
  const editor=$('.p9-editor[open]');
  if(editor){
   editor.addEventListener('close',()=>{if(compact.matches&&visible){visible=false;render()}},{once:true});
   return
  }
  visible=false;render()
 });
 const state=()=>route==='canvas'?clean?.getState?.():{...work};
 const mark=x=>JSON.stringify(x);
 function proposals(){return boto7.ideas(state())}
 function context(){
   if(!visible)return;
   const x=state(),spot=$('#assistant .ag-place');
   if(!spot)return;
   const item=x&&(get(x.id)||(route==='studio'?source():null));
   const title=item?nameOf(item):route==='canvas'?t('캔버스','Canvas'):t('스튜디오','Studio');
   const info=x?[x.model,x.ratio,x.mode==='video'?x.duration+t('초','s'):''].filter(Boolean).join('  ·  '):t('작품 노드를 추가해 주세요.','Add an output.');
   const key=JSON.stringify([item?.id,title,info]);
   if(spot.dataset.context===key)return;
   spot.dataset.context=key;
   const cover=item?.poster||(item?.type==='image'?item.src:'');
   spot.innerHTML=(cover?'<img src="'+cover+'" alt="">':ico('Workflow',20))+'<div><b>'+esc(title)+'</b><span>'+esc(info)+'</span></div>';
   spot.title=title+' · '+info;
 }
 function pretty(k,v){
  if(v===''||v==null)return t('없음','None');
  if(k==='duration')return v+t('초','s');
  if(k==='mode')return v==='image'?t('이미지','Image'):t('영상','Video');
  if(k==='id')return get(v)?nameOf(get(v)):t('소재','Media');
  if(k==='camera'||k==='look')return (k==='camera'?moves():looks()).find(([key])=>key===v)?.[1]||v;
  return String(v)
 }
 const fields={model:['모델','Model'],resolution:['목표 해상도','Resolution'],mode:['종류','Mode'],ratio:['비율','Ratio'],duration:['길이','Seconds'],prompt:['프롬프트','Prompt'],title:['제목','Title'],brand:['작가명','Credit'],style:['글씨','Style'],look:['색감','Look'],camera:['카메라','Camera'],zoom:['확대','Zoom'],focusX:['가로','X'],focusY:['세로','Y'],id:['소재','Source']};
 function render(){
 const target=sessions[route]?route:'';
 if(target!==focus){
  if(compact.matches&&focus)panels[focus]=false;
  visible=panels[target]||false;focus=target;draft='';mode='local';busy=false;rev++
 }
 const show=!!target&&visible;
 document.body.classList.toggle('with-agent',show);host.hidden=!show;
 $('.v6-bot')?.setAttribute('aria-expanded',String(show));
 if(!show){host.innerHTML='';return}
 const list=sessions[target],scene=state(),n=list.length-1;
 host.setAttribute('aria-label',t('보토 편집 도우미','Boto editing assistant'));
 host.innerHTML=`<div class="ag-bar"><button class="ag-logo" data-a="sv:face" aria-label="${t('보토 디자인 선택','Customize Boto')}">${boto7.face(34)}</button><b>${t('보토','Boto')}</b><span>${mode==='local'?t('편집 도우미','Editing assistant'):esc(bridge)}</span>
 ${list.length?ib('boto:new','SquarePen',t('새 대화','New chat'),'c6-icon'):''}${ib('boto:toggle','X',t('대화 닫기','Close'),'c6-icon')}</div>
 <div class="ag-place"></div>
 <div class="ag-stream" role="log" aria-live="polite">
 ${list.length?list.map((m,i)=>`<div class="ag-user">${esc(m.text)}</div><div class="ag-reply"><span class="ag-body">${esc(m.reply)}</span>
 ${m.patch?.prompt?`<div class="ag-prompt">${esc(m.addition||m.patch.prompt)}</div>`:''}
 ${m.patch?Object.entries(m.patch).filter(([k])=>k!=='prompt'&&fields[k]).map(([k,v])=>`<div class="ag-diff"><span>${t(...fields[k])}</span><div><s>${esc(pretty(k,m.before[k]))}</s> ${ico('ArrowRight',14)} <b>${esc(pretty(k,v))}</b></div></div>`).join(''):''}
 ${m.note?`<small>${esc(m.note)}</small>`:''}
 ${i===n&&!busy&&m.patch&&Object.keys(m.patch).length&&!m.canceled?(m.after?btn('boto:undo',t('되돌리기','Undo'),'ag-undo','Undo2'):`<div class="ag-ops">${btn('boto:apply',t('적용하기','Apply'),'ag-apply','Check')}${btn('boto:skip',t('취소','Cancel'),'c6-trans')}</div>`):''}</div>`).join(''):boto7.welcome(scene)}
 </div>
 <div class="ag-compose">${bridge?`<label><select id="ag-engine"><option value="local">${t('로컬 명령','Local commands')}</option><option value="bridge" ${mode!=='local'?'selected':''}>${esc(bridge==='claude'?'Claude API':'Ollama')}</option></select></label>`:''}
 <div><textarea id="ag-text" rows="1" aria-label="${t('에이전트에게 요청','Message Boto')}" placeholder="${t('보토에게 편집 요청하기','Ask Boto for an edit')}"></textarea>
 ${ib('boto:send','ArrowUp',t('보내기','Send'),'ag-send',busy?'disabled':'')}</div>
 <small>${mode==='local'?t('적용 전까지 원본이 유지됩니다.','Nothing changes until you apply an edit.'):bridge==='claude'?t('메시지·최근 대화·작업 설정이 Claude API로 전송되며 비용이 발생합니다.','Sends text, recent chat and settings to the paid Claude API.'):t('메시지·최근 대화·설정을 로컬 Ollama로 보냅니다.','Text, recent chat and settings go to local Ollama.')}</small></div>`;
 context();const inp=$('#ag-text');inp.value=draft;Prompt9.controls(inp,null,true);
 const sync=()=>{
   draft=inp.value;$('.ag-send').disabled=busy||!draft.trim();
   inp.style.height='0px';inp.style.height=Math.max(34,Math.min(inp.scrollHeight+1,Math.max(58,innerHeight*.22)))+'px';
 };
 inp.oninput=sync;sync();
 inp.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.isComposing){e.preventDefault();act('toggle');$('.v6-bot')?.focus({preventScroll:true})}});
 inp.onkeydown=e=>{e.stopPropagation();if(!e.isComposing&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();act('send')}};
 const engine=$('#ag-engine');if(engine)engine.onchange=()=>{mode=engine.value;render()};
 const stream=$('.ag-stream');if(list.length)stream.scrollTop=stream.scrollHeight;
 }
 async function ask(text){
  const current=state(),list=sessions[route];if(!text?.trim()||busy||!list)return;
  if(mode!=='local'&&bridge&&(text.length>4000||current?.prompt?.length>4000)){toast(t('연결 서버의 입력 한도는 항목당 4,000자입니다. 이모지는 두 자로 계산될 수 있습니다. 로컬 명령으로 전환해 주세요.','The bridge accepts up to 4,000 UTF-16 units per field. Switch to local controls.'));return}
  const m={text,reply:t('확인 중…','Working…'),external:mode!=='local'},canvas=route==='canvas';
  const history=list.filter(e=>e.external).slice(-4).flatMap(e=>[{role:'user',content:e.text},{role:'assistant',content:e.reply}]);
  const revision=++rev;busy=true;draft='';list.push(m);if(list.length>30)list.shift();render();
  try{
   if(!current){m.reply=t('작품 미리보기 노드와 자료를 먼저 연결해 주세요.','Connect a comparison node and a reference first.');return}
   const assets=(canvas?pool():creativePool()).map(a=>({id:a.id,name:nameOf(a),type:a.type}));let plan;
   if(m.external&&bridge){
    const safe=Object.fromEntries(Object.keys(fields).filter(k=>!['id','resolution','model'].includes(k)&&current[k]!==undefined).map(k=>[k,current[k]]));
    const body=JSON.stringify({text,lang,canvas,state:safe,history});
    if(new TextEncoder().encode(body).length>65536){m.external=false;draft=text;m.reply=t('대화 내역이 길어 보내지 않았습니다. 새 대화에서 다시 시도해 주세요.','Chat history is too long. Start a new chat.');return}
    const r=await fetch('/agent',{method:'POST',headers:{'content-type':'application/json'},body,signal:AbortSignal.timeout(70000)});
    if(!r.ok)throw Error();plan=await r.json()
   }else plan=window.botoPlan({text,lang,canvas,state:current,assets,settings:boto7.plan});
   if(plan.patch?.prompt!==undefined&&!Prompt9.fits(plan.patch.prompt))throw Error();
   if(typeof plan.reply!=='string'||!plan.patch||Object.keys(plan.patch).some(k=>!Object.hasOwn(fields,k)||m.external&&k==='id'))throw Error();
   if(Object.keys(plan.patch).length){
    const next=shelf.normalize({...current,...plan.patch});
    if(plan.patch.ratio&&plan.patch.ratio!==next.ratio){m.reply=t('선택한 모델에서 지원하는 비율을 확인해 주세요.','Check the available aspect ratios.');return}
    if(plan.patch.duration&&plan.patch.duration!==next.duration){m.reply=t('선택한 모델에서 지원하는 길이를 확인해 주세요. ','Check the available lengths. ')+shelf.info(shelf.picked(next));return}
    for(const k of ['model','resolution','ratio','duration'])if(current[k]!==next[k])plan.patch[k]=next[k];
   }
   m.before={...current};m.addition=m.external?null:plan.addition;m.patch=plan.patch;m.reply=plan.reply
  }catch{m.reply=t('제안을 불러오지 못했습니다. 설정은 그대로 두었습니다.','Could not prepare a suggestion. Nothing was changed.')}
  finally{if(revision===rev){busy=false;render();if(visible&&innerWidth>=1000)$('#ag-text')?.focus({preventScroll:true})}}
 }
 function act(v){
 if(v==='toggle'){
   if(!sessions[route]){panels.studio=true;returnAd=false;go('studio')}
   else{panels[route]=visible=!visible;render()}
   if(visible&&innerWidth>=1000)$('#ag-text')?.focus({preventScroll:true});return
 }
 const list=sessions[route];if(!list)return;
 if(v==='new'){list.length=0;rev++;draft='';busy=false;return render()}
 if(v==='send'||v[0]==='q')return ask(v==='send'?$('#ag-text').value:proposals()[+v.slice(1)]);
 const m=list.at(-1);if(!m?.patch||busy||m.canceled)return;
 if(v==='skip'){m.canceled=true;m.note=t('변경을 취소했습니다.','Changes canceled.');return render()}
 const undo=v==='undo',key=undo?'after':'before',canvas=route==='canvas';
 if(mark(state())!==mark(m[key])){m.canceled=true;m.note=t('작업이 달라졌습니다. 현재 상태에서 다시 요청하세요.','Your work has changed. Ask again from the current state.');return render()}
 const patch=undo?Object.fromEntries(Object.keys(m.patch).map(k=>[k,m.before[k]])):m.patch;
 if(canvas){
  if(!clean?.apply?.(patch)){m.note=t('노드 연결과 선택한 소재를 확인하세요.','Check your nodes and reference.');return render()}
 }else{
  const md=work.mode;Object.assign(work,patch);if(undo)work.model=m.before.model;else if(md!==work.mode&&!patch.model)work.model=models[work.mode][0];pausePreview=false;
 }
 if(undo)m.canceled=true;else m.after={...state()};
 m.note=undo?t('되돌렸습니다.','Undone.'):t('작업에 적용했습니다.','Applied.');
 if(innerWidth<1000)panels[route]=visible=false;
 if(canvas)render();else {draw();if(!visible&&innerWidth<1000)scrollTo(0,0)}
 }
 return {render,act,context}
})();
