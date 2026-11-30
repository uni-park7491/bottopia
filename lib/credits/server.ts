import { readJsonObject, sameSiteMutation } from '../request-policy.ts';
import { CreditError } from './types.ts';

type User={id:string};
export type CreditHandlerDependencies={
  user():Promise<User|null>;owner():Promise<User|null>;pricingEnabled:boolean;
  siteUrl:string|undefined;guard(request:Request,action:string,limit:number,userId?:string):Promise<Response|null>;
  store:{readWallet(id:string):Promise<Record<string,unknown>>;findMember(query:string):Promise<unknown[]>;grant(actor:string,id:string,credits:number,request:string,reason:string):Promise<unknown>};
};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
export function createCreditHandlers(deps:CreditHandlerDependencies){
  async function user(){const u=await deps.user();if(!u)throw new CreditError('sign_in_required',401,'로그인이 필요합니다.');return u;}
  async function owner(){const u=await user(),o=await deps.owner();if(!o||o.id!==u.id)throw new CreditError('forbidden',403,'운영자만 크레딧을 지급할 수 있습니다.');return o;}
  const handler=(fn:(r:Request)=>Promise<Response>)=>async(r:Request)=>{try{return await fn(r);}catch(e){return e instanceof CreditError?json({error:e.message,code:e.code},e.status):json({error:'크레딧 요청을 처리하지 못했습니다.',code:'credits_unavailable'},503);}};
  return {
    wallet:handler(async()=>{const u=await user(),o=await deps.owner();return json({userId:u.id,...await deps.store.readWallet(u.id),canManageCredits:o?.id===u.id,pricingConfigured:deps.pricingEnabled});}),
    members:handler(async request=>{
      await owner();const q=(new URL(request.url).searchParams.get('query')??'').trim().replace(/^@/,'').toLowerCase();
      if(!UUID.test(q)&&!/^[a-z0-9][a-z0-9._-]{1,28}[a-z0-9]$/.test(q))throw new CreditError('invalid_query',400,'회원 UUID 또는 정확한 아이디를 입력해주세요.');
      return json({members:await deps.store.findMember(q)});
    }),
    grant:handler(async request=>{
      const u=await owner();if(!request.headers.get('origin')||!sameSiteMutation(request,deps.siteUrl))throw new CreditError('forbidden',403,'허용되지 않은 요청입니다.');
      const blocked=await deps.guard(request,'credits-grant',60,u.id);if(blocked)return blocked;
      const b=await readJsonObject(request,3000);
      if(!b||Object.keys(b).some(k=>!['userId','credits','reason','requestId'].includes(k))||typeof b.userId!=='string'||!UUID.test(b.userId)||!Number.isSafeInteger(b.credits)||Number(b.credits)<1||Number(b.credits)>1000000||typeof b.reason!=='string'||b.reason.trim().length<1||b.reason.trim().length>200||typeof b.requestId!=='string'||!UUID.test(b.requestId))throw new CreditError('invalid_grant',400,'회원, 지급할 크레딧과 사유를 확인해주세요.');
      return json(await deps.store.grant(u.id,b.userId,Number(b.credits),b.requestId,b.reason.trim()));
    }),
  };
}
