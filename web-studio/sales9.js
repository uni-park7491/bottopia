// Campaign planning is a local simulation. It has no network transport.
const planChannels=()=>({
 meta:{label:'Meta',name:'Instagram · Facebook',tag:'M',why:t('매장과 상품 사진으로 근처 손님의 눈길을 끌어 보세요.','Show your shop or product to people nearby.'),
 pack:t('이미지 3안 · 피드와 스토리용 6장','3 images in 2 sizes for Feed & Stories'),
 setup:t('광고 계정과 Facebook 페이지를 선택합니다. Instagram으로 노출할 때는 사용할 계정도 확인합니다.','Select an ad account and Facebook Page. Confirm the Instagram identity if applicable.'),
 process:t('목표 → 광고 세트에서 지역·기간·예산 → 이미지나 영상과 문구 → 연결 주소. 게재 위치별 잘림을 확인합니다.','Objective → audience, duration and budget in the ad set → media, text and link. Preview each placement.'),
 measure:t('웹사이트에서는 Meta Pixel과 전환 API를 연결할 수 있습니다. 같은 행동이 두 번 기록되지 않도록 확인하세요.','For your own site, use Meta Pixel and Conversions API. Check for duplicate events.')},
 google:{label:'Google',name:t('Google 검색','Google Search'),tag:'G',why:t('지역과 상품·서비스를 검색하는 손님을 내 페이지로 연결하세요.','Reach people already searching for your service in the area.'),
 pack:t('검색어 목록 · 제목 3개 · 설명 2개','Search keywords, 3 headlines and 2 descriptions'),
 setup:t('Google Ads 계정에서 광고주, 결제 통화와 권한을 확인합니다. 검색 광고에는 최종 도착 주소가 필요합니다.','Check advertiser access and currency in Google Ads. Search ads require a final URL.'),
 process:t('검색 캠페인 → 지역·예산 → 광고 그룹과 키워드 → 제목 3개 이상·설명 2개 이상·최종 URL. YouTube 영상은 별도 경로입니다.','Search campaign → location and budget → ad group and keywords → at least 3 headlines, 2 descriptions and a final URL. YouTube is separate.'),
 measure:t('Google 태그로 예약·결제 완료를 측정합니다. 방문 매출은 동의받은 자료와 매장 기록을 따로 대조하세요.','Use the Google tag on completed bookings or purchases. Reconcile eligible in-store results separately.')},
 tiktok:{label:'TikTok',name:t('TikTok 세로 영상','TikTok short video'),tag:'T',why:t('제품을 쓰는 장면이나 매장의 분위기를 세로 영상으로 보여 주세요.','Show a product in use or a quick tour in vertical video.'),
 pack:t('보유 영상 1편 활용 · 문구 2안','1 supplied video and 2 copy variations'),
 setup:t('TikTok Ads Manager에서 광고 계정, 게시 계정과 영상·음원 권리를 확인합니다. 기존 게시물은 광고 사용 승인이 필요합니다.','Check the ad account, TikTok identity and media rights. A Spark Ad needs authorization for the post.'),
 process:t('캠페인 → 광고 그룹의 타깃·예산 → 영상 업로드 또는 승인한 Spark 게시물 → 버튼과 도착 주소 → 심사 요청.','Campaign → ad group audience and budget → upload a video or select an approved Spark post → destination and review.'),
 measure:t('자체 사이트는 TikTok Pixel과 Events API를 사용할 수 있습니다. 같은 주문은 동일한 이벤트 ID로 대조합니다.','Use TikTok Pixel and Events API on your own site. Deduplicate the same order with the same event ID.')}
});
const planNames=()=>({assisted:t('운영 지원','Managed'),self:t('직접 운영','Self-managed')});
const planChannel=x=>x.channel==='auto'||!x.channel?(!x.film14&&x.goal===0&&x.link&&dxLink(x.link)?'google':'meta'):x.channel;
const planInfo=x=>{
 const ch=planChannel(x),info=planChannels()[ch],f=adfilm14.get(x)
 if(f&&ch!=='google'){
  info.pack=t('세로 영상 15초 · 첫 장면 ','15s vertical video · opening ')+f.variant+' · MP4'
  info.why=t('만든 영상을 그대로 사용합니다. 매체 설정에서 다른 파일로 바꿀 수 있어요.','Your video carries into setup. You can replace it there.')
 }
 return info
};
const planFee=x=>x.service==='self'?0:dxFee;
const planAmount=x=>dxMoney(x)===null?null:dxMoney(x)+planFee(x);
const planKpi=x=>[t('예약 후 방문 확인','Visits after booking'),t('매장 방문 시 사용한 쿠폰','In-store coupon redemptions'),t('취소·반품을 제외한 구매','Paid orders after returns'),t('상담 후 측정 항목 결정','Choose a success metric together')][x.goal]||t('광고 목표를 선택하세요','Choose a goal');
const planName=x=>planNames()[x.service]||planNames().assisted;
const planWarning=x=>planChannel(x)==='tiktok'?t('일예산 기준 일반 광고 그룹은 미화 20달러 초과, 7일이면 140달러 초과입니다. 계정별 최소액을 확인하세요.','Standard ad groups require over US$20 daily, or over US$140 for 7 days at that rate. Check the account minimum and prepare a vertical video.'):planChannel(x)==='google'&&(!x.link||!dxLink(x.link))?t('계획은 저장할 수 있습니다. 검색 광고를 올리려면 도착 주소를 추가하세요.','Save the plan now. Add a destination before publishing a Search ad.'):'';
const planOptions=(key,items,active,cls='')=>'<div class="p9-options '+cls+'">'+Object.entries(items).map(([v,name])=>btn('dx-'+key+':'+v,name,'p9-opt','','aria-pressed="'+(active===v)+'"')).join('')+'</div>';
function planChannelBar(x){
 const names={auto:t('추천','Auto'),...Object.fromEntries(Object.entries(planChannels()).map(([k,p])=>[k,p.label]))};
 return '<div class="p9-line"><h2>'+t('광고 채널','Ad channel')+'</h2>'+btn('dx-channel-help',t('채널별 준비물','Requirements'),'p9-link','CircleHelp')+'</div>'+planOptions('channel',names,x.channel,'p9-channels')+'<div id="p9-intro">'+planExplain(x)+'</div>'
}
function planExplain(x){
 let p=planInfo(x);
 return '<div class="p9-media"><span class="p9-symbol '+planChannel(x)+'">'+p.tag+'</span><div><b>'+(x.channel==='auto'?t('추천 · ','Suggested · '):'')+p.name+'</b><p>'+p.why+'</p></div></div>'+(planWarning(x)?'<div class="p9-warn">'+planWarning(x)+'</div>':'')
}
function planSummary(x){
 const tip=x.goal===1?t('매장 전용 쿠폰의 발급과 사용을 구분하세요. 사용 기록을 영수증과 대조하면 실제 유료 방문을 확인할 수 있습니다.','Track issued and redeemed coupons separately. Match redemptions to receipts to verify paid visits.'):
   x.goal===2?t('주문 완료와 구매 확정을 구분하세요. 같은 주문은 한 번만 세고 취소·반품을 차감합니다.','Record each order once. Exclude cancellations and returns before counting sales.'):
   x.goal===3?t('예산을 쓰기 전에 목표를 정하세요. 예를 들어 상담 문의와 상담 후 결제를 구분해 기록합니다.','Choose a goal before spending. For example, track inquiries and resulting sales separately.'):
   x.link&&dxLink(x.link)&&!/(^|\.)(naver\.com|naver\.me|instagram\.com|kakao\.com)$/i.test(new URL(x.link).hostname)?
   t('직접 관리하는 사이트에서는 예약 완료를 기록하고, 매장 예약표로 방문 여부를 확인하세요.','Record completed bookings on your own site and verify attendance against the appointment list.'):
   t('예약이 들어오면 매장 예약표에 유입 경로를 남기고, 방문·취소·노쇼를 구분하세요.','Mark where each booking came from. Record visits, cancellations and no-shows separately.');
 const p=planInfo(x),host=x.link&&dxLink(x.link)?esc(new URL(x.link).hostname):t('추후 설정','Set later');
 return '<section class="p9-route"><div class="p9-line"><h2>'+t('광고 운영 계획','Campaign plan')+'</h2>'+btn('dx-channel-help:'+x.id,t('등록 순서','Setup guide'),'p9-link','CircleHelp')+'</div>'+planExplain(x)+dxRow(t('준비할 소재','Creative'),p.pack)+dxRow(t('연결할 곳','Destination'),host)+dxRow(t('확인할 성과','Measure'),planKpi(x))+'<p class="p9-tip">'+tip+'</p></section>'
}
function planHelp(x,key){
 const k=key||planChannel(x),p=planChannels()[k];if(!p)return;
 modal(t('광고 채널별 준비 사항','Channel setup'),'<div class="dx-wrap p9-help" data-brief="'+esc(x.id)+'">'+planOptions('guide',Object.fromEntries(Object.entries(planChannels()).map(([i,a])=>[i,a.label])),k)+'<h2>'+p.name+'</h2><ol>'+[p.setup,p.process,t('원하는 지역·연결 주소·지출 조건·소재를 최종 확인한 뒤 매체에 심사를 요청합니다. 승인 이후에도 실제 노출과 지출을 확인해야 합니다.','Check targeting, destination, budget and assets before review. Check actual delivery and spend after approval.'),p.measure].map((v,i)=>'<li><b>'+[t('계정과 권한','Account access'),t('광고 등록','Ad setup'),t('승인과 심사','Approvals'),t('성과 대조','Measurement')][i]+'</b><p>'+v+'</p></li>').join('')+'</ol><small>'+t('이 시안은 매체에 연결되어 있지 않습니다. 계정 비밀번호와 결제 정보는 입력하지 마세요.','No ad account is connected in this demo. Do not enter passwords or billing details.')+'</small>'+btn('dx-help-close:'+x.id,t('돌아가기','Back'),'dx-primary')+'</div>','dx-dialog');
}
function planBreak(x){
 const total=planAmount(x),m=Number(x.margin);
 if(!/^\d{1,9}$/.test(x.margin)||m<=0||!total)return t('예산과 건당 남는 금액을 입력하면 계산합니다.','Enter a budget and a positive margin per sale.');
 const n=fmt(Math.ceil(total/m)),unit=x.goal===2?t('추가 판매','extra sales'):x.goal===3||x.goal===-1?t('추가 결제','extra purchases'):t('추가 유료 방문','extra paid visits');
 return (lang==='ko'?unit+' <strong>'+n+'건</strong>이면 예상 비용을 회수합니다.':'Break even with <strong>'+n+'</strong> '+unit+'.')+'<small>'+dxWon(total)+' ÷ '+dxWon(m)+t(' · 소수점 올림',' · rounded up')+'</small>'
}
function planPack(x){return (x.service==='self'?t('준비할 소재','You prepare'):t('포함된 작업','Included'))+'　'+planInfo(x).pack}
function planDestination(x){
 if(!x.link)return x.p12?t('계획 저장 후 매체 설정에서 입력해도 됩니다.','You can add this later in channel setup.'):t('링크가 없으면 가게 정보를 직접 입력하세요.','No link? Enter your details below.');
 return dxLink(x.link)?new URL(x.link).hostname+' · '+t('도착 주소로 사용','Destination'):t('공개 https 주소를 확인하세요.','Check your public HTTPS address.')
}
function planRefresh(){
 const x=dxState;if(!x||route!=='order'||dxStep!==0)return;
 for(const [id,v]of [['p9-intro',planExplain(x)],['p9-pack',planPack(x)],['p9-fee',dxWon(planFee(x))],['p9-break',planBreak(x)],['p9-note',planPriceNote(x)]]){let el=document.getElementById(id);if(el)el.innerHTML=v}
 const link=$('#p9-destination');if(link)link.textContent=planDestination(x);
 const title=$('#p9-feetitle');if(title)title.textContent=x.service==='self'?t('운영 대행료','Management fee'):t('제작·운영비','Creative & management');
 const submit=$('#dx-total');if(submit)submit.textContent=dxWon(planAmount(x))
}
function planPriceNote(x){return x.service==='self'?t('직접 등록하고 매체에 결제합니다. 별도 제작비나 도구 사용료는 합계에 포함되지 않습니다.','You publish and pay the platform directly. Creative costs and tool fees are excluded.'):t('소재 제작, 7일 운영과 보고를 포함합니다. 매체비는 광고주 계정에서 별도로 결제합니다.','Includes creative work, 7 days of management and reporting. Pay the platform directly for media.')}
const planExport=x=>({service:x.service,channel:planChannel(x),advertisingAccountConnected:false,placement:planInfo(x).name,deliverables:planInfo(x).pack,steps:[planInfo(x).setup,planInfo(x).process,planInfo(x).measure],measurement:planKpi(x),hold:planWarning(x),breakEven:planAmount(x)&&Number(x.margin)>0?Math.ceil(planAmount(x)/Number(x.margin)):null,launchAuthorized:false});
function planAct(a,v){
 const x=dxState;
 if(a==='dx-channel'||a==='dx-service'){
   const k=a.slice(3);if(!x||dxStep!==0||!Object.hasOwn(k==='channel'?{...planChannels(),auto:null}:planNames(),v))return;
   x[k]=v;$$('[data-a^="'+a+':"]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.a===a+':'+v)));planRefresh();return
 }
 if(a==='dx-guide'){const record=dxFind($('.p9-help')?.dataset.brief)||x||dxReceipt; if(record)planHelp(record,v);return}
 if(a==='dx-channel-help'){const record=dxFind(v)||x||dxReceipt;if(record)planHelp(record);return}
 if(a==='dx-help-close'){if(route==='jobs'&&dxCache.has(v))dxView(dxCache.get(v));else closePop();return}
 if(a==='dx-salon'&&x){
  if([x.store,x.link,x.region,x.sector,x.image,x.industry,x.memo,x.margin].some(Boolean)||x.goal!==-1||x.budget!=='120000'||x.service!=='assisted'||x.channel!=='auto'||x.day||x.time){modal(t('예시를 불러올까요?','Use sample details?'),'<div class="dx-wrap">'+t('작성 중인 내용을 미용실 예시로 교체합니다.','This replaces the current draft with a sample salon.')+btn('dx-sample-again',t('예시 불러오기','Use sample'),'dx-primary')+'</div>','dx-dialog');return}
  return directAct('dx-sample-again')
 }
}
