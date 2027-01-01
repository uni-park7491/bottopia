import {mountBoard,boardGraph} from './board.js'

const projects='/api/canvas/projects'
const uuid=()=>crypto.randomUUID()
const validId=id=>typeof id==='string'&&/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id)
const titles={text:'텍스트',image:'이미지',video:'영상'}
const ratios=['16:9','9:16','1:1']
const hasOnly=(value,allowed)=>value&&typeof value==='object'&&Object.keys(value).every(k=>allowed.includes(k))
const unsupported=()=>{throw Error('이 작업은 기존 편집기에서 열어 주세요.')}
const metaFields=['title','modelId','resolution','generateAudio','count']
const metaOf=n=>Object.fromEntries(metaFields.filter(key=>Object.hasOwn(n,key)).map(key=>[key,n[key]]))

// Refuse any field the editor cannot round-trip. Keep generation options and edge identities.
export function fromProject(project){
  if(!hasOnly(project,['format','id','title','updatedAt','nodes','edges','viewport','groups'])||
    project.format!=='bottopia-canvas-v1'||!validId(project.id)||!Array.isArray(project.groups)||project.groups.length||
    !Array.isArray(project.nodes)||!Array.isArray(project.edges)||
    !hasOnly(project.viewport,['x','y','zoom'])||project.viewport.x!==40||project.viewport.y!==40||project.viewport.zoom!==1)unsupported()
  const nodes=project.nodes.map(n=>{
    if(!hasOnly(n,['id','kind','x','y','text','aspectRatio','durationSeconds','assetIds',...metaFields])||
      !Object.hasOwn(titles,n.kind)||!Array.isArray(n.assetIds)||n.assetIds.length||
      (n.kind!=='text'&&!ratios.includes(n.aspectRatio))||
      (n.kind==='video'&&(!Number.isInteger(n.durationSeconds)||n.durationSeconds<4||n.durationSeconds>30)))unsupported()
    return {id:n.id,type:n.kind,x:n.x,y:n.y,text:n.text,ratio:n.aspectRatio,duration:n.durationSeconds,meta:metaOf(n)}
  })
  const edges=project.edges.map(e=>{
    if(!hasOnly(e,['id','source','target'])||!e.id)unsupported()
    return {id:e.id,from:e.source,to:e.target}
  })
  return boardGraph.read({title:project.title,nodes,edges})
}
export function toProject(board,id){
  if(board.nodes.length>100||board.edges.length>300)throw Error('계정에는 노드 100개, 연결 300개까지 저장할 수 있습니다.')
  const nodes=board.nodes.map(n=>{
    const video=n.type==='video'
    if(n.text.length>32000)throw Error('계정에 저장할 때 각 노드의 글자 수는 32,000자 이내여야 합니다.')
    if(Math.abs(n.x)>1e6||Math.abs(n.y)>1e6)throw Error('노드가 너무 멀리 있습니다. 자동 정리 후 다시 저장해 주세요.')
    const meta=n.meta?metaOf(n.meta):{title:titles[n.type],modelId:video?'seedance-2-5':'seedream-5-5',resolution:video?'720p':'2K',generateAudio:false}
    return {id:n.id,kind:n.type,x:n.x,y:n.y,text:n.text,aspectRatio:n.ratio??'16:9',durationSeconds:n.duration??6,...meta,assetIds:[]}
  })
  const kinds=new Map(nodes.map(n=>[n.id,n.kind]))
  const edges=board.edges.map(e=>{
    const target=kinds.get(e.to)
    if(target==='text'||(target==='image'&&kinds.get(e.from)==='video'))throw Error('계정에 저장하려면 텍스트로 향하는 연결과 영상에서 이미지로 향하는 연결을 바꿔 주세요.')
    return {id:e.id||uuid(),source:e.from,target:e.to}
  })
  return {format:'bottopia-canvas-v1',id,title:board.title,nodes,edges,groups:[],viewport:{x:40,y:40,zoom:1},updatedAt:new Date().toISOString()}
}

