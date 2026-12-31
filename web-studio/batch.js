/* Local meeting board. Only explicit saves persist. All public methods live on btMeeting. */
function batchPage(){btMeeting.open()}
const btMeeting=(()=>{
 const letters='ABC',dbName='bottopia.batch.v6',drafts=new Map(),sources=new Map();
 const valid=n=>Number.isInteger(n)&&n>=0&&n<9;

 const templates=()=>[
  [raw.walk,'Walk Club',t('겨울 산책복','Winter jacket'),[t('오늘도 같이 걸을까?','Walk with me?'),t('겨울 산책 준비','WINTER WALKS'),t('산책은 따뜻하게','Bundle up for a walk')],'#253852','#ffe199'],
  [raw[123],'Maison Avril',t('헤어 커트','Haircuts'),[t('가벼워지는 오후','A lighter afternoon'),t('평일 커트 예약','WEEKDAY CUTS'),t('나에게 어울리는 길이','Find your length')],'#4b2b33','#ffe1d5'],
  [raw.pack||raw.serum,'BOTO',t('데일리 세럼','Daily serum'),[t('한 방울로 여는 아침','Morning in a drop'),t('새로운 데일리 세럼','SKIN ESSENTIALS'),t('오늘의 스킨케어','Meet your new serum')],'#352745','#ddd7ff'],
  [raw[55],'Sol.',t('야외 프로필','Outdoor portraits'),[t('빛이 좋은 날에','In the right light'),t('야외 프로필 촬영','PHOTO STUDIO'),t('여름을 한 장에','A frame of summer')],'#19412d','#fff2ab'],
  [raw.cafe,'Mellow',t('아이스 라테','Iced latte'),[t('오후엔 아이스 라테','An afternoon latte'),t('나른한 오후의 아이스 라테','AFTERNOON LATTE'),t('잠깐 쉬어 갈까요?','Take a coffee break?')],'#40291f','#ffdfab'],
  [raw.bread,'Levain',t('크루아상','Croissants'),[t('한 겹씩 바삭하게','Flaky layer by layer'),t('갓 구운 크루아상','FRESH CROISSANTS'),t('버터 향이 나는 아침','A buttery morning')],'#582816','#ffe4ac'],
  [raw.run,'Pace Club',t('러닝 클래스','Running class'),[t('첫 1km를 함께','Your first kilometer'),t('아침 러닝 클래스','RUN TOGETHER'),t('내 속도로 달리는 법','Find your pace')],'#183a32','#edff91'],
  [raw.pasta,'Pasta Bar',t('점심 파스타','Lunch pasta'),[t('오늘 점심은 파스타','Pasta for lunch'),t('평일 점심 신메뉴','WEEKDAY LUNCH'),t('포크에 감기는 한 입','One forkful at a time')],'#712c21','#fff3af'],
  [raw.flowers,'Fleur',t('계절 꽃다발','Seasonal bouquet'),[t('생각나는 사람에게','For someone you miss'),t('이번 주 꽃다발 예약','BOUQUET PREORDERS'),t('꽃으로 건네는 안부','Say hello with flowers')],'#542236','#ffdbde']
 ];
 function defaults(n){
  const [,store,sector,lines]=templates()[n],ad=dxAds()[n];
  return {template:n,sample:n,industry:ad[2],store,sector,goal:ad[4],lines:[...lines],design:'B',tall:false,photo:'',logo:'',edited:[],language:lang};
 }
 const clone=s=>({...s,lines:[...s.lines],edited:[...s.edited]});
 const imageURL=s=>typeof s==='string'&&s.length<14000000&&/^data:image\/(?:jpeg|png|webp);base64,/.test(s);
 const logoURL=s=>typeof s==='string'&&s.length<=350000&&/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(s);
 let state=null,source=null,brandAsset=null,panel=null,version=0,ready=false,busy=false,raf=0,dbPromise,focus='';
 const q=s=>panel.querySelector(s),all=s=>[...panel.querySelectorAll(s)];
 const current=()=>letters.indexOf(state.design);
 const sampleBrand=s=>s.store.trim()===templates()[s.template][1];
 const example=s=>s.sample>=0||sampleBrand(s);
 const textOnly=(s,n)=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').slice(0,n).toWellFormed():'';
 const active=root=>root===panel&&root?.isConnected;
 function stash(){
  if(state&&(state.edited.length||state.sample<0)){drafts.delete(state.sample);drafts.set(state.sample,clone(state))}
 }
 function change(s){
  ++version;cancelAnimationFrame(raf);source=null;brandAsset=null;state=s;ready=false;
 }
 function applySample(n){
  if(typeof n==='string'&&/^\d$/.test(n))n=Number(n);
  if(!valid(n)||!templates()[n][0])return false;
  if(state?.sample===n)return true;
  stash();
  const draft=drafts.get(n);
  change(draft&&draft.sample===n?clone(draft):defaults(n));
  if(draft?.sample===n)drafts.delete(n);
  return true;
 }
 function restore(obj){
  if(!obj||typeof obj!=='object')return false;
  const n=valid(obj.template)?obj.template:valid(obj.sample)?obj.sample:4;
  const s=defaults(n);
  if(obj.logo){
   if(!logoURL(obj.logo))return false;
   s.logo=obj.logo;
  }
  if(obj.sample===-1){if(!imageURL(obj.photo))return false;s.sample=-1;s.photo=obj.photo}
  for(const [k,len] of [['store',60],['sector',64],['industry',40]])if(typeof obj[k]==='string')s[k]=textOnly(obj[k],len);
  if([0,1,2].includes(obj.goal))s.goal=obj.goal;
  if(['A','B','C'].includes(obj.design))s.design=obj.design;
  s.tall=obj.tall===true;
  s.lines=s.lines.map((l,i)=>typeof obj.lines?.[i]==='string'?textOnly(obj.lines[i],60):l);
  if(typeof obj.headline==='string')s.lines[letters.indexOf(s.design)]=textOnly(obj.headline,60);
  s.edited=['store','sector','industry','0','1','2','goal','design','tall'];
  stash();change(s);return true;
 }
 function translate(){
  if(state.language===lang)return;
  const d=defaults(state.template);
  for(const k of ['industry','sector'])if(!state.edited.includes(k))state[k]=d[k];
  state.lines=state.lines.map((v,i)=>state.edited.includes(String(i))?v:d.lines[i]);state.language=lang;
 }
 const fontSet=()=>Promise.all(['800 48px Pretendard','italic 600 48px Bodoni','italic 800 48px Barlow','800 48px DM'].map(f=>document.fonts.load(f).catch(()=>[])));
 async function decode(url){
  const img=new Image();img.src=url;await img.decode();
  if(!img.naturalWidth||img.naturalWidth*img.naturalHeight>55000000)throw Error('size');
  return img;
 }
 async function asset(s){
  if(s.sample<0)return decode(s.photo);
  const n=s.template;
  if(!sources.has(n))sources.set(n,decode(templates()[n][0]).catch(e=>{sources.delete(n);throw e}));
  return sources.get(n);
 }
 // Keep the PNG in the saved draft. Decoded pixels stay out of the serialized record.
 async function decodeLogo(url){
  if(!url)return null;
  if(brandAsset?.url===url)return brandAsset;
  if(!logoURL(url))throw Error('logo format');
  const img=await decode(url);
  if(img.width>512||img.height>512)throw Error('logo size');
  const c=canvas();c.width=36;c.height=36;
  const ctx=c.getContext('2d');ctx.drawImage(img,0,0,36,36);
  const pixels=ctx.getImageData(0,0,36,36).data;
  let weight=0,brightness=0;
  for(let i=0;i<pixels.length;i+=4){
   const alpha=pixels[i+3]/255;weight+=alpha;
   brightness+=alpha*(.213*pixels[i]+.715*pixels[i+1]+.072*pixels[i+2]);
  }
  if(weight<1)throw Error('empty logo');
  return {url,img,bg:weight<1240&&brightness/weight>155?'#181918f5':'#fffefbf5'};
 }
 function logoPNG(img){
  if(img.width*img.height>16000000)throw Error('logo size');
  const c=canvas(),edge=Math.max(img.width,img.height);
  for(let px=Math.min(edge,512);px>=1;px=Math.floor(px*.72)){
   c.width=Math.max(1,Math.round(img.width*px/edge));c.height=Math.max(1,Math.round(img.height*px/edge));
   const context=c.getContext('2d');context.imageSmoothingQuality='high';context.drawImage(img,0,0,c.width,c.height);
   const url=c.toDataURL('image/png');if(logoURL(url))return url;
  }
  throw Error('logo encoding');
 }
 async function replaceLogo(file){
  if(busy)return;
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024)return toastLocal(t('로고는 5MB 이하의 PNG, JPG, WebP만 사용할 수 있습니다.','Choose a PNG, JPG or WebP logo up to 5 MB.'));
  const root=panel,key=++version,url=URL.createObjectURL(file);
  lock(true);
  try{
   const logo=logoPNG(await decode(url)),loaded=await decodeLogo(logo);
   if(!active(root)||key!==version)return;
   state.logo=logo;brandAsset=loaded;mark('logo');focus='logo';open();
  }catch{if(active(root))toastLocal(t('로고가 비어 있거나 너무 큽니다. 1,600만 화소 이하의 다른 로고를 선택해 주세요.','Could not open this logo. Choose a nonempty image up to 16 megapixels.'))}
  finally{URL.revokeObjectURL(url);if(active(root)&&key===version)lock(false)}
 }
 function placeLogo(c,logo,i,n,H){
  const {img,bg}=logo;
  const scale=Math.min(178/img.width,90/img.height),w=img.width*scale,h=img.height*scale,pad=12;
  const x=i===1?69:1006-w-2*pad;
  const center=i===1&&[2,5,8].includes(n)?H-117:i===2?94:109;
  const y=center-h/2-pad;
  c.save();c.fillStyle=bg;c.beginPath();c.roundRect(x,y,w+2*pad,h+2*pad,14);c.fill();
  c.drawImage(img,x+pad,y+pad,w,h);c.restore();
 }
 function draw(canvas,img,s,i,tall,w,watermark=false,proofLogo=null){
  const W=1080,H=tall?1920:1350,n=s.template;
  const logo=proofLogo||(s.logo&&brandAsset?.url===s.logo?brandAsset:null);
  const [,,,,ink,accent]=templates()[n],cream='#fff9eb',dark='#191819';
  const heading=s.lines[i].trim(),brand=s.store.trim(),product=s.sector.trim();
  const call=[t('예약 문의','Book a time'),t('매장 보기','Visit the shop'),t('상품 보기','Shop now')][s.goal];
  canvas.width=w;canvas.height=Math.round(H*w/W);
  const c=canvas.getContext('2d',{alpha:false});c.scale(w/W,w/W);c.imageSmoothingQuality='high';
  const rect=(color,x,y,b,h)=>{c.fillStyle=color;c.fillRect(x,y,b,h)};
  function photo(y=0,h=H,cy=.43){
   if(n===2&&s.sample===2&&raw.pack){
    const g=c.createLinearGradient(0,y,W,y+h);g.addColorStop(0,'#ddd9fa');g.addColorStop(1,'#b8b1eb');rect(g,0,y,W,h);
    const k=Math.min(1000/img.width,h*.84/img.height);
    c.save();c.translate(540,y+h*(h===H?.64:.54));c.rotate(.25);c.shadowColor='#39305444';c.shadowBlur=w*.021;c.shadowOffsetX=w*.015;c.shadowOffsetY=w*.018;
    c.drawImage(img,-img.width*k/2,-img.height*k/2,img.width*k,img.height*k);c.restore();return;
   }
   const z=Math.max(W/img.width,h/img.height),sw=W/z,sh=h/z;
   rect('#eae8e4',0,y,W,h);
   c.drawImage(img,(img.width-sw)*.5,(img.height-sh)*cy,sw,sh,0,y,W,h);
  }
  function shade(a,b,opacity){
   const g=c.createLinearGradient(0,a,0,b);g.addColorStop(0,'rgba(9,8,6,'+opacity+')');g.addColorStop(1,'rgba(9,8,6,0)');
   rect(g,0,Math.min(a,b),W,Math.abs(b-a));
  }
  const font=(size,weight='800',family='Pretendard',spacing=-.035)=>{
   c.font=weight+' '+size+'px '+family+',Pretendard, sans-serif';c.letterSpacing=size*spacing+'px';c.textBaseline='middle';
  };
  function line(v,x,y,size,max,color,align='center',weight='800',family='Pretendard',spacing=-.04){
   if(!v)return;
   font(size,weight,family,spacing);const final=Math.min(size,size*max/Math.max(c.measureText(v).width,1));
   font(final,weight,family,spacing);c.fillStyle=color;c.textAlign=align;c.fillText(v,x,y,max);
  }
  function block(v,x,y,size,max,height,color,align='left',weight='800',family='Pretendard',spacing=-.04){
   if(!v)return;
   let rows;
   for(;size>=24;size-=2){
    font(size,weight,family,spacing);rows=[];
    for(const word of v.trim().split(/\s+/)){
     const joined=rows.length?rows.at(-1)+' '+word:word;
     if(rows.length&&c.measureText(joined).width<=max)rows[rows.length-1]=joined;
     else rows.push(word);
    }
    if(rows.length*size*1.06<=height&&rows.every(r=>c.measureText(r).width<=max))break;
   }
   if(size<24){size=34;rows=[''];for(const ch of v){if(c.measureText(rows.at(-1)+ch).width>max*.64)rows.push('');rows[rows.length-1]+=ch}}
   rows.forEach((r,j)=>line(r,x,y+(j-(rows.length-1)/2)*size*1.055,size,max,color,align,weight,family,spacing));
  }
  if(i===0){
   photo();shade(0,H*.27,.55);shade(H,H*.39,.85);
   line(brand,77,114,65,logo?668:860,cream,'left');
   rect(accent,76,H*.56,89,11);
   block(heading,76,H*.708,150,930,H*.25,cream);
   line(product,76,H*.901,52,610,cream,'left','600');line(call+' ↗',1000,H*.901,42,300,cream,'right','680');
  }else if(i===1){
   photo(0,H,[.36,.33,.5,.4,.47,.52,.49,.55,.46][n]);
   const small=(y,color,x=540,align='center',max=920)=>block(heading,x,y,43,max,116,color,align,'670','DM',.063);
   const lower=n===0||n===1||n===3;
   const light=n===2||n===8;
   if(lower)shade(H,.45*H,.69);
   else if(light){if(s.sample<0||n===8)shadeLight()}
   else if(n===5)shade(0,H*.55,.6);
   else rect('#11100c40',0,0,W,H);
   function shadeLight(){const g=c.createLinearGradient(0,0,0,H*.48);g.addColorStop(0,'rgba(255,248,240,.84)');g.addColorStop(1,'rgba(255,248,240,0)');rect(g,0,0,W,H*.48)}
   if(n===0){
    line(brand,540,H*.766,184,933,cream,'center','italic 600','Bodoni,Georgia',-.055);small(H*.902,cream);
   }else if(n===1){
    const split=brand.trim().split(/\s+/),two=split.length>1;
    line(two?split[0]:brand,540,H*.758-(two?81:0),172,925,cream,'center','400','Georgia',-.06);
    if(two)line(split.slice(1).join(' '),540,H*.758+73,168,925,cream,'center','italic 600','Bodoni,Georgia',-.06);
    small(H*.924,cream);
   }else if(n===2){
    line(brand,540,H*.133,178,940,'#19172b','center','800','DM',-.076);small(H*.248,'#19172b');
   }else if(n===3){
    small(H*.663,cream,83,'left',885);
    line(brand,73,H*.807,269,915,cream,'left','800','DM',-.085);
   }else if(n===4){
    line(brand,540,H*.466,239,900,cream,'center','italic 600','Bodoni,Georgia',-.06);small(H*.618,cream);
   }else if(n===5){
    small(H*.116,accent);
    line(brand,540,H*.255,237,940,accent,'center','italic 600','Bodoni,Georgia',-.06);
   }else if(n===6){
    c.save();c.translate(93,H*.514);c.rotate(-.09);
    const words=brand.toUpperCase().split(/\s+/);
    line(words[0],0,words.length>1?-140:-20,303,864,accent,'left','italic 800','Barlow,Impact',-.03);
    if(words.length>1)line(words.slice(1).join(' '),0,103,299,865,accent,'left','italic 800','Barlow,Impact',-.03);
    small(words.length>1?308:170,accent,27,'left',858);c.restore();
   }else if(n===7){
    const words=brand.split(/\s+/),pair=words.length>1;
    line(words[0],540,H*.453-(pair?94:0),217,910,accent,'center','700','Georgia',-.06);
    if(pair)line(words.slice(1).join(' '),540,H*.453+88,215,910,accent,'center','700','Georgia',-.06);
    small(H*.67,cream);
   }else{
    line(brand,540,H*.156,244,915,ink,'center','italic 600','Bodoni,Georgia',-.062);small(H*.303,ink);
   }
  }else{
   rect(ink,0,0,W,H);line(brand,72,95,59,logo?675:930,cream,'left');
   block(heading,72,H*.267,154,930,H*.243,accent);
   photo(Math.round(H*.423),H-Math.round(H*.423),.37);
   rect(ink,55,H*.862,970,H*.093);
   line(product,96,H*.908,47,562,cream,'left','700');line(call+' ↗',973,H*.908,40,290,accent,'right');
  }
  if(logo)placeLogo(c,logo,i,n,H);
  if(watermark&&example(s)){rect('#171713c4',848,H-73,173,47);line(t('예시','SAMPLE'),934,H-49,27,150,'#fff')}
 }
 async function cover(n,canvas){
  n=Number(n);if(!valid(n)||!canvas?.getContext)return false;
  const d=defaults(n);
  try{const [img]=await Promise.all([asset(d),fontSet()]);draw(canvas,img,d,1,false,canvas.width===1080?1080:640);canvas.dataset.headline=d.lines[1];return true}
  catch{return false}
 }


 const btn=(key,body,css='',attrs='')=>`<button type="button" data-batch="${key}" class="${css}" ${attrs}>${body}</button>`;
 const field=(key,label,value,max)=>`<label><span>${label}</span><input type="text" autocomplete="off" value="${esc(value)}" data-bt-field="${key}" maxlength="${max}"></label>`;
 const ratio=()=>state.tall?'9:16':'4:5';
 const designName=()=>[t('사진 중심','Photo'),t('브랜드 중심','Brand'),t('문구 중심','Headline')];
 const note=s=>{if(panel?.isConnected)q('.bm-notice').textContent=s};
 const toastLocal=s=>{note(s);if(typeof toast==='function')toast(s)};
 const canvas=()=>document.createElement('canvas');
 const shortNames=()=>[t('반려동물','Pets'),t('헤어숍','Salon'),t('뷰티','Beauty'),t('사진관','Portraits'),t('카페','Café'),t('베이커리','Bakery'),t('러닝','Running'),t('식당','Dining'),t('꽃집','Florist')];
 const samples=()=>templates().map(([url,title],n)=>btn('set'+n,`<img src="${url}" alt=""><span>${shortNames()[n]}</span>`,'',`aria-pressed="${state.sample===n}" aria-label="${esc(dxAds()[n][2]+' · '+title)}"`)).join('');
 function open(){
  if(!state)change(defaults(4));translate();
  const key=++version;
  const art=state.sample<0?state.photo:templates()[state.template][0];
  const names=designName();
  const recent=[...drafts].filter(([n])=>n!==state.sample).at(-1);
  app.innerHTML=`<div class="bm">
   <div class="bm-top">
    <h1>${t('광고 시안 편집','Ad design studio')}</h1>
    <div>${btn('open',ico('FolderOpen',17)+t('저장한 시안','Saved designs'))}${btn('save',ico('Save',17)+t('이 기기에 저장','Save on device'),'bm-save')}</div>
   </div>
   <div class="bm-grid">
    <section class="bm-stage" aria-label="${t('시안 미리보기','Design preview')}">
     <div class="bm-strip"><strong class="bm-selected"></strong><div class="bm-switch">${btn('feed',t('피드','Feed')+' 4:5')}${btn('tall',t('스토리','Story')+' 9:16')}</div></div>
     <div class="bm-gallery">
      <div class="bm-options" role="group" aria-label="${t('시안 선택','Select a design')}">
       ${names.map((name,i)=>btn('zoom'+i,`<canvas width="160" height="200"></canvas><b>${letters[i]}</b>`,'bm-preview',`aria-label="${letters[i]} · ${name}"`)).join('')}
      </div>
      ${btn('enlarge','<canvas width="640" height="800" id="btMain"></canvas><i>'+ico('Expand',17)+'</i>','bm-main',`aria-label="${t('선택한 시안 확대','Enlarge selected design')}"`)}
     </div>
     <div class="bm-foot"><span class="bm-caption"></span>${btn('single',ico('Download',15)+t('현재 시안 저장','Save PNG'))}</div>
    </section>
    <div class="bm-controls">
     <section class="bm-writing">
      <div class="bm-lines">${state.lines.map((v,i)=>field(i,t(letters[i]+'안 문구','Headline '+letters[i]),v,60)).join('')}</div>
      <div class="bm-photo">
       <img alt="" src="${art}">
       <div>${btn('upload',ico('ImagePlus',18)+t('내 사진으로 바꾸기','Change photo'),'bm-photo-btn')}${btn('samples',t('다른 예시','Samples')+ico('ChevronDown',15))}</div>
       <input id="btPhoto" type="file" hidden accept="image/png,image/jpeg,image/webp">
      </div>
      ${recent?btn('resume',ico('RotateCcw',14)+t('이전 작업 열기 · ','Resume · ')+esc(recent[1].store||shortNames()[recent[1].template]),'bm-resume',`data-key="${recent[0]}"`):''}
      <p class="bm-guide">${t('사진을 바꿔도 문구와 선택한 시안은 유지됩니다.','Use a photo cleared for ads. Changing it keeps your text and selected design.')}</p>
     </section>
     <section class="bm-details">
      <div class="bm-row"><h2>${t('매장 정보','Business details')}</h2>${btn('clear',ico('RotateCcw',14)+t('예시로 초기화','Reset sample'))}</div>
      <div class="bm-fields">
       ${field('store',t('가게 이름','Shop name'),state.store,60)}
       ${field('industry',t('업종','Industry'),state.industry,40)}
       ${field('sector',t('상품 또는 서비스','Product or service'),state.sector,64)}
       <label><span>${t('광고 목표','Ad goal')}</span><select data-bt-field="goal" aria-label="${t('광고 목표','Ad goal')}">${[t('예약','Bookings'),t('방문','Visits'),t('판매','Sales')].map((v,i)=>`<option value="${i}" ${state.goal===i?'selected':''}>${v}</option>`).join('')}</select></label>
      </div>
      <div class="bm-logo-row">
       <span>${state.logo?`<img alt="${t('매장 로고','Shop logo')}" src="${state.logo}">`:''}${t('매장 로고','Shop logo')} ${state.logo?'':`<small>${t('선택','Optional')}</small>`}</span>
       <div>${btn('logo',ico(state.logo?'Pencil':'Plus',15)+(state.logo?t('로고 변경','Change logo'):t('로고 추가','Add logo')))}${state.logo?btn('noLogo',t('제거','Remove')):''}</div>
       <input type="file" id="btLogo" hidden accept="image/png,image/jpeg,image/webp">
      </div>
      <p class="bm-warning"></p>
     </section>
     <div class="bm-end">
      <div class="bm-buttons">${btn('zip',ico('Download',18)+t('6장 모두 저장','Save 6 as ZIP'))}${btn('handoff','','bm-next')}</div>
      <p class="bm-notice" role="status" aria-live="polite"></p>
     </div>
     <p class="bm-legal">${t('시안 3종을 피드와 스토리용으로 각각 저장합니다. 총 6장, ZIP 파일 1개입니다.','Save all three designs in both feed and story sizes as a ZIP with six images.')}</p>
    </div>
   </div>
   <dialog class="bm-dialog"></dialog>
  </div>`;
  panel=app.querySelector('.bm');const root=panel;
  panel.addEventListener('input',input);panel.addEventListener('click',action);
  panel.addEventListener('change',e=>{if(e.target.id==='btPhoto'&&e.target.files[0])replacePhoto(e.target.files[0]);if(e.target.id==='btLogo'&&e.target.files[0])replaceLogo(e.target.files[0])});
  panel.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()});
  panel.addEventListener('drop',e=>{e.preventDefault();e.stopPropagation();if(e.dataTransfer.files[0]&&!busy)replacePhoto(e.dataTransfer.files[0])});
  q('dialog').addEventListener('click',e=>{if(e.target===q('dialog'))q('dialog').close()});
  sync();ready=false;lock(true);
  Promise.all([source||asset(state),decodeLogo(state.logo),fontSet()]).then(([img,logo])=>{
   if(key!==version||!active(root))return;
   source=img;brandAsset=logo;ready=true;
   panel.classList.toggle('bm-has-logo',!!logo);
   if(logo)q('.bm-logo-row img').style.backgroundColor=logo.bg;
   paint();lock(busy);
   if(focus)q('[data-batch="'+focus+'"]')?.focus({preventScroll:true});focus='';
  }).catch(()=>{if(active(root)&&key===version){lock(false);note(t('사진을 열 수 없습니다. 다른 사진을 골라 주세요.','Cannot open that photo. Choose a different one.'))}});
 }
 function sync(){
  const j=current();
  q('.bm-selected').textContent=state.design+' · '+designName()[j];
  q('.bm-next').innerHTML=t(state.design+'안으로 광고 시작','Plan ad '+state.design)+ico('ArrowUpRight',18);
  q('[data-batch=tall]').setAttribute('aria-pressed',String(state.tall));
  q('[data-batch=feed]').setAttribute('aria-pressed',String(!state.tall));
  all('.bm-preview').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===j)));
  all('.bm-lines label').forEach((el,i)=>el.hidden=i!==j);
  q('.bm-caption').textContent=(state.sample===-1?t('내 사진','My photo'):t('예시 사진','Sample photo'))+' · '+(state.tall?'1080 × 1920':'1080 × 1350');
  q('.bm-warning').textContent=example(state)?t('예시 사진 또는 상호가 포함되어 있습니다. 광고 계획을 저장하기 전에 확인해 주세요.','Includes a sample photo or shop name. Check your details before requesting an ad.'):t('선택한 시안과 축소한 사진이 의뢰서에 포함됩니다.','The design and resized photo will be included in your request.');
  panel.classList.toggle('bm-tall',state.tall);
 }
 function paint(){
  if(!ready||!panel?.isConnected)return;
  sync();draw(q('#btMain'),source,state,current(),state.tall,720);
  all('.bm-preview canvas').forEach((c,i)=>draw(c,source,state,i,state.tall,216));
 }
 function mark(key){if(!state.edited.includes(key))state.edited.push(key)}
 function input(e){
  const key=e.target.dataset.btField;
  if(key===undefined||busy)return;
  const v=e.target.value;
  if(['store','sector','industry'].includes(key))state[key]=v;
  else if(key==='goal')state.goal=Number(v);
  else state.lines[+key]=v;
  mark(key);note('');cancelAnimationFrame(raf);raf=requestAnimationFrame(paint);
 }
 function lock(yes){all('button,input,select').forEach(x=>x.disabled=yes)}
 async function replacePhoto(file){
  if(busy)return;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>18*1024*1024)return toastLocal(t('18MB 이하 JPG, PNG 또는 WebP를 골라 주세요.','Choose a JPG, PNG or WebP up to 18 MB.'));
  const root=panel,url=URL.createObjectURL(file),key=++version;
  lock(true);note(t('사진을 여는 중입니다.','Opening photo…'));
  try{
   const img=await decode(url);if(!active(root)||key!==version)return;
   const photo=resized(img,1920,.93);
   const normalized=await decode(photo);if(!active(root)||key!==version)return;
   state.photo=photo;state.sample=-1;source=normalized;
   focus='upload';open();
  }catch{if(active(root))toastLocal(t('사진을 읽을 수 없습니다. 다른 사진을 골라 주세요.','Could not read this photo. Try another file.'))}
  finally{URL.revokeObjectURL(url);if(active(root)&&key===version)lock(false)}
 }
 function resized(img,edge,quality){
  const c=canvas(),scale=Math.min(1,edge/Math.max(img.width,img.height));
  c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));
  const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
  const result=c.toDataURL('image/jpeg',quality);c.width=1;return result;
 }
 function previewURL(w,quality=.9){
  const c=canvas();draw(c,source,state,current(),state.tall,w);const jpg=c.toDataURL('image/jpeg',quality);c.width=1;return jpg;
 }
 function request(){
  const heading=state.lines[current()].trim();
  if(!heading)return invalid(current(),t('선택한 시안의 문구를 입력하세요.','Add your selected headline.'));
  for(const k of ['store','sector','industry'])if(!state[k].trim())return invalid(k,t('매장 정보를 입력하세요.','Please complete the shop details.'));
  const s=clone(state),n=s.template;
  const memo=[s.sample<0?t('매장 사진','Shop photo'):t('참고 예시 · ','Sample · ')+dxAds()[n][2],s.design+t('안',' design'),ratio(),heading].join(' / ').slice(0,210).toWellFormed();
  const image=previewURL(1080,.92),photo=resized(source,1440,.9);
  batchRequest({store:s.store.trim(),industry:s.industry.trim(),sector:s.sector.trim(),goal:s.goal,memo,sample:s.sample,template:n,design:s.design,headline:heading,image,photo,logo:s.logo,lines:s.lines,tall:s.tall,isExample:example(s)});
 }
 function invalid(k,text){
  if(typeof k==='number'){state.design=letters[k];paint()}
  q('[data-bt-field="'+k+'"]').focus();toastLocal(text);
 }
 function modal(title,html){
  const d=q('dialog');
  d.innerHTML=`<div class="bm-row"><h2>${esc(title)}</h2>${btn('close',ico('X',21),'',`aria-label="${t('닫기','Close')}"`)}</div>`+html;
  if(!d.open)d.showModal();
 }
 function zoom(){
  modal(state.design+' · '+ratio(),`<canvas class="bm-full"></canvas><div class="bm-row">${btn('prev',ico('ChevronLeft',21),'',`aria-label="${t('이전','Previous')}"`)}${btn('single',ico('Download',16)+t('PNG 저장','Save PNG'))}${btn('choose',t('선택','Choose'),'bm-next')}${btn('next',ico('ChevronRight',21),'',`aria-label="${t('다음','Next')}"`)}</div>`);
  draw(q('.bm-full'),source,state,current(),state.tall,1080);
 }

 const crcTable=Uint32Array.from({length:256},(_,n)=>{
  for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;
  return n>>>0;
 });
 async function archive(files){
  const local=[],directory=[];
  let offset=0,dirBytes=0;
  for(const {name,blob} of files){
   const bytes=new Uint8Array(await blob.arrayBuffer()),filename=new TextEncoder().encode(name);
   let crc=0xffffffff;
   for(const b of bytes)crc=(crc>>>8)^crcTable[(crc^b)&255];
   crc=(crc^0xffffffff)>>>0;
   const header=central=>{
    const size=central?46:30,u=new Uint8Array(size+filename.length),v=new DataView(u.buffer);
    let j=0;const u16=n=>{v.setUint16(j,n,true);j+=2},u32=n=>{v.setUint32(j,n,true);j+=4};
    u32(central?0x02014b50:0x04034b50);
    if(central)u16(20);
    u16(20);u16(0x800);u16(0);u16(0);u16(33);u32(crc);u32(blob.size);u32(blob.size);u16(filename.length);
    if(central)v.setUint32(42,offset,true);
    u.set(filename,size);return u;
   };
   const a=header(false),b=header(true);local.push(a,blob);directory.push(b);
   offset+=a.byteLength+blob.size;dirBytes+=b.byteLength;
  }
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);
  end.setUint32(12,dirBytes,true);end.setUint32(16,offset,true);
  return new Blob([...local,...directory,end],{type:'application/zip'});
 }


 function database(){
  if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
   const job=indexedDB.open(dbName,1);
   job.onupgradeneeded=()=>job.result.createObjectStore('drafts',{keyPath:'id'});
   job.onsuccess=()=>resolve(job.result);job.onblocked=job.onerror=()=>reject(Error('storage'));
  });
  return dbPromise;
 }
 async function records(op,value){
  const db=await database();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('drafts',op==='getAll'?'readonly':'readwrite'),table=tx.objectStore('drafts');
   const job=op==='getAll'?table.getAll():table[op](value);
   tx.oncomplete=()=>resolve(job.result);tx.onabort=tx.onerror=()=>reject(Error('storage'));
  });
 }
 async function save(){
  const root=panel;
  try{
   const entry={...clone(state),id:crypto.randomUUID(),at:Date.now(),thumb:previewURL(200,.76)};
   await records('put',entry);
   if(active(root))toastLocal(t('이 브라우저에 저장했습니다. ‘저장한 시안’에서 다시 열 수 있습니다.','Saved in this browser. Reopen from Saved designs.'));
  }catch{if(active(root))toastLocal(t('저장하지 못했습니다. 브라우저 저장 권한과 여유 공간을 확인하세요.','Not saved. Check your browser’s storage access and available space.'))}
 }
 let saved=[];
 async function library(){
  const root=panel;
  try{
   const data=await records('getAll');if(!active(root))return;
   saved=data.sort((a,b)=>b.at-a.at);
   const rows=saved.map((d,i)=>`<div class="bm-record">
    ${btn('read'+i,`<img src="${imageURL(d.thumb)?d.thumb:''}" alt=""><span><b>${esc(d.store||d.industry)} · ${esc(d.design)}</b><small>${esc(d.sector)} · ${esc(new Date(d.at).toLocaleString(lang==='ko'?'ko-KR':'en-US'))}</small></span>`)}
    ${btn('remove'+i,ico('Trash2',16),'',`aria-label="${t('시안 삭제','Delete design')} ${i+1}"`)}
   </div>`).join('');
   modal(t('저장한 시안','Saved designs'),`<p>${t('이 브라우저에만 저장됩니다. 시안을 연 뒤 사진을 바꾸면 매장 정보와 문구를 다시 쓸 수 있어요.','Saved in this browser only. Open a design and replace the photo to reuse your details and copy.')}</p>${rows||'<p>'+t('저장한 시안이 없습니다.','No saved designs yet.')+'</p>'}`);
  }catch{if(active(root))toastLocal(t('시안을 열 수 없습니다. 브라우저 저장 권한을 확인하세요.','Check browser storage access.'))}
 }
 function action(e){
  const b=e.target.closest('[data-batch]'),k=b?.dataset.batch;
  if(!k||busy)return;
  if(k==='close'||k==='choose'){q('dialog').close();return}
  if(k==='samples'){modal(t('업종별 예시','Browse samples'),`<div class="bm-samples">${samples()}</div><p>${t('편집한 예시는 이 탭에서 다시 열 수 있습니다. 오래 보관하려면 기기에 저장하세요.','Edited samples stay in this tab. Save them on your device for future visits.')}</p>`);return}
  if(k.startsWith('set')){if(applySample(+k.slice(3))){focus='samples';open()}return}
  if(k==='resume'){const d=drafts.get(+b.dataset.key);if(d){stash();change(clone(d));drafts.delete(d.sample);open()}return}
  if(k==='open'){library();return}
  if(k.startsWith('read')){if(restore(saved[+k.slice(4)])){open();note(t('시안을 열었습니다. 사진만 바꿔도 됩니다.','Design reopened. Replace the photo when ready.'))}return}
  if(k.startsWith('remove')){const i=+k.slice(6);modal(t('저장한 시안을 삭제할까요?','Delete this saved design?'),`<p>${esc(saved[i].store)} · ${esc(saved[i].design)}</p><div class="bm-row">${btn('open',t('취소','Cancel'))}${btn('delete'+i,t('삭제','Delete'))}</div>`);return}
  if(k.startsWith('delete')){records('delete',saved[+k.slice(6)].id).then(library).catch(()=>toastLocal(t('삭제하지 못했습니다.','Delete failed.')));return}
  if(k==='clear'){modal(t('이 예시를 처음부터 열까요?','Reset this sample?'),`<p>${t('현재 사진과 수정 내용이 사라집니다. 기기에 저장한 시안은 유지됩니다.','This clears current edits and photo. Saved designs stay on this device.')}</p><div class="bm-row">${btn('close',t('취소','Cancel'))}${btn('reset',t('초기화','Reset'))}</div>`);return}
  if(k==='reset'){drafts.delete(state.sample);change(defaults(state.template));open();return}
  if(k==='logo'){q('#btLogo').value='';q('#btLogo').click();return}
  if(k==='noLogo'){state.logo='';brandAsset=null;mark('logo');focus='logo';open();return}
  if(k==='upload'){q('#btPhoto').value='';q('#btPhoto').click();return}
  if(!ready)return;
  if(k==='feed'||k==='tall'){state.tall=k==='tall';mark('tall');paint()}
  if(k.startsWith('zoom')){state.design=letters[Number(k.at(-1))];mark('design');paint()}
  if(k==='prev'||k==='next'){state.design=letters[(current()+(k==='prev'?2:1))%3];mark('design');paint();zoom()}
  if(k==='enlarge')zoom();
  if(k==='save')save();
  if(k==='handoff')request();
  if(k==='zip'||k==='single')download(k==='single');
 }
 async function download(single){
  const missing=single?[current()].find(i=>!state.lines[i].trim()):[0,1,2].find(i=>!state.lines[i].trim());
  if(missing!==undefined){q('dialog').close();return invalid(missing,t('시안에 쓸 문구를 적어 주세요.','Please enter a headline.'))}
  const root=panel,token=version,files=[],prefix=example(state)?'BOTTOPIA_SAMPLE':'BOTTOPIA';
  const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(1,1):canvas();
  busy=true;lock(true);
  try{
   for(const i of single?[current()]:[0,1,2])for(const tall of single?[state.tall]:[false,true]){
    if(token!==version||!active(root))return;
    note(t('저장 준비 중','Preparing PNGs')+' · '+(files.length+1)+' / '+(single?1:6));
    draw(c,source,state,i,tall,1080,true);
    const blob=c.convertToBlob?await c.convertToBlob({type:'image/png'}):await new Promise((resolve,reject)=>c.toBlob(file=>file?resolve(file):reject(Error()),'image/png'));
    files.push({name:prefix+'_'+letters[i]+'_'+(tall?'9x16':'4x5')+'.png',blob});
   }
   const blob=single?files[0].blob:await archive(files);
   if(token===version&&active(root)){saveFile(blob,single?files[0].name:prefix+'_6.zip');note(t('브라우저의 다운로드를 확인하세요.','Check your downloads.'))}
  }catch{if(active(root))toastLocal(t('저장하지 못했습니다. 다시 시도해 주세요.','Could not export. Please try again.'))}
  finally{c.width=1;busy=false;if(panel?.isConnected&&ready)lock(false)}
 }
 async function proof12(spec){
  const [img,logo]=await Promise.all([asset(spec),decodeLogo(spec.logo),fontSet()]);
  return (canvas,state,index,w=600,stamp=false)=>draw(canvas,img,state,index,state.tall,w,stamp,logo);
 }
 return {archive,open,applySample,restore,cover,defaults,proof12};
})();
