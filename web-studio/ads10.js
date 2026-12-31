// Keep the existing draft, local validation, sample posters and approval flow.
function adsLanding10(draft){
 const name=t('가게 이름 또는 웹사이트 주소','Business name or website');
 const examples=dxAds();
 const area=t('업종별 광고 시안','Ad examples');
 const control=(key,icon,title)=>ib('nine:ads~'+key,icon,title,'h9-arr h9-'+key,'aria-controls="h9-ads"');
 const steps=[
   [t('목표 선택','Choose a goal'),t('예약, 방문, 판매 중 가장 필요한 결과를 정합니다.','Choose bookings, visits or sales.')],
   [t('시안 검토','Review the creative'),t('보유한 사진과 영상을 쓰거나 제작을 의뢰합니다.','Use your own photos and videos or request production.')],
   [t('집행 승인','Approve the plan'),t('광고를 내보낼 계정, 연결 주소, 기간과 금액을 확인합니다.','Check the ad account, destination, dates and budget.')],
   [t('성과 확인','Check results'),t('추가 방문과 결제 기록으로 광고비를 회수했는지 확인합니다.','Compare spend to additional visits and paid orders.')]
 ];
 return `<div class="a9 ad10">
  <section class="a9-lead">
   <img class="ad10-scene" alt="" src="${raw.pasta}" fetchpriority="high">
   <span class="a9-identity">Boto Ads</span>
   <h1>${t('우리 가게, 어디에 광고할까요?','Where should you advertise?')}</h1>
   <p>${t('목표와 예산에 맞춰 Meta, Google, TikTok 광고를 비교해 보세요.','Compare Meta, Google and TikTok for your goals and budget.')}</p>
   <div class="a9-entry">${ico('Store',21)}<input id="a9-name" type="text" enterkeyhint="go" autocapitalize="off" spellcheck="false" autocomplete="off" value="${esc(draft)}" placeholder="${name}" aria-label="${name}" aria-describedby="a9-note">${btn('nine:begin',t('시작하기','Start')+ico('ArrowRight',18),'a9-go')}</div>
   <div id="a9-note" aria-live="polite"></div>
   <div class="a9-links">${btn('nav:batch',t('사진으로 광고 만들기','Create ads from a photo'))}${btn('nine:manual',dxState?t('작성 중인 계획 열기','Resume plan'):t('바로 계획 세우기','Enter details'))}${btn('nine:salon',t('미용실 예시로 체험','Try a salon example'))}${btn('v6:quote',t('7일 비용 예시','7-day estimate'))}</div>
  </section>
  <section class="a9-strip" aria-label="${area}">
    <div class="ad10-row"><h2>${area}</h2>${control('prev','ChevronLeft',t('이전 시안','Previous ad'))}${control('next','ChevronRight',t('다음 시안','Next ad'))}</div>
    <div class="h9-track" id="h9-ads">${[6,5,1,2,8,0,7,4,3].map(n=>`<button data-a="v6:example-${n}" aria-label="${examples[n][2]} · ${examples[n][5]}">${edition.poster(n)}<span class="ad10-name">${examples[n][2]}${ico('ArrowUpRight',16)}</span><span class="ad10-tag">${examples[n][5]}</span></button>`).join('')}</div>
  </section>
  <section class="a9-how"><div><h2>${t('광고 진행 과정','How it works')}</h2>${btn('dx-report',t('성과 예시 보기','Sample results')+ico('ChevronRight',16))}</div>
   <ol>${steps.map(([title,note],i)=>`<li><span>0${i+1}</span><h3>${title}</h3><p>${note}</p></li>`).join('')}</ol>
   <small>${dxDemo()}</small>
  </section>
 </div>`
}
