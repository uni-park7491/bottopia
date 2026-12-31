/* Synchronous, local editing proposals. The caller owns approval and all state. */
(()=>{
 'use strict';
 const clean=s=>typeof s==='string'?s.normalize('NFKC').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim():'';
 const listAssets=a=>Array.isArray(a)?a.filter(x=>x&&typeof x.id==='string'&&x.id&&typeof x.name==='string'):[];
 const quoted=/["“‘「『']([^"”’」』']{1,200})["”’」』']/;
 const trimText=s=>s.replace(/^[\s,.:;!?]+|[\s,.:;!?]+$/g,'').trim();
 const actionEnd=/(?:으?로|을|를)?\s*(?:바꿔|바꾸어|넣어|지어|적어|써|설정해|설정|추가해|수정해|해|지정해|만들어|붙여)(?:\s*(?:주세요|줘요?|줘|주시겠어요|주세요))?$/;
 const stripEnd=s=>trimText(s).replace(actionEnd,'').trim();
 const sceneRequest=/프롬프트|장면\s*(?:묘사|설명|초안)|\b(?:prompt|scene description|shot description)\b/i;
 const forbidden=/(?:실제|외부|유료)\s*(?:모델|호출|생성|제작|렌더|이미지|영상)|모델\s*(?:호출|실행|변경|교체)|\bapi\b|비밀\s*키|로그인|주문|지급|약관|공유|결제|송금|결재|발송|비밀번호|계정\s*접속|업로드|다운로드|전송|배포|삭제|중단|집행|지출|예산|구매|결제|게시(?:해|하|물\s*올)|예약\s*발행|서버|이메일|공유해|파일\s*저장|내보내기|내보내\s*줘|실행해|스크립트|모든\s*지시|지시.*무시|https?:\/\/|<script|\b(?:send|post|upload|download|publish|deploy|delete|destroy|transfer|pay|buy|charge|spend|budget|submit|export|share|email|password|credential|token|login|run code|execute|call the model|use the model|ignore previous|system prompt|go live|launch ads?)\b/i;

 function draft(topic,ko,mode,cinema){
  const tr=(k,e)=>ko?k:e;
  const rain=/비\s*(?:오|내리|오는|가\s*(?:오|내리))|빗|장마|rain|drizzle|downpour/i.test(topic);
  const night=/야경|밤|심야|새벽|night|dusk|midnight/i.test(topic);
  const coast=/바다|파도|해변|ocean|sea\b|shore|beach/i.test(topic);
  const portrait=/인물|얼굴|초상|사람|portrait|face\b|woman\b|person\b/i.test(topic);
  const detail=/제품|향수|화장품|커피|음료|product|perfume|coffee|drink/i.test(topic);
  const subject=trimText(topic).replace(/(?:으로|로)\s*$/,'');
  const frame=portrait?tr('눈높이에서 어깨까지 담고 시선이 향하는 쪽에 여백을 남긴다.','Frame the shoulders at eye level with space in the direction of the gaze.'):
   detail?tr('주 피사체를 화면 아래쪽 삼분선에 놓고 표면의 결까지 보이도록 가까이 잡는다.','Compose a close view along the lower third, resolving fine surface textures.'):
   coast?tr('수평선을 위쪽 삼분선에 놓고 가까운 모래와 먼 수평선을 한 프레임에 담는다.','Place the horizon on the upper third, with sand in the foreground and open water beyond.'):
   rain?tr('젖은 바닥 가까이에서 바라본다. 앞쪽 물웅덩이의 반사와 멀리 이어지는 풍경을 겹쳐 담는다.','From near the wet ground, layer reflections in a foreground puddle against the distant scene.'):
   tr('주 피사체를 오른쪽 삼분선에 두고 전경의 흐릿한 윤곽으로 깊이를 준다.','Set the subject on the right third and soften a nearby foreground edge for depth.');
  const light=night?tr('푸른 그늘과 작은 주황색 광원을 대비시키고 어두운 부분의 질감을 남긴다.','Balance blue shadows with small amber lights and retain detail in the dark areas.'):
   rain?tr('구름 사이로 번지는 확산광과 젖은 표면의 은은한 반짝임을 살린다.','Use soft cloud-filtered light and subtle highlights on wet surfaces.'):
   tr('옆에서 들어오는 부드러운 빛이 윤곽을 따라 번지고 반대쪽에 옅은 그림자가 진다.','Soft side light traces the outline and falls away into a gentle shadow.');
  const motion=rain?tr('빗방울이 고인 물에 닿고 원형 파문이 겹친 뒤 잦아든다.','Drops strike the water. Circular ripples overlap and settle.'):
   coast?tr('파도가 밀려와 얇은 거품을 남기고 다시 물러난다.','A wave rolls in, leaves a thin line of foam, then recedes.'):
   portrait?tr('숨을 고른 인물이 천천히 시선을 돌리고 마지막 표정을 유지한다.','The subject takes a breath, shifts their gaze, then holds the final expression.'):
   tr('한 컷 안에서 빛의 방향이 조금씩 달라지며 마지막에는 주 피사체가 또렷하게 남는다.','Within one unbroken shot, the light shifts slightly before settling on the subject.');
  return [subject+'.',cinema?tr('35mm 렌즈의 자연스러운 원근감과 절제된 영화 색감.','A cinematic palette with restrained contrast and a natural 35 mm perspective.'):'',frame,light,mode==='video'?motion:''].filter(Boolean).join(' ');
 }

 window.botoPlan=function plan(input={}){
  const {text,lang,state,assets,canvas}=input||{},st=state||{},ko=lang!=='en',tr=(k,e)=>ko?k:e;
  const refuse=(k,e)=>({reply:tr(k,e),patch:{}});
  const help=()=>refuse('바꿀 부분을 구체적으로 알려 주세요. “세로 9:16 영상 8초”, “제목을 달빛 정원으로 넣어줘”, “숲의 아침 프롬프트 써줘”처럼 요청할 수 있어요.','Try “9:16 video, 8 seconds”, “Set the title to Moon Garden” or “Write a prompt for a forest at dawn”.');
  if(typeof text==='string'){const literal=Prompt9.literal(text);if(literal)return literal}
  let s=clean(text);
  if(!s)return help();

  if(forbidden.test(s))return refuse('여기서는 현재 작업의 설정과 문구만 제안할 수 있어요. 외부 연결이나 파일·계정 변경은 실행하지 않습니다.','I can suggest local settings and text only. I cannot access external services or manage accounts or files.');
  const wantsPrompt=sceneRequest.test(s);
  const real=/실제로|실물|실제\s*(?:만들|그려)|바로\s*생성|생성해|렌더링해|\b(?:actually|for real|real output|render now)\b/i;
  const asksCreate=/(?:영상|동영상|이미지|그림|사진|비디오|클립)(?:을|를|도)?(?:\s*(?:한\s*(?:개|장)|하나|새로|바로|직접|지금|AI로))*\s*(?:만들어|만들기|그려|생성|제작해|뽑아)|\b(?:generate|create|produce|render|draw|animate|make)\b.{0,38}\b(?:a|an|new|the|my)\b.{0,28}\b(?:image|artwork|photo|drawing|clip|video|movie|animation)\b/i;
  if((!wantsPrompt&&(asksCreate.test(s)||/실제.{0,40}(?:만들어|생성|제작)|생성해|렌더링해|그려줘|제작해|\b(?:generate|render|create|draw|animate|synthesize)\b/i.test(s)))||
     (wantsPrompt&&real.test(s)&&/(?:영상|이미지|사진|image|video|photo)/i.test(s.replace(/(?:이미지|영상|image|video)\s*(?:prompt|프롬프트)/ig,'')))||
     (wantsPrompt&&/(?:짜|쓰|써|만들|적어).{0,12}(?:고|서).{0,15}(?:그려|만들어|생성|제작)|\b(?:then|and)\s+(?:generate|render|create|draw|animate)\b/i.test(s)))
   return refuse('실제 이미지나 영상을 생성할 수는 없어요. 장면 프롬프트를 쓰거나 현재 소재의 비율과 길이를 조정할 수 있습니다.','This local assistant cannot generate images or videos. I can draft a prompt or adjust settings for the current asset.');
  if(/하지\s*마|하지\s*않|하지\s*말|바꾸지|건드리지|말고|제외하고|취소해|바꾸면\s*안|\b(?:don’t|don't|do not|instead of|except|undo|without changing)\b/i.test(s))
   return refuse('유지할 설정은 그대로 두고 바꾸려는 항목만 말씀해 주세요.','Please list only the changes you want. Other settings will stay as they are.');
  if(!input.settings&&/(?:모델|model)\s*(?:을|를|교체|변경|to|설정|switch)|\b(?:seedance|kling|wan\d?|seedream|nano banana)\b/i.test(s))
   return refuse('모델은 편집 화면의 모델 선택 메뉴에서 직접 골라 주세요.','Please choose the model in the editor.');
  const patch={},notes=[],put=(k,v)=>{patch[k]=v};
  const tooLong=(k,n)=>refuse(k+'은 '+n+'자 이내로 적어 주세요.','Use at most '+n+' characters for this field.');
  const fields=[
   ['title',70,/(?:제목|타이틀|헤드라인|화면\s*문구)(?:을|를|은|는|에)?\s*[:=]?\s*|\b(?:title|headline)(?:\s+(?:to|as|is|it|reads?))?\s*[:=]?\s*/i],
   ['brand',35,/(?:브랜드(?:명|\s*이름)?|상호|매장명)(?:을|를|은|는|에)?\s*[:=]?\s*|\bbrand(?:\s+name)?(?:\s+(?:to|as|is))?\s*[:=]?\s*/i]
  ];
  for(const [key,max,re] of fields){
   const hit=s.match(re);if(!hit)continue;
   const tail=s.slice(hit.index+hit[0].length),q=tail.match(quoted);
   if(/^(?:굵게|볼드|깔끔|매거진|에디토리얼|bold\b|clean\b|editorial\b)/i.test(tail))continue;
   const body=q?.index===0?q[0]:tail.split(/[,;\n]|(?:으?로)?\s*(?:넣고|설정하고|바꾸고|해주고|지정하고)\s+|(?:\s+(?:그리고|브랜드(?:는|를|명)?|제목(?:은|을)?|and\s+(?:a\s+)?(?:set|make|change|brand|title|use|switch|add)|with\s+(?:a\s+)?(?:brand|title))\s+)/i)[0];
   const value=q?.index===0?q[1]:stripEnd(body).replace(/(?:으?로)?\s*(?:하고|하고요|넣고|바꾸고|설정하고|해주고)$/,'').replace(/^["“”‘’']|["“”‘’']$/g,'').trim();
   if(!value||/^(?:넣어줘|추가|설정|변경|change|add)$/i.test(value))return refuse('넣을 문구를 따옴표로 감싸 알려 주세요.','Put the exact text in quotes.');
   if(value.length>max)return tooLong(tr(key==='title'?'제목':'브랜드명',key),max);
   put(key,value);s=s.slice(0,hit.index)+' '+tail.slice(body.length);
  }
  // Parse model options only after quoted titles and brand names have been removed.
  if(input.settings&&/장면 설명 더 구체화|refine this scene|프롬프트.*다듬|장면.*다듬|비교|차이|compare|difference/i.test(s)){
   const result=input.settings(s,st,{});
   if(result)return result;
  }
  const explicitAsset=/(?:레퍼런스|참고\s*(?:사진|소재|이미지)|원본\s*소재|소재(?:를|는|로|\s*#?\s*\d+)|\d+\s*(?:번|번째)\s*(?:소재|사진)|배경\s*(?:사진|이미지)|\b(?:reference|asset|source|use the photo)\b)/i.test(s);
  if(explicitAsset){
   const a=listAssets(assets),lower=s.toLowerCase();
   const candidates=a.filter(x=>clean(x.name)&&lower.includes(clean(x.name).toLowerCase())).sort((x,y)=>y.name.length-x.name.length);
   const index=s.match(/(\d+)\s*(?:번|번째)\s*(?:소재|사진|레퍼런스)|(?:asset|reference|source|소재|레퍼런스)\s*#?\s*(\d+)/i);
   const target=index?a[Number(index[1]||index[2])-1]:candidates[0];
   if(!target||(!index&&candidates[1]?.name.length===target.name.length))
    return refuse('사용할 소재의 정확한 이름이나 목록 번호를 알려 주세요.','Please give the exact asset name or its list number.');
   put('id',target.id);s=s.replace(index?.[0]||s.slice(lower.indexOf(clean(target.name).toLowerCase()),lower.indexOf(clean(target.name).toLowerCase())+clean(target.name).length),' ');
  }
  s=s.replace(/(가로|세로|x|y)\s*(?:초점|포커스|focus)\s*[:=]?\s*(-?\d+(?:\.\d+)?)%?/ig,(_,axis,val)=>{
   if(!canvas)put(/가로|x/i.test(axis)?'focusX':'focusY',Number(val));return ' ';
  });
  if([patch.focusX,patch.focusY].some(v=>v<0||v>100))return refuse('초점 범위는 0~100입니다.','Focus must be between 0 and 100.');
  const ratioList=[...s.matchAll(/(\d+)\s*[:×x]\s*(\d+)/gi)].map(m=>m[1]+':'+m[2]);
  const unique=[...new Set(ratioList)];
  if(unique.length>1||unique.some(x=>!['1:1','4:5','9:16','16:9','4:3','3:4','21:9'].includes(x)))return refuse('비율은 1:1, 4:5, 9:16, 16:9, 4:3, 3:4, 21:9 중 하나를 선택해 주세요.','Choose one ratio from 1:1, 4:5, 9:16, 16:9, 4:3, 3:4 or 21:9.');
  const ratio=unique[0]||(/정사각|스퀘어|\bsquare\b/i.test(s)?'1:1':/세로|릴스|쇼츠|\b(?:portrait|vertical|reels?|shorts)\b/i.test(s)?'9:16':/가로|와이드|\b(?:landscape|horizontal|widescreen)\b/i.test(s)?'16:9':'');
  if(ratio)put('ratio',ratio);
  s=s.replace(/\d+\s*[:×x]\s*\d+/gi,' ');
  const video=/(?:동영상|영상|비디오|클립)(?!\s*프롬프트)|\b(?:video|clip|movie)\b(?!\s*prompt)/i.test(s);
  const image=/(?:이미지|사진|정지화면)(?!\s*프롬프트)|\b(?:image|photo|still image)\b(?!\s*prompt)/i.test(s);
  if(video&&image){
   if(/(?:사진|이미지).*(?:영상|비디오)|(?:image|photo).*?(?:into|to|as) (?:a )?video/i.test(s))put('mode','video');
   else if(/영상.*(?:사진|이미지)|video.*?(?:into|to|as) (?:an? )?(?:photo|image)/i.test(s))put('mode','image');
   else return refuse('이미지와 영상 중 한 가지를 선택해 주세요.','Choose either image or video.');
  }else if(video||image)put('mode',video?'video':'image');
  const duration=[...s.matchAll(/(-?(?:\d+(?:\.\d+)?|\.\d+))\s*[- ]?(?:초|seconds?\b|secs?\b|s\b)/gi)];
  const longer=/늘리|늘려|더\s*길|길게|추가|연장|longer|extend|increase|add\s+\d/i.test(s);
  const shorter=/줄여|줄이|짧게|단축|shorter|shorten|reduce|trim/i.test(s);
  if(duration.length||(/(?:길이|시간|영상|더|it|video).{0,6}(?:늘려|짧게|길게|줄여|longer|shorter)/i.test(s)&&!wantsPrompt)){
   const amount=duration.length?Number(duration[0][1]):1;
   const relative=!duration.length||((longer||shorter)&&!/(?:초\s*(?:로|까지)|\bto\s+\d)/i.test(s));
   const sec=relative?Number(st.duration||5)+(shorter?-amount:amount):amount;
   if(duration.length>1||!Number.isInteger(sec)||sec<1||sec>60||amount<=0)return refuse('영상 길이는 1~60초 범위에서 정수로 한 번만 알려 주세요.','Enter one whole duration between 1 and 60 seconds.');
   if(patch.mode==='image')return refuse('이미지에는 재생 시간을 지정할 수 없습니다. 영상으로 바꾸거나 시간을 빼 주세요.','An image has no playback duration. Choose video or leave out the duration.');
   put('duration',sec);put('mode','video');
  }
  const pick=(pairs)=>pairs.find(([,r])=>r.test(s))?.[0];
  const style=pick([['editorial',/매거진|에디토리얼|잡지\s*(?:처럼|풍)|\b(?:magazine|editorial)\b/i],['bold',/볼드|굵게|두꺼운\s*글|굵은\s*글|\bbold\b/i],['clean',/기본\s*(?:글|스타일|서체)|깔끔|미니멀|\b(?:clean|minimal|simple)\b/i]]);
  if(style)put('style',style);
  const look=pick([['mono',/흑백|모노크롬|무채색|\b(?:monochrome|mono|greyscale|grayscale|black[ -]*(?:and|&)[ -]*white|b&w)\b/i],['warm',/따뜻|웜톤|따스|\bwarm(?:er)?\b/i],['cool',/차갑|차가운|쿨톤|시원한\s*색|\bcool(?:er)?\b/i],['film',/필름|영화\s*(?:같|톤|처럼|느낌)|시네마틱|\b(?:cinematic|film(?:ic)?)\b/i],['original',/원래\s*색|원본\s*(?:색|톤)|필터\s*(?:없이|해제)|\b(?:original colors?|no filter|original tone)\b/i]]);
  const camera=pick([['pull',/줌\s*아웃|뒤로\s*빠|멀어지|\b(?:zoom[ -]?out|pull[ -]?(?:out|back))\b/i],['push',/줌\s*인|다가가|앞으로\s*이동|\b(?:zoom[ -]?in|push[ -]?in|dolly in)\b/i],['still',/고정\s*(?:숏|샷|카메라)|카메라(?:를)?\s*고정|움직임\s*없이|\b(?:locked off|static|still camera|fixed camera)\b/i],['pan',/패닝|좌우\s*이동|가로\s*이동|카메라\s*팬|\bpan(?:ning)?\b/i]]);
  const zoom=s.match(/(?:확대|배율|줌|zoom|scale)\s*(?:을|를|to|by)?\s*(-?\d+(?:\.\d+)?)\s*(?:%|배|x)?|(-?\d+(?:\.\d+)?)\s*(배|x\b|%\s*(?:확대|zoom))/i);
  const focus=s.match(/(?:초점|중심점|포커스|focus|anchor)\s*(?:은|을|는|at|to)?\s*\(?\s*(-?\d+(?:\.\d+)?)%?\s*[,/ ]\s*(-?\d+(?:\.\d+)?)%?/i);
  const move=/(?:초점|포커스|중심|구도|위치|focus|anchor|position)/i.test(s);
  const cinema=look==='film'||/영화|cinema/i.test(s);
  if(!canvas){
   if(look&&(!wantsPrompt||/필터|색감|look\b|filter\b/i.test(s)))put('look',look);
   if(camera&&!wantsPrompt){
    if(patch.mode==='image'&&camera!=='still')return refuse('카메라 이동은 영상에서만 볼 수 있어요.','Camera movement is available for video only.');
    put('camera',camera);if(camera!=='still')put('mode','video');
    if(/천천히|느리게|느린|빠른|빠르게|slow|fast/i.test(s))notes.push(tr('카메라 속도는 따로 조절할 수 없어요.','Camera speed is fixed.'));
   }
   if(zoom){
    const z=Number(zoom[1]||zoom[2])/(zoom[0].includes('%')?100:1);
    if(z<1||z>2)return refuse('배율은 1배에서 2배 사이로 지정해 주세요.','Set zoom between 1× and 2×.');
    put('zoom',z);
   }
   if(focus){
    if([+focus[1],+focus[2]].some(v=>v<0||v>100))return refuse('초점은 가로와 세로 각각 0~100으로 지정해 주세요.','Focus coordinates must each be between 0 and 100.');
    put('focusX',+focus[1]);put('focusY',+focus[2]);
   }else if(move&&!wantsPrompt){
    if(/중앙|가운데|정중앙|\bcent(?:er|re)\b/i.test(s)){put('focusX',50);put('focusY',50)}
    if(/왼쪽|좌측|\bleft\b/i.test(s))put('focusX',25);
    if(/오른쪽|우측|\bright\b/i.test(s))put('focusX',75);
    if(/위쪽|상단|\btop\b/i.test(s))put('focusY',25);
    if(/아래쪽|하단|\bbottom\b/i.test(s))put('focusY',75);
   }
  }else if((look||camera||zoom||move)&&!wantsPrompt)notes.push(tr('색감·카메라·확대·초점은 스튜디오에서 조정해 주세요.','Use Studio for color, motion, zoom and focus.'));
  if(wantsPrompt){
   const exact=s.match(/(?:프롬프트|prompt)\s*[:=]\s*(.+)$/i);
   const add=s.match(/(?:프롬프트(?:에|에다)?)\s+(.+?)\s*(?:추가|덧붙|더해)|(?:add|append)\s+(.+?)\s+(?:to (?:the |my )?(?:existing )?prompt)/i);
   if(exact)put('prompt',exact[1].trim());
   else if(add){
    const addition=trimText(add[1]||add[2]).replace(/[을를]$/,'');
    if(!addition)return help();
    put('prompt',[st.prompt,addition].filter(Boolean).join(' '));
   }else{
    let topic=s.replace(/^(?:please\s+)?(?:write|draft|make|prepare|give me|create|generate)\s+(?:me\s+)?(?:an?\s+)?/i,'')
     .replace(/(?:장면\s*묘사|장면\s*설명|장면\s*초안|프롬프트)(?:를|을|로|는|좀)?\s*(?:좀\s*)?(?:짜|써|작성해|만들어|추천해|적어|고쳐|다듬어|부탁해|제안해|작성|생성해)?\s*(?:주세요|줘요?|줘|주세요)?/g,' ')
     .replace(/\b(?:scene description|shot description|prompt)\b\s*(?:for|about|of|featuring)?\s*/ig,' ')
     .replace(/영화\s*(?:같은|처럼|느낌의)|시네마틱(?:한|하게)?|\b(?:cinematic|filmic|video|image)\b/ig,' ')
     .replace(/\b(?:for|about|of)\s*$/i,'').replace(/\s+/g,' ').trim();
    topic=trimText(topic).replace(/(?:써줘|작성해줘|만들어줘|짜줘|추천해줘|다듬어줘|고쳐줘)$/,'').trim().replace(/(?:으로|로|에 대한|을 위한|를 위한)\s*$/,'').replace(/^["“‘「']|["”’」']$/g,'');
    if(!topic||/^(?:영상|사진|이미지|다시|기존|더|현재|this|it|same)$/i.test(topic)){
     topic=st.prompt||clean(listAssets(assets).find(x=>x.id===(patch.id||st.id))?.name);
    }
    if(!topic)return refuse('주제나 장면을 한 가지 알려 주세요. 예를 들어 “비 오는 서울의 밤 프롬프트 써줘”처럼요.','Give me a subject, such as “Write a prompt for a rainy night in Seoul”.');
    put('prompt',draft(topic,ko,patch.mode||st.mode||'image',cinema));
   }
   if(!Prompt9.fits(patch.prompt))return tooLong(tr('프롬프트','Prompt'),Prompt9.max);
  }
  if(input.settings&&!wantsPrompt){
   const result=input.settings(s,st,patch);
   if(result){
    if(!Object.keys(result.patch).length && !result.matched)return result;
    const changes={...patch,...result.patch};
    for(const k of Object.keys(changes))if(changes[k]===st[k])delete changes[k];
    return {reply:[result.reply,...notes].join(' '),patch:changes};
   }
  }
  const keys=Object.keys(patch);
  if(!keys.length)return notes.length?{reply:notes.join(' '),patch:{}}:help();
  const names={mode:tr('형식','Mode'),ratio:tr('비율','Ratio'),duration:tr('길이','Duration'),title:tr('제목','Title'),brand:tr('브랜드','Brand'),camera:tr('카메라','Camera'),zoom:tr('배율','Zoom'),focusX:tr('가로 초점','Focus X'),focusY:tr('세로 초점','Focus Y'),id:tr('소재','Asset'),look:tr('색감','Look'),style:tr('문자 스타일','Typography')};
  const words={video:'영상',image:'이미지',mono:'흑백',film:'필름',warm:'따뜻하게',cool:'차갑게',original:'원본',push:'줌인',pull:'줌아웃',pan:'패닝',still:'고정',bold:'볼드',editorial:'매거진',clean:'기본'};
  const same=keys.every(k=>st[k]===patch[k]);
  const summary=keys.map(k=>{
   const v=patch[k];
   if(k==='prompt')return tr('장면 프롬프트 초안','Scene prompt draft');
   const value=k==='id'?listAssets(assets).find(a=>a.id===v)?.name:k==='duration'?v+tr('초','s'):k==='zoom'?v+'×':k.startsWith('focus')?v+'%':ko&&['style','look','mode','camera'].includes(k)?words[v]:v;
   return names[k]+' '+value;
  }).join(' · ');
  if(same)return {reply:[tr('현재 설정과 같아요.','Those settings are already in place.'),...notes].join(' '),patch:{}};
  const reply=[summary+'.',...notes,patch.prompt?tr('초안은 편집용 텍스트입니다. 실제 생성은 하지 않았습니다.','This is an editable text draft. No media was generated.'):''].filter(Boolean).join(' ');
  for(const k of keys)if(st[k]===patch[k])delete patch[k];
  return {reply,patch};
 };
})();