function drafts(memberId,notify){
  const prefix='bottopia:board:v1:'+(memberId?'member:'+memberId:'guest')+':'
  const fresh=(data=null,cloud=null)=>({key:uuid(),stamp:null,data,cloud,modified:false})
  function read(key){
    if(!validId(key))return
    try{
      const item=JSON.parse(localStorage.getItem(prefix+key))
      if(item?.key!==key||!validId(item.stamp)||!item.data)return
      if(item.cloud&&(!memberId||!validId(item.cloud.id)||!validId(item.cloud.revision)))return
      boardGraph.read(item.data)
      return item
    }catch{return}
  }
  function last(){
    try{
      const k=localStorage.getItem(prefix+'active')
      const prior=read(k)
      if(prior)return prior
      if(!memberId){
        // Preserve the guest draft from the first standalone version. Never import it into an account.
        const legacy=JSON.parse(localStorage.getItem('cl-guest-board'))
        if(legacy?.data)return fresh(boardGraph.read(legacy.data))
      }
    }catch{}
    return fresh()
  }
  const list=()=>{
    try{return Object.keys(localStorage).filter(k=>k.startsWith(prefix)).map(k=>read(k.slice(prefix.length))).filter(Boolean).sort((a,b)=>b.time-a.time)}
    catch{return []}
  }
  function remember(draft){
    try{localStorage.setItem(prefix+'active',draft.key)}catch{}
  }
  function write(draft,data,modified=true){
    try{
      if(draft.stamp&&draft.stamp!==read(draft.key)?.stamp){
        draft.key=uuid()
        draft.stamp=null
        notify('다른 창의 초안을 보존하고 이 창의 작업은 별도로 저장했습니다.')
      }
      const copy={...draft,stamp:uuid(),time:Date.now(),data,modified}
      localStorage.setItem(prefix+draft.key,JSON.stringify(copy))
      Object.assign(draft,copy)
      remember(draft)
    }catch{throw Error('기기에 저장할 수 없습니다. 작업 파일을 먼저 내려받아 주세요.')}
  }
  return {fresh,last,read,list,write,remember}
}

function element(tag,label,cls){
  const el=document.createElement(tag)
  if(label!==undefined)el.textContent=label
  if(cls)el.className=cls
  return el
}
function button(label,run,cls){
  const b=element('button',label,cls)
  b.type='button';b.onclick=run
  return b
}
function legacy(id){
  const a=element('a',validId(id)?'기존 편집기에서 사본 열기 ↗':'기존 편집기 열기 ↗','cl-cloud-legacy')
  a.href='/tools?tab=canvas'+(validId(id)?'&project='+id:'')
  a.target='_blank';a.rel='noopener noreferrer'
  return a
}

