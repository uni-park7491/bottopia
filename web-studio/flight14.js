// The final step is a local file handoff. No account credentials and no publish mechanism.
const flight14=(()=>{
 const day=(n=0)=>{
  const d=new Date()
  return new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()+n)).toISOString().slice(0,10)
 }
 const tomorrow=()=>day(1)
 function period(c){
  const s=c.start14
  if(!/^\d{4}-\d\d-\d\d$/.test(s)||s<day()||s>'9998-12-31'||!Number.isInteger(+c.days)||c.days<1||c.days>365)return null
  const date=new Date(s+'T00:00:00Z')
  if(!Number.isFinite(+date)||date.toISOString().slice(0,10)!==s)return null
  date.setUTCDate(date.getUTCDate()+Number(c.days)-1)
  return {start:s,end:date.toISOString().slice(0,10)}
 }
 const range=c=>{const o=$('#f14-range');if(o)o.textContent=period(c)?.end||'—'}
 const isKR=c=>c.platform==='TikTok'&&c.unit==='KR'
 function schedule(c){
  if(!c.briefRef)return ''
  return [dxDays()[c.focusDay14],dxTimes()[c.focusTime14],c.note14].filter(Boolean).join(' · ')
 }
 function conflict(c){
  if(!c.briefRef||!period(c))return false
  const date=new Date(c.start14+'T00:00:00Z')
  const days=new Set(Array.from({length:Math.min(+c.days,7)},(_,i)=>(date.getUTCDay()+6+i)%7))
  const key=Number(c.focusDay14||0)
  const preferred=key===0||[...days].some(n=>key===1?n<5:key===2?n>=5:n===key-3)
  return !preferred||['월요일','화요일','수요일','목요일','금요일','토요일','일요일'].some((s,i)=>(c.note14||'').includes(s+'만')&&!days.has(i))
 }
 function pref(c){
  if(!c.briefRef)return ''
  return `<details class="f14-pref" ${+c.focusDay14||+c.focusTime14||c.note14?'open':''}><summary>${t('희망 시간과 전달 메모','Preferred times & handoff note')}</summary><div class="duo">${form(t('요일','Days'),adSelect('focusDay14',dxDays().map((v,i)=>[String(i),v]),t('희망 요일','Preferred days')))}${form(t('시간대','Time'),adSelect('focusTime14',dxTimes().map((v,i)=>[String(i),v]),t('희망 시간대','Preferred hours')))}</div><textarea data-c="note14" aria-label="${t('전달 메모','Handoff note')}" maxlength="350" placeholder="${t('혜택과 적용 기간을 적어 주세요.','Add offer details and dates.')}">${esc(c.note14||'')}</textarea><small>${t('ZIP에 포함됩니다. 개인정보를 빼고 실제 노출 시간은 매체에서 설정하세요.','Included in ZIP. Omit personal data. Set delivery times on the platform.')}</small></details>`
 }
 const setup=c=>`<div class="duo f14-date">${form(t('시작일','Start date'),adInputEl('start14',t('시작일','Start date'),'type="date" min="'+day()+'" max="9998-12-31"'))}<div><small>${t('종료일 · 광고 계정 시간 기준','End · ad account time')}</small><b id="f14-range">${period(c)?.end||'—'}</b></div></div>${pref(c)}${isKR(c)?form(t('TikTok 계정의 최소 일예산 (원)','TikTok minimum daily spend (KRW)'),adInputEl('min14',t('미입력 시 초안으로 저장','Draft if blank'),'inputmode="numeric" maxlength="9"',c.min14||'')):''}`
 const summary=c=>`<div class="f14-period">${ico('CalendarDays',17)} ${esc(c.start14)} — ${period(c)?.end||'—'}</div><small>${t('저장하면 소재와 주소 형식을 검사하고 게시용 파일을 묶을 수 있어요.','After saving, check the files and URL format, then package your materials.')}</small>`
 const channels=c=>planChannels()[c.platform.toLowerCase()]
 const format=c=>cmSearch(c)?'search':c.platform==='Google'?c.googleFormat:c.platform==='TikTok'?'in-feed':c.place
 const hint=c=>cmSearch(c)?t('검색어와 문구를 광고 그룹에 옮기고 실제 검색 결과 조합을 확인하세요.','Check the keyword match types and headline combinations in the ad group.'):
 c.platform==='TikTok'?t('일반 인피드 · 그룹 일예산은 미화 20달러 초과, 캠페인 예산을 정할 때는 50달러 초과입니다. 원화 최솟값은 계정에서 확인하세요.','Non-Spark · ad group daily budget over US$20. If set, campaign budget over US$50. Verify the local minimum.'):
 c.platform==='Google'?cmVideo(c)?t('YouTube 영상 주소와 공개 범위, 광고 형식을 Google Ads에서 확인하세요.','Confirm the video URL, visibility and format in Google Ads.'):t('디맨드젠에서 로고와 제목을 추가하고 이미지 잘림을 확인하세요.','Add the logo and headline in Demand Gen and verify cropping.'):
 t('Facebook 페이지와 Instagram 계정을 확인하고 피드·릴스별로 잘림을 확인하세요.','Check Page and Instagram identities, then check cropping in Feed and Reels.')
 const event=c=>({sales:'purchase',store:'store_redemption',leads:'qualified_lead'}[c.goal]||'landing_page_view')
 function tracked(c,i){
  const u=targetURL(c.url), query={utm_source:c.platform.toLowerCase(),utm_medium:cmSearch(c)?'cpc':c.platform==='Google'?'paid_media':'paid_social',utm_campaign:'bt_'+c.key.slice(-8),utm_content:'creative_'+('ab'[i])}
  if(!u)return ''
  for(const [k,v] of Object.entries(query))if(k==='utm_content'||!u.searchParams.has(k))u.searchParams.set(k,v)
  return u.href
 }
 const names={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'}
 async function measure(a){
  const blob=a.blob||await (await fetch(a.src)).blob()
  const type=names[blob.type.split(';')[0]],video=a.type==='video'
  if(!type||!blob.size||video!==blob.type.startsWith('video/'))throw Error('type')
  const el=document.createElement(video?'video':'img'),url=URL.createObjectURL(blob)
  try{
   await new Promise((ok,no)=>{
    const id=setTimeout(()=>no(Error('timeout')),12000)
    const done=fn=>()=>{clearTimeout(id);fn()}
    el.onerror=done(no);el.onload=el.onloadeddata=done(ok);el.muted=true;el.playsInline=true;el.src=url
   })
   const width=el.videoWidth||el.naturalWidth,height=el.videoHeight||el.naturalHeight,duration=video?el.duration:0
   if(!(width>0&&height>0)||video&&(!Number.isFinite(duration)||!duration))throw Error('decode')
   return {blob,type,width,height,duration,bytes:blob.size,kbps:video?Math.floor(blob.size*8/duration/1000):null}
  }finally{el.removeAttribute('src');if(video)el.load();URL.revokeObjectURL(url)}
 }
 function issue(c,m){
  const {width:w,height:h,type,duration,bytes,kbps}=m
  const fits=(x,y)=>Math.abs(w/h-x/y)<.012&&w>=x&&h>=y
  if(c.platform==='TikTok'){
   if(!['mp4','mov'].includes(type))return t('MP4 또는 MOV로 바꿔 주세요.','Use MP4 or MOV.')
   if(![fits(540,960),fits(960,540),fits(640,640)].some(Boolean))return t('세로 540×960, 가로 960×540 또는 정사각 640×640 이상이 필요해요.','Use 540×960, 960×540 or 640×640 minimum at the matching ratio.')
   if(duration>600||bytes>500e6||kbps<516)return t('10분·500MB 이내, 평균 516kbps 이상으로 준비하세요.','Keep within 10 min and 500 MB, at least 516 kbps on average.')
  }
  if(c.platform==='Google'&&!cmVideo(c)){
   if(!['jpg','png'].includes(type)||bytes>5e6)return t('5MB 이하 JPG나 PNG로 저장하세요.','Use a JPG or PNG up to 5 MB.')
   if(![fits(600,314),fits(300,300),fits(480,600),fits(600,1067)].some(Boolean))return t('이미지 비율과 크기를 확인하세요. 1080×1350을 권합니다.','Check image size and shape. Try 1080×1350.')
  }
  if(c.platform==='Meta'&&['webm','webp'].includes(type))return t('호환성을 위해 JPG·PNG 또는 MP4·MOV를 권장합니다.','For this handoff, use JPG, PNG, MP4 or MOV.')
  return ''
 }
 async function check(c){
  let rows=[],files=[],sample=false
  const add=(name,value,err=false)=>rows.push({name,value,err:!!err})
  const u=targetURL(c.url)
  const unsafe=!u||u.protocol!=='https:'||u.port||!/^([a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]+$/i.test(u.hostname)||/\.(?:local|localhost|internal|invalid)$/.test(u.hostname)
  const seed=c.examples14||{},untouched=k=>seed[k]&&seed[k].trim()===c[k]?.trim()
  sample=!!(untouched('name')||untouched('brand')||seed.url&&targetURL(seed.url)?.href===u?.href||(cmSearch(c)?cmFields().some(k=>seed[k]&&c.search?.[k]?.trim()===seed[k].trim()):c.versions.some(v=>v.text?.trim()===seed.copy||v.text?.trim()===example().versions[0].text)))||!!u&&/(^|\.)example\.(com|net|org)$|\.(?:example|test)$/i.test(u.hostname)
  add(t('도착 주소','Destination'),unsafe?t('공개 HTTPS 주소를 입력하세요.','Enter a public HTTPS URL.'):u.hostname+t(' · 형식 확인',' · format only'),unsafe)
  const dates=period(c),value=c.daily*c.days
  const budgetOK=Number.isInteger(+c.daily)&&+c.daily>=1&&+c.daily<=999999999&&(!c.briefRef||c.unit==='KR'&&value<=c.briefLimit)&&!(c.platform==='TikTok'&&c.unit==='US'&&+c.daily<=20)
  add(t('집행 계획','Schedule'),!dates?t('시작일을 다시 선택하세요.','Choose a new start date.'):!budgetOK?t('예산을 조정하세요.','Review your budget.'):dates.start+' — '+dates.end+' · '+amt(c),!dates||!budgetOK)
  const pending=isKR(c)&&!(/^[1-9]\d{0,8}$/.test(c.min14||'')&&+c.daily>=+c.min14)||conflict(c)
  if(isKR(c)){
   const minimum=/^[1-9]\d{0,8}$/.test(c.min14||'')
   rows.push({name:t('그룹 일예산','Ad group'),value:!minimum?t('계정 최솟값 미입력 · 초안만 저장','Account minimum missing · draft only'):money(+c.daily,c)+' / '+t('입력한 최솟값 ','Minimum entered ')+money(+c.min14,c)+(c.daily*1<c.min14*1?t(' · 예산 부족',' · below minimum'):''),warn:!minimum||+c.daily<+c.min14})
  }
  if(schedule(c))rows.push({name:t('희망 시간','Requested'),value:schedule(c)+(conflict(c)?t(' · 기간과 요일을 확인하세요.',' · Review weekday and dates.'):'') ,warn:conflict(c)})
  if(cmSearch(c)){
   const keys=cmFields(),bad=keys.filter(k=>!c.search?.[k]?.trim()||cmCount(k,c.search[k])>cmMax(k))
   const repeats=new Set(keys.slice(1).map(k=>c.search?.[k]?.trim().toLowerCase())).size<5
   add(t('검색 문구','Search copy'),bad.length||repeats?t('길이와 중복을 확인하세요.','Check lengths and duplicates.'):t('키워드 · 제목 3개 · 설명 2개','Keywords · 3 headlines · 2 descriptions'),bad.length||repeats)
  }else for(const [i,v] of c.versions.entries()){
   const label=t('소재 ','Creative ')+'AB'[i],a=get(v.id)
   if(!cmCompatible(c,a)){add(label,cmNeed(c),true);continue}
   sample=sample||!!a.sample14||!a.blob
   if(!v.text?.trim()||v.text.length>220||c.platform==='TikTok'&&/(?:[@#]|https?:\/\/)/i.test(v.text))add(label,t('짧은 본문을 입력하세요. TikTok은 링크와 @, #을 빼 주세요.','Check your copy. Remove links, @ and # on TikTok.'),true)
   try{
    const m=await measure(a),why=issue(c,m),{blob,...info}=m
    const name='creative-'+'AB'[i]+(a.filmVariant?'-opening-'+a.filmVariant:'')+'.'+info.type
    files.push({blob,name,info})
    add(label+(a.filmVariant?t(' · 도입 ',' · Opening ')+a.filmVariant:''),[m.type.toUpperCase(),m.width+'×'+m.height,m.duration?+m.duration.toFixed(2)+'s':'',(m.bytes/1e6).toFixed(2)+' MB',m.kbps?m.kbps+' kbps':'',why].filter(Boolean).join(' · '),why)
   }catch{add(label,t('원본 파일을 읽지 못했어요. 다시 올려 주세요.','Could not decode the original. Upload again.'),true)}
  }
  return {rows,files,sample,pending,ok:rows.length>0&&rows.every(r=>!r.err)}
 }
 const manual=c=>[
  t('사진·영상·음원 사용권과 광고 문구의 사실관계를 확인했어요.','I checked media rights and offer accuracy.'),
  t('연결 주소에서 '+goalName(c)+'까지 직접 테스트했어요.','I tested the destination through '+goalName(c).toLowerCase()+'.'),
  ...(c.platform==='TikTok'?[t('광고 그룹 일예산이 계정의 최솟값을 넘고, 캠페인 예산 조건도 충족해요.','The ad group and campaign meet the minimums in this account.')]:[]),
  t('매체에서 계정 권한, 결제 수단, 예산 한도와 일정을 확인했어요.','I checked access, billing, budget and dates in the ad account.')]
 const copyCell=value=>{
  const s=String(value??'').replace(/\u0000/g,'')
  return '"'+(/^[\s\uFEFF]*[=+@\-]/.test(s)?"'":"")+s.replaceAll('"','""')+'"'
 }
 async function pack(c,result,confirmed){
  if(!result.ok||!period(c)||confirmed&&result.pending)throw Error('local checks')
  const search=cmSearch(c),guide=channels(c),draft=result.sample||!confirmed
  const creative=c.versions.map((v,i)=>({
   variant:'AB'[i],...(search?{...Object.fromEntries(cmFields().map(k=>[k,c.search[k].trim()]))}:{copy:v.text.trim(),filename:result.files[i].name,media:result.files[i].info}),
   destination:c.url,optionalTrackingLink:tracked(c,i)
  }))
  const data={schema:'bottopia.handoff.v14',status:result.sample?'EXAMPLE':draft?'DRAFT':'MANUAL_HANDOFF',platform:c.platform,placement:format(c),objective:c.goal,conversion:event(c),brand:c.brand,campaign:c.name,country:c.market,area:c.area,button:search?null:cta(c),preferences:schedule(c),budget:{adGroupMinEnteredKRW:isKR(c)?(+c.min14||null):null,currency:c.unit==='KR'?'KRW':'USD',daily:+c.daily,days:+c.days,planned:c.days*c.daily,...period(c),timezone:'confirm_in_ad_account'},creative,localChecks:result.rows,advertiserSelfCheck:confirmed&&!result.sample,adAccountConnected:false,launchAuthorized:false,published:false}
  const status=result.sample?t('연습용 예시 · 게시 금지','SAMPLE ONLY · Do not publish'):draft?t('초안 · 광고주 확인 필요','DRAFT · Advertiser checks pending'):t('광고주가 확인한 전달본 · 매체 심사 전','Advertiser-checked handoff · not reviewed by platform')
  const readme=[status,t('자동 업로드 파일이 아닙니다. 광고가 게시되거나 결제되지 않았습니다.','For manual entry. No upload, delivery or charge.'),'',c.brand+' / '+c.name,c.platform+' · '+cmFormat(c)+' · '+goalName(c),region(c)+' '+c.area,schedule(c),period(c).start+' — '+period(c).end+' · '+money(+c.daily,c)+' × '+c.days+' = '+amt(c),t('매체비 계획액입니다. 계정 시간대와 실제 지출 한도를 대조하세요.','Planned media only. Verify account time zone and spend limits.'),'',...creative.flatMap(v=>[v.filename||v.variant,search?[cmTitles(c.search),cmDescriptions(c.search),c.search.keywords].join('\n'):v.copy+' / '+cta(c),v.destination,'']),...manual(c).map(s=>(data.advertiserSelfCheck?'[x] ':'[ ] ')+s),'',guide.setup,hint(c),guide.measure,t('CSV의 추적 주소는 선택 사항입니다. 사용 전 이동과 실제 전환을 테스트하세요. 게시 여부는 매체에서 별도로 결정하세요.','Tracking links are optional. Test navigation and conversion before deciding whether to publish.')].join('\r\n')
  const table=creative.map(({media,...v})=>({platform:c.platform,campaign:c.name,adFormat:data.placement,goal:c.goal,region:c.market,area:c.area,brand:c.brand,cta:data.button,preferences:schedule(c),...data.budget,...v,status:data.status}))
  const csv=[Object.keys(table[0]),...table.map(r=>Object.values(r))].map(row=>row.map(copyCell).join(',')).join('\r\n')
  const file=(name,body)=>({name,blob:new Blob(['\ufeff',body])})
  return btMeeting.archive([file('01-Readme.txt',readme),file('02-Copy.csv',csv),{name:'03-Plan.json',blob:new Blob([JSON.stringify(data,null,2)])},...result.files])
 }
 function mount(c){
  const box=document.createElement('section')
  box.className='f14'
  $('.adroom .adHeader').after(box)
  box.innerHTML=`<div class="f14-head"><h3>${ico('ClipboardCheck',20)}${t('게시 전 점검','Pre-launch checks')}</h3><span>${t('미게시','Unpublished')}</span></div><div class="f14-body" aria-live="polite"><small>${t('파일 읽는 중…','Reading files…')}</small></div>`
  check(c).then(result=>{
   if(!box.isConnected)return
   const {sample,rows,ok,pending}=result
   const body=box.querySelector('.f14-body')
   body.innerHTML=`<div class="f14-data"><div>${rows.map(r=>`<div class="f14-row ${r.err||r.warn?'bad':''}">${ico(r.err||r.warn?'CircleAlert':'Check',16)}<b>${esc(r.name)}</b><span>${esc(r.value)}</span></div>`).join('')}</div><p>${hint(c)}</p>
    <details><summary>${t('추적 주소 미리보기','Preview tracking URLs')}</summary>${c.versions.map((v,i)=>'<div class="f14-link">'+'AB'[i]+' · '+esc(tracked(c,i))+'</div>').join('')}</details></div>
    <div class="f14-confirm"><strong>${!ok?t('수정할 항목이 있어요','Changes needed'):pending?t('일정·예산 확인 전 초안','Draft pending checks'):sample?t('예시가 포함된 연습용 파일','Sample materials included'):t('광고주 확인','Advertiser checklist')}</strong>
    ${!ok?'<p>'+t('표시된 항목을 수정한 후 다시 확인하세요.','Edit the highlighted items to continue.')+'</p>':pending?'<p>'+t('수정에서 표시된 항목을 확인한 뒤 전달본을 저장하세요.','Edit the highlighted fields to export the handoff.')+'</p>':sample?'<p>'+t('예시로 채운 상호·주소·문구와 소재를 내 정보로 교체하세요.','Replace sample names, links, copy and media before handoff.')+'</p>':manual(c).map(s=>'<label><input type="checkbox">'+s+'</label>').join('')}
    <div class="f14-controls"><button type="button" class="soft" data-adjust>${ico('Pencil',15)} ${cmRecorded(c)?t('복제 후 수정','Edit copy'):t('수정','Edit')}</button>${ok?'<button type="button" class="primary" data-pack></button>':''}</div>
    <small data-say role="status">${t('직접 입력용 파일입니다. 매체로 전송하지 않습니다.','Manual entry only. No connection to ad platforms.')}</small></div>`
   const button=body.querySelector('[data-pack]'),confirmed=()=>!pending&&!sample&&[...body.querySelectorAll('input')].every(x=>x.checked)
   body.querySelector('[data-adjust]').onclick=()=>{
    campaign=cmRecorded(c)?copyAd(c):{...structuredClone(c),status:'draft',launchAuthorized:false,adAccountConnected:false}
    delete campaign.reviewedAt;step=1;ver=0;returnAd=false;go('campaign')
   }
   if(!button)return
   function label(){button.innerHTML=ico('Download',17)+(sample?t('연습용 ZIP','Sample ZIP'):confirmed()?t('전달본 ZIP','Handoff ZIP'):t('초안 ZIP','Draft ZIP'))}
   label();body.onchange=label
   button.onclick=async()=>{
    const flag=confirmed(),note=body.querySelector('[data-say]')
    button.disabled=true
    try{
     const file=await pack(c,result,flag)
     if(!button.isConnected||flag!==confirmed())return
     saveFile(file,'BOTTOPIA-'+c.platform+'-'+(sample?'sample':flag?'handoff':'draft')+'-'+c.key.slice(-8)+'.zip')
     note.textContent=t('브라우저 다운로드에서 파일을 확인하세요. 실제 게재는 매체에서 결정합니다.','Check your browser downloads. Publishing stays with the platform.')
    }catch{note.textContent=t('일정과 파일을 확인한 후 다시 시도하세요.','Verify dates and files, then retry.')}
    finally{button.disabled=false}
   }
  }).catch(()=>{box.querySelector('.f14-body').textContent=t('점검을 마치지 못했습니다. 광고를 다시 열어 주세요.','Could not finish. Reopen this campaign.')})
 }
 return {period,tomorrow,setup,range,summary,check,mount}
})();
