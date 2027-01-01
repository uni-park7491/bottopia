// Project credentials are short lived in this view. Never render the token, persist it,
// interpolate it into a command or pass it to a third-party service from this page.
const endpoint='https://bottopia.studio/api/mcp'
const connections='/api/canvas/mcp-connections'
const idOK=id=>typeof id==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)
const live=(row,id)=>row?.projectId===id&&idOK(row.id)&&!row.revokedAt&&Date.parse(row.expiresAt)>Date.now()
const date=value=>new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value))
const terminal="read -rs 'BOTTOPIA_CANVAS_TOKEN?연결 키 입력 > ' && export BOTTOPIA_CANVAS_TOKEN && echo"
const setup='Mac 터미널에서 첫 명령을 실행합니다. 키 입력 안내가 뜨면 연결 키를 붙여 넣고 Return을 누르세요. 같은 터미널에서 아래 등록 명령을 실행한 뒤 클라이언트를 시작하세요.'
const guides=[
 {
  id:'claude',title:'Claude',
  steps:['Claude의 개인 커넥터 설정에서 맞춤 커넥터를 추가하세요. 이름은 Boto Studio로 정하고 아래 주소를 입력하세요.','API key 방식에서 Authorization: Bearer를 선택하면 연결 키만 붙여 넣으세요. Request headers를 쓰는 경우에는 No sign-in을 선택하고 Authorization 항목에 Bearer 포함 값을 넣으세요.','개인 대화에서 커넥터를 켜고 “Boto Studio에서 캔버스를 읽고 노드 제목만 알려줘”라고 요청해 보세요.'],
  snippets:[['MCP 서버 주소',endpoint]],
  links:[['Claude 커넥터 열기','https://claude.ai/customize/connectors'],['인증 방식 안내','https://claude.com/docs/connectors/custom/add-unlisted#authenticate-with-request-headers']]
 },
 {
  id:'codex',title:'Codex',
  steps:[setup,'등록 후 codex mcp list로 상태를 확인하세요. Dock에서 열면 터미널의 변수가 전달되지 않을 수 있습니다.'],
  snippets:[['Mac · zsh',terminal],['Codex CLI · 서버 등록','codex mcp add boto-canvas --url '+endpoint+' --bearer-token-env-var BOTTOPIA_CANVAS_TOKEN']],
  links:[['Codex MCP 안내','https://developers.openai.com/codex/mcp/']]
 },
 {
  id:'code',title:'Claude Code',
  steps:[setup,'작업할 프로젝트 폴더에서 실행하세요. 작은따옴표를 유지하면 키 값 대신 변수 이름을 등록합니다. 등록 후 /mcp로 연결 상태를 확인하세요.'],
  snippets:[['Mac · zsh',terminal],['Claude Code · 현재 프로젝트의 개인 설정',"claude mcp add --transport http --scope local boto-canvas "+endpoint+" --header 'Authorization: Bearer ${BOTTOPIA_CANVAS_TOKEN}'"]],
  links:[['Claude Code MCP 안내','https://code.claude.com/docs/en/mcp']]
 },
 {
  id:'mcp',title:'MCP API',
  steps:['Streamable HTTP 클라이언트에 아래 서버 주소를 등록하고 연결 키를 Authorization 헤더로 전달하세요.','boto_canvas_read로 최신 노드와 revision을 읽으세요. 기존 노드를 바꾸려면 boto_canvas_node_patch에 nodeId, expectedRevision, patch를 전달합니다.','버전이 바뀌었다면 캔버스를 다시 읽고 수정 사항을 검토하세요.'],
  snippets:[['MCP 서버 주소',endpoint],['요청 헤더 형식','Authorization: Bearer <연결 키>\nContent-Type: application/json\nAccept: application/json, text/event-stream']],
  links:[['MCP 전송 방식','https://modelcontextprotocol.io/specification/latest/basic/transports']]
 }
]
function errorText(err){
 if(err?.status===401||err?.code==='unauthorized')return '로그인이 만료됐습니다. 다시 로그인해 주세요.'
 if(err?.code==='connection_limit')return '이 캔버스에는 연결이 10개 있습니다. 쓰지 않는 연결을 해제해 주세요.'
 if([404,410].includes(err?.status))return '캔버스나 연결을 찾지 못했습니다. 목록을 다시 불러와 주세요.'
 if(err?.status===429)return '요청이 많습니다. 잠시 후 다시 시도해 주세요.'
 if(err?.status===403)return '이 작업을 할 권한이 없습니다. 로그인 계정을 확인하세요.'
 return '처리 결과를 확인하지 못했습니다. 새로고침으로 목록을 확인한 뒤 다시 시도하세요.'
}
export async function mountConnect(root,{esc,api,member,active=()=>true,toast}){
 if(!active())return
 const signed=Boolean(member?.id)
 root.innerHTML=`<section class="wrap cl-connect">
 <div class="row"><h1>앱과 API</h1><span class="cl-badge">Boto Studio MCP</span></div>
 <div class="two cl-downloads">
  <section class="panel">
   <div class="row"><h2>Mac 웹 앱</h2><a class="button" id="cl-shortcut" href="/downloads/Bottopia.webloc" download="Bottopia.webloc">바로가기 받기 ↓</a></div>
   <p>Safari에서 봇토피아를 열고 파일 → Dock에 추가를 누르면 독립된 창으로 사용할 수 있어요.</p>
   <small>macOS Sonoma 14 이상 · 다운로드는 웹 주소를 여는 .webloc 파일입니다.</small>
   <a class="cl-link" href="https://support.apple.com/ko-kr/104996" target="_blank" rel="noopener noreferrer">Apple 웹 앱 안내 ↗</a>
  </section>
  <section class="panel">
   <div class="row"><h2>공유 캔버스</h2><a class="button primary" href="#board">캔버스 열기 ↗</a></div>
   <p>캔버스에서 계정에 저장을 누르세요. 기존 편집기에서는 에이전트 → 내 에이전트 → 현재 캔버스 공유를 선택하세요.</p>
   <small>공유한 노드와 설정만 연결됩니다. 원본 사진과 생성 결과는 기기에 남습니다.</small><a class="cl-link" href="/tools?tab=canvas">기존 편집기 열기 ↗</a>
  </section>
 </div>
 <div class="cl-body">
  <section class="panel cl-keys">
   <div class="row"><h2>연결 키</h2>${signed?'<button data-refresh>새로고침</button>':''}</div>
   <p class="cl-note">키를 가진 앱은 선택한 캔버스를 읽고 기존 노드의 문구, 배치와 설정을 바꿀 수 있습니다. 이미지·영상 생성과 결제 권한은 없습니다.</p>
   ${signed?`<form class="form" autocomplete="off" hidden>
    <label>공유 캔버스<select id="cl-project" required></select></label>
    <label>연결 이름<input id="cl-label" placeholder="사용할 앱이나 기기 이름" maxlength="80" required autocomplete="off"></label>
    <button type="submit" class="primary">MCP 연결 만들기</button>
    <small>발급 후 30일간 유효 · 캔버스마다 최대 10개</small>
   </form>
   <div data-secret hidden><strong>연결 키를 복사하세요</strong>
    <small>지금만 복사할 수 있습니다. 채팅창이나 조직 공용 설정에 붙여 넣지 마세요.</small>
    <div class="actions"><button data-key="raw">연결 키 복사</button><button data-key="header">Bearer 포함 복사</button></div>
    <button data-close>복사 마치기</button>
   </div>
   <p data-status role="status"></p>
   <a href="#login" class="cl-link" data-signin hidden>다시 로그인 ↗</a>
   <h3 class="cl-divider">사용 가능한 연결</h3><div data-list></div>`:
   '<a class="button primary" href="#login">로그인하고 연결하기 ↗</a>'}
  </section>
  <section class="panel cl-guide">
   <h2>앱별 연결 방법</h2>
   <div role="group" aria-label="연결할 앱" class="actions">${guides.map(g=>`<button data-guide="${g.id}">${g.title}</button>`).join('')}</div>
   <div data-detail></div>
  </section>
 </div>
 </section>`
 const $=selector=>root.querySelector(selector)
 const list=selector=>[...root.querySelectorAll(selector)]
 const view=$('.cl-connect')
 const current=()=>active()&&root.contains(view)
 async function copy(value){
  try{await navigator.clipboard.writeText(value);if(current())toast('복사했습니다.')}
  catch{if(current())toast('브라우저의 클립보드 접근을 허용해 주세요.')}
 }
 function showGuide(guide){
  list('[data-guide]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.guide===guide.id)))
  $('[data-detail]').innerHTML=`<ol>${guide.steps.map(text=>'<li>'+esc(text)+'</li>').join('')}</ol>`+
   guide.snippets.map(([name,code],i)=>`<div class="cl-snippet"><div class="row"><strong>${esc(name)}</strong><button data-copy="${i}">복사</button></div><pre><code>${esc(code)}</code></pre></div>`).join('')+
   '<div class="actions">'+guide.links.map(([name,url])=>`<a class="cl-link" href="${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`).join('')+'</div>'
  list('[data-copy]').forEach(b=>b.onclick=()=>copy(guide.snippets[+b.dataset.copy][1]))
 }
 list('[data-guide]').forEach((b,i)=>b.onclick=()=>showGuide(guides[i]))
 showGuide(guides[0])
 if(!signed)return
 const form=$('form'),picker=$('#cl-project'),label=$('#cl-label'),status=$('[data-status]'),holder=$('[data-list]'),secret=$('[data-secret]')
 let issued=null,timer,busy=false,rows=[]
 const announce=(text,warn=false)=>{status.textContent=text;status.classList.toggle('cl-warning',warn)}
 function forget(){
  issued=null;clearTimeout(timer);secret.hidden=true
 }
 function controls(){
  for(const control of list('.cl-keys button,.cl-keys select,.cl-keys input'))control.disabled=busy
  form.querySelector('button').disabled=busy||!picker.value||rows.length>=10||!!issued
 }
 function draw(){
  if(!current())return
  rows=rows.filter(r=>live(r,picker.value))
  holder.innerHTML=rows.map(row=>`<div class="row cl-key"><div><strong>${esc(row.label)}</strong>${date(row.expiresAt)} 만료</div><button data-revoke="${esc(row.id)}">해제</button></div>`).join('')||
   (picker.value?'발급된 연결이 없습니다.':'공유할 캔버스를 선택해 주세요.')
  list('[data-revoke]').forEach(b=>b.onclick=()=>{
   const row=rows.find(r=>r.id===b.dataset.revoke)
   if(!row||!confirm('“'+row.label+'” 연결을 해제할까요? 이 키로는 더 이상 캔버스를 사용할 수 없습니다.'))return
   run(async()=>{
    const result=await api(connections+'/'+encodeURIComponent(row.id),'DELETE')
    if(!current())return
    if(result?.revoked!==true)throw Error()
    if(issued?.id===row.id)forget()
    rows=rows.filter(r=>r.id!==row.id);draw();announce('연결을 해제했습니다.')
   })
  })
  controls()
 }
 async function run(fn){
  if(busy||!current())return
  busy=true;controls();announce('확인 중…')
  $('[data-signin]').hidden=true
  try{await fn()}catch(err){
   if(!current())return
   if(err?.status===401||err?.code==='unauthorized'){
    forget();form.hidden=true;holder.replaceChildren();$('[data-signin]').hidden=false
   }
   announce(errorText(err),true)
  }finally{busy=false;if(current())controls()}
 }
 async function loadConnections(){
  const id=picker.value
  rows=[];holder.replaceChildren()
  if(id){
   const value=await api(connections+'?projectId='+encodeURIComponent(id))
   if(!current()||picker.value!==id)return
   if(!Array.isArray(value?.connections))throw Error()
   rows=value.connections.filter(row=>live(row,id))
   if(issued&&!rows.some(r=>r.id===issued.id))forget()
  }
  draw()
  announce(rows.length>=10?'연결이 10개입니다. 사용하지 않는 키를 해제한 뒤 새로 발급하세요.':'')
 }
 function refresh(){
  return run(async()=>{
   const previous=picker.value
   const data=await api('/api/canvas/projects')
   if(!current())return
   if(!Array.isArray(data?.projects))throw Error()
   const projects=data.projects.filter(p=>idOK(p?.id))
   picker.replaceChildren(...projects.map(p=>new Option(String(p.title||'이름 없는 캔버스'),p.id)))
   form.hidden=!projects.length
   if(!projects.length){
    forget();holder.replaceChildren()
    return announce('공유한 캔버스가 없습니다. 캔버스를 계정에 저장한 뒤 새로고침하세요.')
   }
   if(projects.some(p=>p.id===previous))picker.value=previous
   else if(projects.length>1){picker.prepend(new Option('캔버스 선택',''));picker.value=''}
   if(previous!==picker.value)forget()
   await loadConnections()
  })
 }
 picker.onchange=()=>{forget();run(loadConnections)}
 $('[data-refresh]').onclick=refresh
 $('[data-close]').onclick=()=>{forget();controls();announce('키 복사를 종료했습니다.')}
 list('[data-key]').forEach(b=>b.onclick=()=>{
  if(!issued||issued.projectId!==picker.value||issued.until<=Date.now()){
   forget();controls();announce('복사 시간이 지났습니다.',true);return
  }
  copy((b.dataset.key==='header'?'Bearer ':'')+issued.token)
 })
 form.onsubmit=e=>{
  e.preventDefault()
  if(!idOK(picker.value)||busy||issued||rows.length>=10)return
  if(!label.value.trim())return announce('연결 이름을 입력하세요.',true)
  const projectId=picker.value,name=label.value.trim()
  if(!confirm('“'+picker.selectedOptions[0].text+'” 캔버스에 “'+name+'” 편집 키를 발급할까요?'))return
  run(async()=>{
   const result=await api(connections,'POST',{projectId,label:name})
   if(!current())return
   const entry=result?.connection
   if(!live(entry,projectId)||typeof result.token!=='string'||!/^boto_mcp_[A-Za-z0-9_-]{43}$/.test(result.token))throw Error()
   issued={id:entry.id,projectId,token:result.token,until:Math.min(Date.parse(entry.expiresAt),Date.now()+300000)}
   timer=setTimeout(()=>{forget();if(current()){controls();announce('키 복사 시간이 끝났습니다.')}},issued.until-Date.now())
   secret.hidden=false
   rows.unshift(entry);label.value='';draw();announce('키가 발급됐습니다. 5분 안에 복사하고 앱에서 연결하세요.')
  })
 }
 const clear=()=>{forget();window.removeEventListener('pagehide',clear);window.removeEventListener('hashchange',clear)}
 window.addEventListener('pagehide',clear)
 window.addEventListener('hashchange',clear)
 await refresh()
 return clear
}
