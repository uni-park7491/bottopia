import {navigation,showcase} from './showcase.js'
import {mountMedia} from './media.js'
import {mountAds,discardAdDraft} from './ads.js'
import {mountDirector} from './director.js'
import {login,mountAccount} from './member.js'
import {orderForm} from './account.js'
const $=s=>document.querySelector(s),root=$('#page')
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
let member,current,dispose,pending,seq=0,flash,openOrder
function toast(msg){$('#toast').textContent=msg;$('#toast').hidden=false;clearTimeout(flash);flash=setTimeout(()=>$('#toast').hidden=true,5000)}
async function api(path,method='GET',obj){
 if(!path.startsWith('/api/')||new URL(path,location.origin).origin!==location.origin)throw Error('요청 주소가 올바르지 않습니다.')
 const res=await fetch(path,{method,signal:method==='GET'?AbortSignal.timeout(18000):undefined,cache:'no-store',mode:'same-origin',credentials:'same-origin',headers:obj===undefined?{}:{'Content-Type':'application/json'},body:obj===undefined?undefined:JSON.stringify(obj)})
 const data=await res.json().catch(()=>null)
 if(!res.ok||data==null)throw Object.assign(Error(typeof data?.error==='string'?data.error:'연결을 확인해 주세요.'),{status:res.status,code:data?.code})
 return data
}
function download(blob,file){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file;document.body.append(a);a.click();a.remove()
 toast('저장 요청 · '+file);a.textContent='다시 받기';$('#toast').append(a)
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function go(where){if(location.hash==='#'+where)return route();location.hash=where}
const transfer=packet=>{pending=packet;go(packet.mode==='video'?'video':'image')}
const order=info=>{openOrder=info||{};go('request')}
async function board(ctx){
 const {mountCloudBoard}=await import('./cloud.js')
 if(ctx.active())return mountCloudBoard(root,ctx)
}
async function route(){
 const tick=++seq,active=()=>seq===tick
 dispose?.();dispose=null
 const prior=current
 current=location.hash.slice(1)||(location.pathname==='/login'?'login':'start')
 if(current==='contact')current='request'
 if(current==='canvas')current='board'
 if(current==='ad')current='ads'
 if(current==='models')current='explore'
 if(['studio','home','local','start'].includes(current))current='start'
 const preset=/^ads-(product|food|service|event)$/.exec(current)?.[1]
 if(preset)current='ads'
 const pageNames={image:'이미지',video:'영상',ads:'광고 스튜디오',board:'캔버스',director:'디렉터 모드',anime:'애니메 스튜디오',request:'광고 운영 의뢰',explore:'둘러보기',connect:'앱 · API · MCP',login:'로그인',credits:'내 계정',ops:'관리',about:'출처'}
 document.title=Object.hasOwn(pageNames,current)?pageNames[current]+' · Bottopia':'Bottopia — 이미지, 영상, 캔버스와 광고 스튜디오'
 if(prior==='login'&&current!=='ads')discardAdDraft()
 if(current==='login'&&prior)try{sessionStorage.setItem('cl-next',prior==='start'?'credits':prior)}catch{}
 root.replaceChildren();window.scrollTo(0,0)
 try{
  const sessionRead=api('/api/auth/session')
  if(current==='start'||current==='explore'){
   const ctx={esc,api,member:null,active,transfer,toast,go,order,download,route}
   navigation($('#bar'),current,null,ctx)
   dispose=showcase(root,ctx,current==='explore')
   const signed=await sessionRead.catch(()=>null)
   if(active()&&signed?.user){
    member=signed.user
    const link=$('#bar .bauth')
    link.href='#credits';link.textContent='내 계정'
    if(member.owner){
     const admin=document.createElement('a');admin.href='#ops';admin.textContent='관리'
     link.before(admin)
    }
   }
   return
  }
  const session=await sessionRead.catch(err=>{
   if(['start','about','explore','director','anime','request'].includes(current))return {user:null}
   throw err
  })
  if(!active())return
  member=session.user
  const ctx={esc,api,member,active,transfer,toast,go,order,download,route}
  navigation($('#bar'),current,member,ctx)
  let done
  if(current==='ads')done=await mountAds(root,{...ctx,adPreset:preset})
  else if(['anime','director'].includes(current))done=mountDirector(root,{mode:current,onModeChange:go,onTransfer:transfer})
  else if(current==='board')done=await board(ctx)
  else if(current==='video'||current==='image'){const packet=pending||{};pending=null;done=await mountMedia(root,ctx,current,packet)}
  else if(current==='connect'){const {mountConnect}=await import('./connect.js');if(active())done=await mountConnect(root,ctx)}
  else if(current==='request'){orderForm(root,ctx,openOrder);openOrder=null}
  else if(current==='login')await login(root,ctx)
  else if(['ops','credits'].includes(current))await mountAccount(root,ctx,current)
  else if(current==='about')root.innerHTML=`<section class="wrap bsrc"><h1>이미지와 서체 출처</h1>
  <p>봇토피아 작품과 자체 세럼 모형, 연출 참고용 사진을 함께 사용했습니다. 예시 프롬프트는 각 장면을 응용하기 위해 작성했습니다. 광고에 쓸 사진은 직접 보유하거나 이용 허가를 받은 파일로 준비해 주세요.</p>
  <a href="https://unsplash.com/photos/mmk79iy9Yxo">숯불 꼬치 · gomding</a><a href="https://unsplash.com/photos/Fy10ZoVtXmo">인물 · sofizz</a>
  <a href="https://unsplash.com/photos/df1D9H4W8RA">커피 · Unsplash</a><a href="https://www.pexels.com/photo/33417687/">러너 · Pexels</a><a href="https://www.pexels.com/photo/7129646/">꽃다발 · Pexels</a>
  <p>서체 라이선스</p><a href="/pretendard-license.txt">Pretendard</a><a href="/dmsans.txt">DM Sans</a><a href="/bodonimoda.txt">Bodoni Moda</a><a href="/barlowcondensed.txt">Barlow Condensed</a></section>`
  else done=showcase(root,ctx,current==='explore')
  if(active())dispose=typeof done==='function'?done:null;else done?.()
 }catch(e){if(active()){root.textContent='화면을 열지 못했습니다. '+e.message;console.error(e)}}
}
window.addEventListener('hashchange',route)
window.addEventListener('pageshow',e=>{if(e.persisted)route()})
route()
