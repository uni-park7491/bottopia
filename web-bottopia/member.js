const endpoint='/api/auth/member'
function clearLoginRoute(){try{sessionStorage.removeItem('cl-next')}catch{}}
const returnPage=()=>{let next;try{next=sessionStorage.getItem('cl-next')}catch{}return /^(ads|board|connect|image|video|anime|director|request|explore|credits)$/.test(next)?next:'credits'}
export async function login(root,ctx){
 if(ctx.member){ctx.go(returnPage());return}
 // Keep the PKCE verifier and the OAuth callback on the same host.
 if(location.hostname==='www.bottopia.studio'){
  location.replace('https://bottopia.studio/?continue='+returnPage()+'#login')
  return
 }
 const resumed=new URLSearchParams(location.search).get('continue')
 if(resumed&&/^(ads|board|connect|image|video|anime|director|request|explore|credits)$/.test(resumed)){
  try{sessionStorage.setItem('cl-next',resumed)}catch{}
  history.replaceState(null,'','/#login')
 }
 const flags=await ctx.api(endpoint)
 if(!ctx.active())return
 const next=returnPage()
 function render(join=false){
  const social=[['google','Google'],['apple','Apple'],['kakao','Kakao'],['naver','NAVER']].filter(([k])=>flags[k])
  root.innerHTML=`<section class="narrow member-login"><h1>${join?'계정 만들기':'로그인'}</h1>
   ${social.map(([id,label])=>`<button class="oauth" data-provider="${id}">${id==='apple'?'Apple로 로그인':label+'로 계속하기'}</button>`).join('')}
   ${flags.email?`<div class="divider">이메일로 ${join?'가입':'로그인'}</div>
   <form class="form" id="email" method="post">
    <label>이메일<input required type="email" name="email" autocomplete="email" maxlength="320"></label>
    <label>비밀번호${join?' · 8자 이상':''}<input required type="password" name="password" ${join?'minlength="8"':''} maxlength="512" autocomplete="${join?'new':'current'}-password"></label>
    <button type="submit" class="primary">${join?'가입하기':'로그인'}</button></form>
    ${flags.signup?`<button id="toggle">${join?'기존 계정으로 로그인':'이메일로 회원가입'}</button>`:''}`:''}
   ${!flags.email&&!social.length?'<a class="button" href="/login">기존 계정 로그인 열기</a>':''}
   <p role="alert" id="notice"></p><p>기존 작업과 크레딧을 보려면 처음 가입한 계정으로 로그인해 주세요.</p>
   <a href="/privacy">개인정보 처리방침 ↗</a></section>`
  const notice=root.querySelector('#notice')
  const submit=async body=>{
   const buttons=root.querySelectorAll('button')
   buttons.forEach(el=>el.disabled=true);notice.textContent=''
   try{
    const data=await ctx.api(endpoint,'POST',{...body,next:'/#'+next})
    if(!ctx.active())return
    if(data.redirect){location.assign(data.redirect);return}
    if(data.signedIn){clearLoginRoute();ctx.go(next);return}
    notice.textContent='인증 메일을 확인해 주세요. 이미 가입한 경우 기존 계정으로 로그인하세요.'
   }catch(e){notice.textContent=e.message}
   finally{buttons.forEach(el=>el.disabled=false)}
  }
  for(const el of root.querySelectorAll('[data-provider]'))el.onclick=()=>submit({action:'oauth',provider:el.dataset.provider})
  const toggle=root.querySelector('#toggle')
  if(toggle)toggle.onclick=()=>render(!join)
  const form=root.querySelector('form')
  if(form)form.onsubmit=e=>{e.preventDefault();submit({action:join?'signup':'login',...Object.fromEntries(new FormData(form))})}
 }
 render()
}

export async function mountAccount(root,ctx,page){
 const {member,api,active,toast,go}=ctx
 if(!member){go('login');return}
 if(page==='ops'&&member.owner){location.replace('/admin/settlement');return}
 root.innerHTML=`<section class="narrow member-login"><h1>내 계정</h1>
  <div class="panel form"><p>사용 가능한 크레딧</p><h2 id="balance" aria-live="polite">확인 중…</h2><p id="hold"></p>
  <div class="wallet-actions"><a class="button primary" href="/credits#coupon">쿠폰 등록</a>
  <a class="button" href="/credits">이용 내역 ↗</a></div></div>
  <button id="uuid" title="회원 UUID 복사">UUID ⧉</button><a class="button" href="/profile">내 프로필 ↗</a>
  <a class="button primary" href="#board">캔버스 열기</a><a class="button" href="/tools?tab=canvas">저장한 프로젝트와 창작 도구 ↗</a>
  ${member.owner?'<div class="member-ops"><h2>운영 관리</h2><a href="/admin/settlement">운영 정산 ↗</a><a href="/admin/credits#coupons">쿠폰 발행 · 중지 ↗</a><a href="/admin/credits">크레딧 지급 ↗</a></div>':''}
  <button id="out">로그아웃</button></section>`
 root.querySelector('#uuid').onclick=async()=>{try{await navigator.clipboard.writeText(member.id);toast('UUID를 복사했습니다.')}catch{window.prompt('회원 UUID',member.id)}}
 root.querySelector('#out').onclick=async e=>{
  const el=e.currentTarget;el.disabled=true
  try{await api(endpoint,'POST',{action:'logout'});clearLoginRoute()
   try{for(const key of Object.keys(sessionStorage))if(key.startsWith('bottopia.media.'))sessionStorage.removeItem(key)}catch{}
   history.replaceState(null,'','/');location.reload()}
  catch(err){toast(err.message);el.disabled=false}
 }
 try{
  const wallet=await api('/api/credits')
  if(!active())return
  if(wallet.userId!==member.id||![wallet.availableCredits,wallet.reservedCredits].every(Number.isSafeInteger))throw Error()
  root.querySelector('#balance').textContent=wallet.availableCredits.toLocaleString('ko-KR')+' 크레딧'
  root.querySelector('#hold').textContent=wallet.reservedCredits?'사용 예약 '+wallet.reservedCredits.toLocaleString('ko-KR')+' 크레딧':''
 }catch{if(active())root.querySelector('#balance').textContent='잔액을 확인하지 못했습니다.'}
}
