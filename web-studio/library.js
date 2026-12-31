/* Catalogue and explicitly labelled previews. No signing, keys or model execution. */
const shelf=(()=>{
 const byName=(mode,name)=>catalog7.find(x=>x.kind===mode&&x.name===name)||catalog7.find(x=>x.kind===mode);
 const picked=x=>byName(x.mode,x.model);
 const nearest=(values,v)=>values.reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a,values[0]);
 function normalize(x){
  const m=picked(x);x.model=m.name;
  if(x.mode!=='video'||!m.audio)delete x.requestAudio;
  const res=m.res;
  if(!res.includes(x.resolution))x.resolution=(x.mode==='image'?['2K','1K','4K']:['720p','1080p','480p']).find(z=>res.includes(z))||res[0]||'';
  if(m.seconds.length)x.duration=nearest(m.seconds,+x.duration||5);
  const allowed=ratios.filter(z=>m.ratio.includes(z));
  if(allowed.length&&!allowed.includes(x.ratio))x.ratio=allowed[0];
  return x
 }
 function inputs(m){
  if(m.kind==='image')return m.modes.includes('image-edit')?t('이미지 편집','Image edit'):t('텍스트 입력','Text only');
  const start=m.modes.includes('image-to-video'),ref=m.modes.includes('reference-to-video');
  if(start)return ref&&!m.refs?t('첫 프레임과 참조','First frame and references'):t('첫 프레임','First frame');
  if(ref)return m.refs?'':t('참조 이미지','Reference images');
  return t('텍스트 입력','Text only')
 }
 const info=m=>[m.previewOnly?t('설정 미리보기','Settings preview'):inputs(m),
 m.kind==='video'?(m.seconds.length===1?m.seconds[0]:m.seconds.length<=4?m.seconds.join(' / '):m.seconds[0]+'–'+m.seconds.at(-1))+t('초','s'):'',
 m.refs?(m.previewOnly?t('모델 기준 참조 '+m.refs+'장','Model supports '+m.refs+' refs'):t('참조 최대 '+m.refs+'장','Up to '+m.refs+' images')):'',m.audio?t('오디오','Audio'):''].filter(Boolean).join(' · ');
 const mark=m=>{const i=['ByteDance','Google','Kling','Alibaba','Black Forest Labs','OpenAI'].indexOf(m.company);
 const sign=['Layers','Aperture','Orbit','Waves','Triangle','Hexagon'][i]||'Box';
 return '<i class="sv-mark sv'+i+'">'+ico(sign,18)+'</i>'};
 function row(x){
  const m=picked(x);
  return '<div class="sv-controls"><button type="button" class="sv-pick" data-bgx="models" aria-label="'+t('모델 선택','Select model')+' · '+esc(m.name)+'">'+mark(m)+'<b>'+esc(m.name)+'</b>'+ico('ChevronDown',15)+'</button>'+
  (m.res.length?'<select data-bgx-res aria-label="'+t('목표 해상도','Target resolution')+'">'+opts(m.res,x.resolution)+'</select>':'')+
  (x.mode==='video'?'<label class="sv-time"><input data-duration7 type="range" min="0" max="'+(m.seconds.length-1)+'" step="1" value="'+m.seconds.indexOf(x.duration)+'" aria-label="'+t('영상 길이','Duration')+'" aria-valuetext="'+x.duration+'s"><output>'+x.duration+t('초','s')+'</output></label>':'')+'</div>'
 }
 const aliases={'마기':'magi','마지':'magi','샌드에이아이':'sandai','씨드댄스':'seedance','시드댄스':'seedance','해피완프라임':'happywanprime','구글':'google','바이트댄스':'bytedance','알리바바':'alibaba','그록':'grok','픽스버스':'pixverse','비두':'vidu','씨드림':'seedream','시드림':'seedream','나노바나나':'nanobanana','시댄스':'seedance','씨댄스':'seedance','클링':'kling','해피완':'happywan','비오':'veo','플럭스':'flux','완':'wan','피카':'pika'};
 const clean=s=>{let v=s.toLowerCase().replace(/[\s._-]/g,'');for(let [k,w] of Object.entries(aliases).sort((a,b)=>b[0].length-a[0].length))v=v.replaceAll(k,w);return v};
 const open=initial=>models11.open(initial);
 return {row,picked,normalize,mark,info,open,clean};
})();
function canvasRecipe(){return clean?.getState?.()}
function applyCanvas(patch){return clean?.apply?.(patch)}
