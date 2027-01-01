// Public inquiry contract: app/api/inquiries/route.ts and lib/inquiry-policy.ts.
// Keep the published address in sync with lib/contact.ts.
const email='contact@bottopia.studio'
const mail='<a class="order-email" href="mailto:'+email+'">'+email+'</a>'
const services=['제작과 집행','소재 제작만','기존 소재 집행']
const fieldRules=[
 ['name',2,100,'성함이나 회사명을 2자 이상 입력해 주세요.'],
 ['contact',4,180,'회신받을 이메일이나 전화번호를 입력해 주세요.'],
 ['timelineBudget',0,240,'일정과 예산을 240자 이내로 적어 주세요.'],
 ['brief',10,3000,'광고 목표와 요청사항을 10자 이상, 3,000자 이내로 적어 주세요.']
]
export function orderForm(root,{esc,api,active=()=>true},brief){
 const draft=brief||{}
 root.innerHTML=`<section class="wrap ad-request"><div class="layout request">
 <div><span class="label"><i></i>광고 제작과 운영</span>
 <h1>어디까지 <br>도와드릴까요?</h1>
 <p>상품과 목표만 정해졌어도 문의하실 수 있습니다. 제작비와 매체 예산은 나눠서 협의합니다.</p>
 <ol><li>광고 대상과 구매·예약·신청 목표 확인</li><li>첫 문구별 소재 제작과 광고주 검수</li><li>집행 승인 후 매체별 전환 비교</li><li>성과에 따라 운영 기간과 소재 교체 검토</li></ol>
 <p>이메일 문의<br>${mail}</p></div>
 <form class="panel form" id="order">
 <h2>광고 의뢰서</h2>
 <label hidden aria-hidden="true">Website<input tabindex="-1" autocomplete="off" name="website"></label>
 <label>의뢰 범위<select name="service">${services.map(s=>`<option ${draft.service===s?'selected':''}>${s}</option>`).join('')}</select></label>
 <label>성함 또는 회사명<input name="name" required minlength="2" maxlength="100" value="${esc(draft.brand||'')}" autocomplete="organization"></label>
 <label>회신 연락처<input required name="contact" minlength="4" maxlength="180" placeholder="이메일 또는 전화번호" autocapitalize="off" spellcheck="false"></label>
 <label>일정과 예산 (선택)<input name="timelineBudget" maxlength="240" value="${esc(draft.timelineBudget||'')}" placeholder="희망 일정과 예상 예산"></label>
 <label>목표와 요청사항<textarea name="brief" rows="5" minlength="10" maxlength="3000" required placeholder="홍보할 내용과 대상, 원하는 결과를 10자 이상 적어 주세요.">${esc(draft.goal||'')}</textarea></label>
 <p class="order-note">이 양식의 내용만 전송됩니다. 사진은 첨부되지 않으며, 집행과 결제는 별도 승인 후 진행됩니다.</p>
 <div class="order-consent">
 <label class="tick"><input type="checkbox" name="consent" required>개인정보 수집·이용에 동의합니다. (필수)</label>
 <p>봇토피아는 상담과 회신을 위해 성함 또는 회사명, 연락처와 작성한 의뢰 내용을 처리합니다. 문의 처리가 끝나면 삭제합니다. 동의를 거부하실 수 있으며 이 경우 양식 접수가 어렵습니다. <a href="/privacy" target="_blank" rel="noopener noreferrer">개인정보처리방침 ↗</a></p>
 </div>
 <p class="order-error" role="alert"></p>
 <button type="submit" class="primary">의뢰 보내기 ↗</button></form></div></section>`
 const form=root.querySelector('#order'),button=form.querySelector('button[type=submit]'),error=form.querySelector('[role=alert]')
 const notice=(text,key)=>{
  error.textContent=text
  if(key)form.elements.namedItem(key).focus()
 }
 form.onsubmit=async event=>{
  event.preventDefault()
  if(button.disabled||!active())return
  const values=new FormData(form),payload={website:String(values.get('website')||'').trim(),locale:'ko'}
  if(payload.website)return notice('양식을 다시 확인해 주세요.')
  for(const [key,min,max,msg] of fieldRules){
   const value=String(values.get(key)||'').trim()
   if(value.length<min||value.length>max)return notice(msg,key)
   payload[key]=value
  }
  if(!form.elements.namedItem('consent').checked)return notice('개인정보 수집·이용 동의 여부를 확인해 주세요.','consent')
  const service=values.get('service')
  if(!services.includes(service))return notice('의뢰 범위를 선택해 주세요.','service')
  // Preserve the requested scope in the existing campaign inbox without truncating the brief.
  payload.projectType='CAMPAIGN · '+service
  notice('')
  button.disabled=true
  button.textContent='접수 중…'
  try{
   const result=await api('/api/inquiries','POST',payload)
   if(!active()||!root.contains(form))return
   if(result?.ok!==true)throw Error('Unconfirmed')
   form.reset()
   form.outerHTML=`<section class="panel form order-sent" role="status" tabindex="-1"><h2>의뢰가 접수됐습니다.</h2><p>입력하신 연락처로 회신드리겠습니다. 추가 자료는 ${mail}으로 보내 주세요.</p><a href="#ads" class="button primary">광고 작업실로 돌아가기</a></section>`
   root.querySelector('.order-sent').focus()
  }catch(reason){
   if(!active()||!root.contains(form))return
   notice(reason?.message?.includes('요청이 많')?'요청이 많습니다. 잠시 후 다시 시도해 주세요.':'접수 여부를 확인하지 못했습니다. 입력 내용은 그대로 두었습니다. 잠시 후 다시 시도하거나 이메일로 문의해 주세요.')
   button.disabled=false
   button.textContent='다시 보내기 ↗'
  }
 }
}