export async function mountCloudBoard(root,ctx){
  const member=ctx.member?.id||null
  let disposed=false,busy=false,stop,current,savedButton,request=0,items=[]
  const active=()=>!disposed&&ctx.active()
  const notify=msg=>{if(active())ctx.toast(msg)}
  const device=drafts(member,notify)
  const sheet=element('dialog',undefined,'cl-cloud')
  sheet.setAttribute('aria-label','캔버스 프로젝트')
  const close=()=>{sheet.close();request++}
  const msg=element('p','','cl-cloud-notice')
  msg.setAttribute('role','status')
  const account=element('div'),local=element('div')
  const heading=element('div',undefined,'row')
  const closer=button('닫기',close)
  heading.append(element('h2','프로젝트'),closer)
  const tools=element('div',undefined,'actions')
  const legacyLink=legacy()
  const hint=element('p',member?'편집 내용은 이 브라우저에 자동 저장됩니다. 계정에는 직접 저장할 때만 반영됩니다.':'이 브라우저에만 저장됩니다. 로그인해도 기기의 게스트 작업은 계정에 자동으로 옮겨지지 않습니다.')
  function feedback(text){
    if(!active())return
    if(sheet.open)msg.textContent=text
    else notify(text)
  }
  function status(){
    if(!active())return
    savedButton.disabled=busy
    savedButton.textContent=busy?'저장 중':!member?'로그인':current.cloud&&!current.modified?'계정 저장됨':'계정에 저장'
  }
  function edit(draft){
    if(!active())return
    close()
    stop?.()
    current=draft
    stop=mountBoard(root,{data:draft.data,localDraft:true,onTransfer:ctx.transfer,onSave:data=>{
      device.write(draft,data)
      if(draft===current)status()
    }})
    const head=root.querySelector('.clb-head')
    const projectsButton=button('프로젝트',()=>open(),'cl-cloud-open')
    projectsButton.setAttribute('aria-haspopup','dialog')
    projectsButton.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="1.8" fill="none" aria-hidden="true"><path d="M3 6a2 2 0 012-2h5l2 3h7a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2Z"/></svg><span>프로젝트</span>'
    projectsButton.setAttribute('aria-label','프로젝트')
    savedButton=button('',()=>member?save(false):ctx.go('login'),'cl-cloud-save')
    head.prepend(projectsButton)
    head.insertBefore(savedButton,head.querySelector('.clb-group'))
    root.append(sheet)
    if(draft.stamp)device.remember(draft)
    status()
  }
  async function canLeave(){
    if(!active()||busy)return false
    await stop.flush()
    if(!active()||busy)return false
    if(stop.failed()||stop.dirty()){
      feedback('기기에 저장하지 못했습니다. 파일을 내려받거나 기기 저장을 다시 시도해 주세요.')
      return false
    }
    return true
  }
  async function sameUser(){
    const session=await ctx.api('/api/auth/session')
    if(!active()||session?.user?.id!==member)throw Error('session_changed')
  }
  async function save(copy){
    if(!member||busy||!active())return
    const draft=current,data=stop.snapshot()
    const binding=copy?null:draft.cloud
    if(binding&&!draft.modified&&!stop.dirty())return feedback('이미 계정에 저장한 버전입니다.')
    if(!data.nodes.length&&!confirm('노드가 없는 빈 캔버스를 계정에 저장할까요?'))return
    let project
    try{project=toProject(data,binding?.id||uuid())}
    catch(e){return feedback(e.message)}
    busy=true;status()
    try{
      await stop.flush()
      if(!active())return
      await sameUser()
      if(!active()||draft!==current)return
      const result=await ctx.api(projects+'/'+project.id,'PUT',{project,expectedRevision:binding?.revision??null})
      if(!active()||draft!==current)return
      if(result?.project?.id!==project.id||!validId(result.revision))throw Error('unknown')
      const latest=stop.snapshot()
      // While a network save is in flight, typing must remain editable and unsent.
      const modified=JSON.stringify(latest)!==JSON.stringify(data)
      draft.cloud={id:project.id,revision:result.revision}
      draft.modified=modified
      try{device.write(draft,latest,modified)}
      catch(e){feedback('계정 저장은 완료했습니다. '+e.message);return}
      const record={...draft.cloud,title:project.title,updatedAt:result.updatedAt}
      items=[record,...items.filter(item=>item.id!==project.id)]
      if(sheet.open)close()
      notify(modified?'이전 상태를 계정에 저장했습니다. 새로 편집한 내용은 기기에 남아 있습니다.':'계정에 저장했습니다.')
    }catch(error){
      if(!active())return
      const reason=error.code||error.message
      const conflict=error.status===409||error.status===410||['version_conflict','project_deleted','not_found'].includes(reason)
      const text=conflict?'다른 곳에서 변경하거나 삭제한 프로젝트입니다. 원본을 덮어쓰지 않았습니다. 새 프로젝트로 저장하거나 최신 버전을 열어 주세요.':
        reason==='session_changed'||error.status===401?'로그인 계정이 변경되었습니다. 다시 로그인해 주세요.':'계정 저장을 확인하지 못했습니다. 목록을 새로고침한 뒤 확인해 주세요.'
      if(!sheet.open)open(false)
      feedback(text+(stop.failed()?' 기기 저장도 실패했습니다. 파일을 내려받으세요.':' 초안은 이 기기에 있습니다.'))
    }finally{busy=false;status()}
  }
  function row(container,title,date,run,badge=''){
    const b=button('',run,'cl-cloud-item')
    const label=title?.trim()||'제목 없는 캔버스'
    b.append(element('span',label))
    b.append(element('small',[badge,date&&Number.isFinite(new Date(date).getTime())?new Date(date).toLocaleString('ko-KR',{dateStyle:'short',timeStyle:'short'}):''].filter(Boolean).join(' · ')))
    container.append(b)
  }
  function listAccount(){
    account.replaceChildren()
    if(!items.length)account.append(element('p','계정에 저장한 프로젝트가 없습니다.'))
    for(const p of items)row(account,p.title,p.updatedAt,()=>load(p.id),p.id===current.cloud?.id?'현재 프로젝트':'')
  }
  async function refresh(){
    const tick=++request
    account.textContent='목록을 불러오는 중…'
    try{
      await sameUser()
      if(!active()||tick!==request)return
      const result=await ctx.api(projects)
      if(!active()||tick!==request)return
      if(!Array.isArray(result.projects))throw Error()
      items=result.projects.filter(p=>p&&validId(p.id)&&typeof p.title==='string')
      listAccount()
    }catch{
      if(active()&&tick===request)account.textContent='계정 목록을 불러오지 못했습니다. 이 기기에서 계속 편집할 수 있습니다.'
    }
  }
  async function load(id){
    if(!await canLeave()||!sheet.open)return
    const tick=++request
    msg.textContent='캔버스를 여는 중…'
    try{
      await sameUser()
      if(!active()||tick!==request)return
      const result=await ctx.api(projects+'/'+id)
      if(!active()||tick!==request||!sheet.open)return
      if(result?.project?.id!==id||!validId(result.revision))throw Error()
      let data
      try{data=fromProject(result.project)}
      catch{
        msg.textContent='이 프로젝트의 설정을 보존하려면 기존 편집기를 사용하세요. '
        msg.append(legacy(id))
        const file=button('원본 JSON 받기',()=>{
          const url=URL.createObjectURL(new Blob([JSON.stringify(result.project)],{type:'application/json'}))
          const a=element('a');a.href=url;a.download='Bottopia-'+id+'.json';a.click()
          setTimeout(()=>URL.revokeObjectURL(url),30000)
        })
        msg.append(file)
        return
      }
      const old=device.list().find(d=>!d.modified&&d.cloud?.id===id&&d.cloud.revision===result.revision&&JSON.stringify(d.data)===JSON.stringify(data))
      const draft=old||device.fresh(data,{id,revision:result.revision})
      if(!old)try{device.write(draft,data,false)}catch{notify('기기 공간이 부족합니다. 계정에서 다시 열 수 있습니다.')}
      edit(draft)
    }catch{if(active()&&tick===request)feedback('이 프로젝트를 열지 못했습니다. 목록을 다시 확인해 주세요.')}
  }
  function open(reload=true){
    if(!active()||(busy&&reload!==false))return
    msg.textContent=''
    local.replaceChildren()
    const own=device.list()
    for(const rowData of own)row(local,rowData.data.title,rowData.time,async()=>{
      if(!await canLeave()||!sheet.open)return
      const draft=device.read(rowData.key)
      if(draft)edit(draft)
      else feedback('초안을 읽을 수 없습니다. 다른 탭의 저장 상태를 확인해 주세요.')
    },rowData.key===current.key?'현재 작업':rowData.modified?'기기 초안':'')
    if(!own.length)local.textContent='이 브라우저에 저장한 초안이 없습니다.'
    sheet.showModal()
    closer.focus()
    if(member){if(reload!==false)void refresh();else listAccount()}
  }
  tools.append(button('새 캔버스',async()=>{if(await canLeave()&&sheet.open)edit(device.fresh())}))
  if(member)tools.append(button('새 프로젝트로 저장',()=>save(true),'primary'))
  else tools.append(button('로그인',()=>ctx.go('login'),'primary'))
  sheet.append(heading,hint,tools,msg)
  if(member){
    const head=element('div',undefined,'row')
    head.append(element('h3','계정 프로젝트'),button('새로고침',refresh))
    sheet.append(head,account)
  }
  sheet.append(element('h3','이 기기의 초안'),local)
  if(member)sheet.append(legacyLink)
  sheet.oncancel=()=>{request++}
  if(active())edit(device.last())
  return ()=>{disposed=true;request++;stop?.();sheet.remove()}
}
