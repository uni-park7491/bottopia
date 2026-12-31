const boto7=(()=>{
 let style=readStore('face7','orbit');
 const styles=['orbit','pixel','ink'];
 if(!styles.includes(style))style=styles[0];
 const face=(size=68,theme=style)=>{
  const outline=theme==='pixel'?'M24 13h53v8h10v15h7v36h-8v9H66v8H15V77H7V36h7V21h10Z':theme==='ink'?'M7 49C7 26 25 9 50 9s43 18 43 40S75 89 50 89 7 72 7 49Z':'M6 47C6 25 23 11 48 11H56C80 11 94 25 94 48V51C94 73 78 86 55 86H36L17 94Q12 96 13 90L15 74Q6 64 6 47Z';
  const fill=theme==='pixel'?'#b7beff':theme==='ink'?'#eff0f1':'#d6ff63';
  return '<svg aria-hidden="true" class="sv-face" width="'+size+'" height="'+size+'" viewBox="0 0 100 100"><path fill="'+fill+'" d="'+outline+'"/><g fill="#101114" class="sv-eyes"><rect x="32" y="33" width="12" height="30" rx="6"/><rect x="56" y="33" width="12" height="30" rx="6"/></g></svg>'
 };
 function act(v){
  if(v==='face'){
   modal(t('보토의 모습','Boto’s look'),'<div class="sv-faces">'+styles.map((k,i)=>btn('sv:face-'+k,face(73,k)+'<strong>'+t(['말풍선','픽셀','동그라미'][i],['Bubble','Pixel','Circle'][i])+'</strong>','','','aria-pressed="'+(style===k)+'"')).join('')+'</div>','sv-looks');return
  }
  if(v.startsWith('face-')&&styles.includes(v.slice(5))){style=v.slice(5);storeIt('face7',style);closePop();$$('.v6-bot .sv-face,.h9-face .sv-face,.ten-friend .sv-face').forEach(el=>el.outerHTML=face(el.getAttribute('width')));agent.render()}
 }
 function ideas(scene){
  const image=scene?.mode==='image';
  const tone=scene?.look==='film'?t('따뜻한 색감으로 바꾸기','Use a warm tone'):t('필름 색감 입히기','Use a film look');
  const camera=scene?.camera==='pull'?t('카메라 줌 인','Zoom in'):t('카메라 줌 아웃','Zoom out');
  return [t('현재 설정에 맞는 모델 추천','Suggest a matching model'),
   t('장면 설명 다듬기','Refine this scene'),
   t(image?'15초 세로 영상으로 바꾸기':'세로 영상 15초로 맞추기','Set a 15-second vertical clip'),
   t('4K 이미지로 설정','Set up a 4K image'),image?tone:camera]
 }
 function welcome(scene){
  const suggest=ideas(scene);
  const order=route==='studio'?[1,4,2,3,0]:[1,2,3,0];
  const icons=['Layers','SquarePen','Smartphone','Image',scene?.mode==='image'?'Palette':'Camera'];
  return '<div class="sv-welcome"><h2>'+t('빠른 편집','Quick edits')+'</h2></div><div class="sv-ideas">'+
   order.map(i=>btn('boto:q'+i,'<span>'+ico(icons[i],16)+esc(suggest[i])+'</span>'+ico('ArrowUpRight',14),'')).join('')+'</div>'
 }
 function plan(s,st,requested={}){
  if(!st)return null;
  const is=shelf.clean(s),name=catalog7.slice().sort((a,b)=>b.name.length-a.name.length).find(x=>is.includes(shelf.clean(x.name)));
  if(/장면 설명 더 구체화|refine this scene|프롬프트.*다듬|장면.*다듬/i.test(s)){
   const brief=st.prompt||get(st.id)&&nameOf(get(st.id))||(route==='studio'?promptOf(source()):'');
   if(!brief)return {reply:t('장면 노드에 주제를 한 줄 적어 주세요.','Add a subject to the scene first.'),patch:{}};
   const line=st.mode==='video'?t('첫 2초는 넓은 구도로 공간을 보여 준 뒤, 초점을 피사체에 고정하고 천천히 다가간다. 마지막은 가까운 구도에서 움직임을 멈춘다.','Establish the space in a wide shot, push in slowly with the subject in focus, then settle into a close frame.'):t('피사체를 화면 오른쪽 3분의 1에 두고 왼쪽은 여백으로 남긴다. 부드러운 측면광과 얕은 심도로 윤곽을 살린다.','Place the subject on the right third with negative space on the left. Soft side light and shallow focus define the silhouette.');
   if(brief.includes(line))return {reply:t('같은 연출이 이미 포함되어 있습니다.','These directions are already in your scene.'),patch:{}};
   const prompt=brief+' '+line;
   if(!Prompt9.fits(prompt))return {reply:t('설명을 더하면 100,000자를 넘습니다. 원문을 남겨 두었습니다.','This would exceed 100,000 characters. The original is unchanged.'),patch:{}};
   return {reply:t('추가할 연출을 확인해 주세요.','Review the additional directions.'),patch:{prompt},addition:line}
  }
  if(/비교|차이|compare|difference/i.test(s)){
   const list=catalog7.filter(x=>is.includes(shelf.clean(x.name))).sort((a,b)=>b.name.length-a.name.length).filter((m,i,a)=>!a.slice(0,i).some(n=>n.name.startsWith(m.name)));
   const show=list.length>1?list.slice(0,3):catalog7.filter(m=>m.kind===st.mode).slice(0,2);
   return {reply:show.map(m=>m.name+'\n'+shelf.info(m)+' · '+m.res.join(' / ')).join('\n\n'),patch:{}}
  }
  const secs=requested.duration;
  const mode=name?.kind||requested.mode||st.mode;
  const resolutions=[...s.matchAll(/(?<![\d.])(\d+(?:\.\d+)?)\s*(K|p)\b/gi)].map(([,number,unit])=>number+(unit.toLowerCase()==='k'?'K':'p'));
  if(new Set(resolutions).size>1)return {reply:t('해상도는 한 가지만 선택해 주세요.','Choose one resolution.'),patch:{}};
  const res=resolutions[0]||'',ratio=requested.ratio||st.ratio;
  const duration=secs||st.duration||5;
  const asset=get(requested.id||st.id),recommend=/모델.*추천|추천.*모델|suggest (?:a |a matching )?model|recommend/i.test(s);
  if(!name&&!secs&&!res&&!recommend&&!requested.ratio)return null;
  if(!name&&!secs&&!res&&!recommend&&requested.ratio&&mode!==st.mode)return null;
  if(name&&requested.mode&&name.kind!==requested.mode)return {reply:t('모델과 요청한 작업 종류가 다릅니다. 이미지 또는 영상 모델을 확인해 주세요.','The selected model does not match the requested media type.'),patch:{}};
  const refType=asset?.type==='video'?'video-to-video':asset?'image-to-video':'';
  const supports=x=>x.kind===mode&&(!res||x.res.includes(res))&&(!x.ratio.length||x.ratio.includes(ratio))&&(mode!=='video'||x.seconds.includes(duration));
  const fits=x=>supports(x)&&(!recommend||!asset||x.modes.includes(mode==='image'?'image-edit':refType));
  const preferred=mode==='video'?(duration>30?'happywan-prime':'seedance-2.6'):res==='4K'?'nano-banana-3':'seedream-5.5';
  const m=name||(!recommend&&st.mode===mode&&supports(shelf.picked(st))?shelf.picked(st):null)||catalog7.find(x=>x.id===preferred&&fits(x))||catalog7.find(fits);
  if(!m)return {reply:t('이 조합에 맞는 모델을 찾지 못했어요. 비율, 길이 또는 해상도를 바꿔 보세요.','No matching model. Try a different ratio, duration or resolution.'),patch:{}};
  if(m.ratio.length&&!m.ratio.includes(ratio)&&requested.ratio)return {reply:m.name+t('에 이 비율은 없습니다. 지원 비율은 ',' offers ')+m.ratio.join(', '),patch:{}};
  if(mode==='image'&&secs)return {reply:t('길이를 정하려면 영상 모델을 골라 주세요.','Choose a video model for a timed clip.'),patch:{}};
  if(res&&!m.res.includes(res)||mode==='video'&&secs&&!m.seconds.includes(duration))return {reply:m.name+t('에서 해당 설정을 찾지 못했습니다. ',' does not list that setting. ')+shelf.info(m)+' · '+m.res.join(' / '),patch:{}};
  const cfg=shelf.normalize({...st,model:m.name,mode,duration,resolution:res||(st.mode===mode?st.resolution:""),ratio});
  let patch={};for(let key of ['mode','model','resolution','ratio','duration'])if(cfg[key]!==st[key])patch[key]=cfg[key];
  const hint=mode==='video'&&refType==='video-to-video'&&m.modes.includes(refType)?t('영상 참조와 '+cfg.duration+'초 길이를 함께 지원해요.','Supports video input and a '+cfg.duration+'s clip.'):mode==='video'&&m.modes.includes('image-to-video')?t('이미지를 첫 프레임으로 쓰고 '+cfg.duration+'초로 설정할 수 있어요.','Supports an image as the first frame and a '+cfg.duration+'s clip.'):mode==='image'&&m.modes.includes('image-edit')?t('이미지를 참고해 새 구도를 잡을 수 있어요.','Supports edits with an image reference.'):'';
  return {matched:true,reply:m.name+' · '+shelf.info(m)+'\n'+hint+(Object.keys(patch).length||Object.keys(requested).some(k=>st[k]!==requested[k])?'':t(' 현재 설정과 일치합니다.',' Already selected.')),patch};
 }
 return {face,ideas,act,welcome,plan}
})();
