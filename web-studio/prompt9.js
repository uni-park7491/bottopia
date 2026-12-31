/* Editor limits count Unicode code points. Provider request limits are independent. */
const Prompt9=(()=>{
 'use strict';
 const max=100000, count=value=>{
  let length=value.length;
  for(let i=0;i<value.length;i++){let c=value.charCodeAt(i);if(c>=0xd800&&c<0xdc00&&i+1<value.length&&(value.charCodeAt(i+1)&0xfc00)===0xdc00){length--;i++}}
  return length
 };
 const fits=s=>typeof s==='string'&&count(s)<=max;
 const meter=s=>count(s).toLocaleString('en-US')+' / 100,000';
 const label=()=>t('큰 창에서 편집','Open large editor');
 const raw=(source)=>source.replace(/\r\n?/g,'\n');
 function controls(el,target,small=false){
  const bar=document.createElement('span'),n=document.createElement('span'),b=document.createElement('button');
  bar.className='p9-meter';n.className='p9-count';
  b.type='button';b.className='p9-expand';b.setAttribute('aria-label',label());b.title=label();
  b.innerHTML='<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3h5v5M17 3l-6 6M8 17H3v-5M3 17l6-6"/></svg>';
  if(!small)b.append(t('크게 편집','Expand'));
  bar.append(n,b); target?target.after(bar):el.after(bar);
  attach(el,n);b.addEventListener('click',()=>expand(el,b));
 }
 function attach(el,n,feedback){
  let saved=el.value,start=el.selectionStart,end=el.selectionEnd,composing=false;
  function show(){
   n.textContent=meter(saved);n.title=t('공백·줄바꿈 포함, 최대 100,000자','Up to 100,000 characters, including spaces and line breaks');
   n.classList.toggle('p9-full',count(saved)>=max);
   if(feedback)feedback.textContent='';
  }
  function reject(e){
   e?.preventDefault();e?.stopImmediatePropagation();
   const msg=t('100,000자를 초과해 입력하지 않았습니다. 기존 내용은 그대로입니다.','Over 100,000 characters. The original text was kept.');
   if(feedback)feedback.textContent=msg;else toast(msg)
  }
  function selection(){start=el.selectionStart;end=el.selectionEnd}
  function check(e){
   if(composing||e.isComposing)return;
   if(!fits(el.value)){el.value=saved;el.setSelectionRange(start,end);reject(e);if(e.type==='compositionend')el.dispatchEvent(new Event('input',{bubbles:true}));return}
   saved=el.value;show()
  }
  function before(e,data){
   if(composing||e.isComposing)return;
   selection();
   if(typeof data==='string'&&el.value.length+data.length>=max&&!fits(el.value.slice(0,start)+raw(data)+el.value.slice(end)))reject(e)
  }
  el.addEventListener('compositionstart',()=>{selection();composing=true});
  el.addEventListener('compositionend',e=>{composing=false;check(e)},true);
  el.addEventListener('paste',e=>before(e,e.clipboardData?.getData('text/plain')),true);
  el.addEventListener('beforeinput',e=>before(e,e.data),true);
  el.addEventListener('input',check,true);show();
 }
 function expand(el,trigger){
  const box=document.createElement('dialog');box.className='p9-editor';box.setAttribute('aria-labelledby','p9-heading');
  const agent=el.id==='ag-text';
  box.innerHTML='<header><h2 id="p9-heading">'+(agent?t('보토에게 요청','Ask Boto'):t('프롬프트 편집','Edit prompt'))+'</h2><span class="p9-count"></span></header><textarea spellcheck="false"></textarea><div class="p9-msg" role="status"></div><footer><span>'+t('공백과 줄바꿈 포함','Spaces and line breaks count')+'</span><button type="button" class="p9-cancel">'+t('취소','Cancel')+'</button><button type="button" class="p9-apply">'+t('적용','Apply')+'</button></footer>';
  const input=box.querySelector('textarea'),msg=box.querySelector('.p9-msg'),base=el.value;
  input.value=base;input.setAttribute('aria-label',el.getAttribute('aria-label'));attach(input,box.querySelector('.p9-count'),msg);
  const fit=()=>box.style.setProperty('--p9-room',Math.max(175,(window.visualViewport?.height||innerHeight)-16)+'px');
  fit();window.visualViewport?.addEventListener('resize',fit);
  function close(){window.visualViewport?.removeEventListener('resize',fit);box.close();box.remove();if(trigger.isConnected)trigger.focus({preventScroll:true})}
  function apply(){
   if(!fits(input.value)||!el.isConnected||el.value!==base){msg.textContent=t('원본이 바뀌었습니다. 편집한 글을 복사해 주세요.','The source changed. Copy your edited text first.');return}
   const v=input.value,sel=input.selectionStart,end=input.selectionEnd;
   close();if(base===v)return;
   el.value=v;el.setSelectionRange(sel,end);el.dispatchEvent(new Event('input',{bubbles:true}));
  }
  box.querySelector('.p9-cancel').onclick=close;box.querySelector('.p9-apply').onclick=apply;
  box.oncancel=e=>{e.preventDefault();close()};
  box.onkeydown=e=>{e.stopPropagation();if(!e.isComposing&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();apply()}};
  document.body.append(box);box.showModal();input.focus({preventScroll:true});input.setSelectionRange(el.selectionStart,el.selectionEnd);
 }
 const key='bot9.studio.prompt';
 let restore=['#studio','#image','#video'].includes(location.hash)&&performance.getEntriesByType('navigation')[0]?.type==='reload',warned=false;
 function recall(){
  if(!restore)return;restore=false;
  try{const v=JSON.parse(sessionStorage.getItem(key));if(!work.prompt&&fits(v?.prompt)&&['image','video'].includes(v.mode)){
   work.prompt=v.prompt;work.mode=v.mode;work.model=models[v.mode].includes(v.model)?v.model:models[v.mode][0];if(v.id&&get(v.id))work.id=v.id;
  }}catch{}
 }
 function save(){
  const {id,prompt,mode,model}=work;
  try{if(prompt)sessionStorage.setItem(key,JSON.stringify({id,prompt,mode,model}));else sessionStorage.removeItem(key)}
  catch{try{sessionStorage.removeItem(key)}catch{}if(!warned&&prompt){warned=true;toast(t('새로고침 전에 설정 파일을 받아 두세요. 이 창의 임시 저장 공간이 부족합니다.','Draft storage unavailable. Download the settings before refreshing.'))}}
 }
 function literal(text){
  const m=/^(?:프롬프트|prompt)\s*[:=][ \t]?/i.exec(text);
  if(!m&&text.length<=1600)return null;
  const value=m?text.slice(m[0].length):text;
  if(!value.trim()||!fits(value))return {reply:t('1자에서 100,000자 사이로 입력해 주세요.','Enter 1 to 100,000 characters.'),patch:{}};
  return {reply:t('입력한 글을 새 장면 설명으로 사용할까요?','Use this text as the scene description. Review it before applying.'),patch:{prompt:value}}
 }
 window.addEventListener('pagehide',()=>document.querySelector('.p9-editor[open] .p9-cancel')?.click());
 return {max,count,fits,meter,controls,recall,save,literal}
})();
