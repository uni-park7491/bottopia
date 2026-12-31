// Local preview only. Keep the current tool mounted while the profile is open.
const profileMenu=(()=>{
 const trigger=()=>$('.ten-avatar',bar),panel=()=>$('#profile-panel',bar);
 const saved=()=>readStore('previewProfile',null);
 function header(){
  const label=t('내 프로필','My profile');
  return `<div class="profile-anchor">${btn('ten:workspace','<img alt="" src="'+raw[166]+'">','ten-avatar','',
   'aria-label="'+label+'" aria-controls="profile-panel" aria-expanded="false"')}
   <section id="profile-panel" class="ten-space" aria-label="${label}" hidden></section></div>`
 }
 function hide(restore=false){
  const box=panel();
  if(!box||box.hidden)return;
  box.hidden=true;box.replaceChildren();
  trigger().setAttribute('aria-expanded','false');
  if(restore)trigger().focus({preventScroll:true})
 }
 function fit(){
  const box=panel();
  if(!box||box.hidden)return;
  const viewport=window.visualViewport;
  const bottom=viewport?viewport.height+viewport.offsetTop:innerHeight;
  box.style.maxHeight=Math.max(90,bottom-box.getBoundingClientRect().top-12)+'px';
 }
 function list(last=false){
  const user=saved(),label=t('내 프로필','My profile');
  const entries=[
    ['member:profile','Settings2',t('회원 프로필 · 로그인','Member profile · Sign in')],
    ['member:credits','Layers',t('내 크레딧','Credits')],
    ['member:tools','Workflow',t('회원 창작 도구','Member tools')],
    ['ten:local','FolderOpen',t('내 작업','My work'),personal.length],
    ['ten:saved','Bookmark',t('북마크','Bookmarks'),bookmarks.filter(get).length],
    ['nav:canvas','Workflow',t('캔버스','Canvas')],
    ['nav:jobs','ChartNoAxesCombined',t('내 광고','My ads')],
    ['sv:face','Palette',t('보토 모양 선택','Customize Boto')],
    ['about','CircleHelp',t('이용 안내','Studio guide')],
    ['member:privacy','FileText',t('개인정보처리방침','Privacy policy')]];
  const box=panel();
  box.innerHTML=btn('profile','<img alt="" src="'+raw[166]+'"><span><strong>'+esc(user?.name||label)+'</strong><small>'+
    esc(user?.bio||(user?.name?t('기기 프로필 수정','Edit local profile'):t('이 기기의 이름과 소개','Local name and bio')))+'</small></span>'+ico('Pencil',15),
    'profile-summary','','aria-label="'+label+' · '+t('편집','Edit')+'"')+
    '<div class="profile-links">'+entries.map(([action,icon,title,total])=>btn(action,ico(icon,17)+title+
    (total==null?'':'<span>'+total+'</span>'),'profile-link')).join('')+'</div>';
  box.hidden=false;box.scrollTop=0;trigger().setAttribute('aria-expanded','true');
  fit();$$('button',box).at(last?-1:0).focus({preventScroll:!last})
 }
 function edit(){
  const box=panel(),user=saved();
  box.hidden=false;trigger().setAttribute('aria-expanded','true');
  box.innerHTML=`<div class="profile-title">${ib('ten:back','ArrowLeft',t('메뉴로 돌아가기','Back to menu'),'profile-back')}
   <strong>${t('내 프로필','My profile')}</strong></div>
   <form class="profile-editor" autocomplete="off">
   <label>${t('표시 이름','Display name')}<input name="nickname" required maxlength="30" placeholder="${t('활동할 이름','Your name')}" value="${esc(user?.name)}"></label>
   <label>${t('한 줄 소개','Short bio')}<input name="bio" maxlength="80" placeholder="${t('어떤 작업을 하시나요?','What do you create?')}" value="${esc(user?.bio)}"></label>
   <p role="status">${t('이 브라우저에만 저장됩니다.','Saved in this browser only.')}</p>
   <div>${btn('ten:back',t('취소','Cancel'),'profile-cancel')}<button type="submit">${t('저장','Save')}</button></div>
   </form>`;
  const form=$('form',box),name=form.elements.nickname;
  name.oninput=()=>name.setCustomValidity('');
  form.onsubmit=e=>{
   e.preventDefault();
   if(!name.value.trim()){name.setCustomValidity(t('이름을 입력해 주세요.','Enter a name.'));name.reportValidity();return}
   if(!storeIt('previewProfile',{name:name.value.trim(),bio:form.elements.bio.value.trim()})){
    $('p',form).textContent=t('저장할 수 없습니다. 브라우저의 저장 권한을 확인하세요.','Could not save. Check browser storage permissions.');return
   }
   list()
  };
  box.scrollTop=0;fit();name.focus({preventScroll:true})
 }
 const open=()=>!!panel()&&!panel().hidden;
 function outside(e){if(!e.target.closest('.profile-anchor'))hide()}
 document.addEventListener('pointerdown',outside,true);
 document.addEventListener('focusin',outside);
 bar.addEventListener('click',e=>{if(e.target.closest('.profile-link'))hide(true)});
 bar.addEventListener('keydown',e=>{
  if(e.isComposing||!e.target.closest('.profile-anchor'))return;
  if(e.key==='Escape'&&open()){
   e.preventDefault();e.stopImmediatePropagation();
   if($('.profile-editor',panel()))list();else hide(true);return
  }
  if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key)||$('.profile-editor',panel()))return;
  if(!open()&&!e.key.startsWith('Arrow'))return;
  e.preventDefault();e.stopImmediatePropagation();
  const down=e.key==='ArrowDown';
  if(!open())return list(!down);
  const items=$$('button',panel()),i=items.indexOf(e.target);
  const next=e.key==='Home'?0:e.key==='End'?items.length-1:i<0?(down?0:items.length-1):(i+items.length+(down?1:-1))%items.length;
  items[next].focus()
 },true);
 window.addEventListener('resize',fit);
 window.visualViewport?.addEventListener('resize',fit);
 window.addEventListener('scroll',fit,{passive:true});
 return {header,open,edit,list,toggle:()=>open()?hide(true):list()}
})();
