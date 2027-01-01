// Browser adapter for the existing Next canvas routes. No provider keys or direct provider POSTs.
// These are settings for use offline as well. Only a matching, authenticated server catalog
// entry with an active Sume tariff can be submitted.
const presets=[
 ['seedream-5-5','Seedream 5.5','image',['2K','1K','1.5K']],
 ['seedream-5-pro','Seedream 5.0 Pro','image',['2K','1K']],
 ['nano-banana-2-1','Nano Banana 2.1','image',['4K','2K','1K']],
 ['seedance-2-5','Seedance 2.5','video',['720p','1080p']]
]
export async function catalog(api,mode){
 let value
 try{value=await api('/api/canvas/models')}catch{value=null}
 const remote=Array.isArray(value?.models)?value.models.filter(m=>m?.kind===mode&&typeof m.id==='string'&&typeof m.label==='string'&&Array.isArray(m.resolutions)&&Array.isArray(m.aspectRatios)):[]
 const rows=presets.filter(item=>item[2]===mode).map(([id,label,kind,resolutions])=>{
  const entry=remote.find(m=>m.id===id)
  const sizes=resolutions.filter(size=>entry?.resolutions.includes(size))
  const enabled=!!(sizes.length&&value?.canGenerate===true&&entry?.canGenerate===true&&entry?.connected===true&&entry?.providerId==='sume')
  return {id,label,kind,enabled,entry,resolutions:sizes.length?sizes:resolutions}
 })
 // New catalog entries are not automatically billable. Require a known rate and supported input format.
 for(const entry of remote){
  if(rows.some(row=>row.id===entry.id)||!/^[a-z0-9-]{1,80}$/.test(entry.id))continue
  const resolutions=entry.resolutions.filter(r=>typeof r==='string'&&/^[0-9.Kp]{1,8}$/.test(r))
  if(resolutions.length)rows.push({id:entry.id,label:entry.label,kind:mode,enabled:false,entry,resolutions})
 }
 return rows
}

const nonnegative=n=>Number.isSafeInteger(n)&&n>=0
export async function readWallet(api,userId){
 if(!userId)return null
 try{
  const data=await api('/api/credits')
  if(data?.userId!==userId||!nonnegative(data.availableCredits)||!nonnegative(data.reservedCredits)
   ||typeof data.pricingConfigured!=='boolean'||!Array.isArray(data.activeOperations)||data.activeOperations.length>4)return null
  return data
 }catch{return null}
}

// Text-only Sume rates in microUSD. Match lib/canvas/models.ts and lib/credits/pricing.ts
// (sume-public-2026-12-01-v1). The server independently authorizes, quotes and reserves.
const rates={
 'seedream-5-5':{'1K':20000,'1.5K':20000,'2K':35000},
 'seedream-5-pro':{'1K':42800,'2K':85500},
 'nano-banana-2-1':{'1K':33600,'2K':50400,'4K':113400},
 'seedance-2-5':{'720p':219700,'1080p':540200}
}
export function quote(model,spec){
 if(!model?.enabled||model.id!==spec.model||!model.entry?.aspectRatios.includes(spec.ratio)
  ||!model.resolutions.includes(spec.resolution))return null
 const video=model.kind==='video',seconds=video?spec.duration:1
 if(!Number.isSafeInteger(seconds)||video&&(seconds<Math.max(4,model.entry.minDuration??4)||seconds>Math.min(30,model.entry.maxDuration??30)))return null
 const amount=rates[model.id]?.[spec.resolution]*seconds
 return Number.isSafeInteger(amount)&&amount>0?Math.ceil(amount*100/6591000):null
}
export function limits(model){
 return {min:model==='seedream-5-5'?5:model==='seedream-5-pro'?4:1,max:model==='nano-banana-2-1'?20000:5000}
}
export function payload(spec,operationId){
 return {operationId,modelId:spec.model,prompt:spec.prompt.trim(),aspectRatio:spec.ratio,
  resolution:spec.resolution,durationSeconds:spec.duration,generateAudio:spec.generateAudio===true,references:[]}
}
export function validReceipt(value){
 return typeof value==='string'&&value.length<=3000&&/^[\w-]+\.[\w-]+$/.test(value)
}
export function safeResult(data,mode){
 if(data?.state!=='succeeded'||!Array.isArray(data.outputs)||data.outputs.length!==1)return null
 const file=data.outputs[0]
 if(file?.kind!==mode||typeof file.url!=='string'||file.url.length>12000)return null
 try{
  const url=new URL(file.url)
  if(url.origin==='https://media.sume.com'&&!url.username&&!url.password)return url.href
 }catch{/* malformed result */}
 return null
}

// Keep only the opaque operation identifier and signed receipt for this member in this tab.
// Neither prompts nor output URLs are retained here. Recovery always performs a read, never a POST.
const memory=new Map()
export function pendingOperation(userId,mode){
 const key='bottopia.media.'+userId+'.'+mode
 return {
  read(){
   if(!userId)return null
   try{
    const value=JSON.parse(sessionStorage.getItem(key))
    if(typeof value?.operationId==='string'&&/^[a-f0-9-]{36}$/i.test(value.operationId))
     return {operationId:value.operationId,receipt:validReceipt(value.receipt)?value.receipt:null}
   }catch{/* storage disabled */}
   return memory.get(key)||null
  },
  save(job){
   if(!userId)return
   if(job)memory.set(key,job)
   else memory.delete(key)
   try{if(job)sessionStorage.setItem(key,JSON.stringify(job));else sessionStorage.removeItem(key)}catch{/* storage disabled */}
  }
 }
}

// One-time guest handoff across sign-in redirects, local to the current browser tab.
// Store only editable text and controls. Never hand off uploads, URLs or billing intent.
export function loginDraft(mode){
 const key='bottopia.media.login.'+mode
 return {
  save({prompt,model,ratio,resolution,duration}){
   try{
    sessionStorage.setItem(key,JSON.stringify({prompt,model,ratio,resolution,duration,expires:Date.now()+15*60000}))
    return true
   }catch{return false}
  },
  take(){
   try{
    const raw=sessionStorage.getItem(key)
    sessionStorage.removeItem(key)
    const d=JSON.parse(raw)
    if(!Number.isSafeInteger(d?.expires)||d.expires<=Date.now()||typeof d.prompt!=='string'||d.prompt.length>20000)return null
    return {prompt:d.prompt,model:d.model,ratio:d.ratio,resolution:d.resolution,duration:d.duration}
   }catch{return null}
  }
 }
}

// The completed result is separate from the pending reservation. Only a user action
// rechecks the signed receipt. The signed download URL and artifact never enter storage.
export function lastResult(userId,mode){
 const key='bottopia.media.result.'+userId+'.'+mode
 const clear=()=>{try{sessionStorage.removeItem(key)}catch{/* storage disabled */}}
 return {
  clear,
  read(){
   if(!userId)return null
   try{
    const data=JSON.parse(sessionStorage.getItem(key))
    if(Number.isSafeInteger(data?.expires)&&data.expires>Date.now()&&validReceipt(data.receipt))return data.receipt
   }catch{/* unavailable or invalid */}
   clear()
   return null
  },
  save(receipt){
   if(!userId||!validReceipt(receipt))return
   try{sessionStorage.setItem(key,JSON.stringify({receipt,expires:Date.now()+7*86400000}))}catch{/* storage disabled */}
  }
 }
}
