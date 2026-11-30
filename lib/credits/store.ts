import type { SupabaseClient } from '@supabase/supabase-js';
import type { GenerationRequest } from '../canvas/types.ts';
import { quoteCredits } from './pricing.ts';
import { CreditError, type CanvasBilling, type CreditOperation, type CreditQuote } from './types.ts';

type Admin = Pick<SupabaseClient,'from'|'rpc'>;
const errors:Record<string,[number,string]>={
  insufficient_credits:[402,'사용 가능한 크레딧이 부족합니다.'],queue_full:[429,'생성 작업은 최대 4개까지 진행할 수 있습니다. 완료 후 다시 시도해주세요.'],
  idempotency_conflict:[409,'같은 요청 번호로 다른 내용을 처리할 수 없습니다.'],member_not_found:[404,'회원을 찾지 못했습니다.'],wallet_limit:[409,'보유 크레딧 한도를 초과했습니다.'],
  operation_not_found:[404,'크레딧 작업을 찾지 못했습니다.'],settlement_conflict:[409,'이미 다른 결과로 정산된 작업입니다.'],
};
export function creditDatabaseError(error:unknown):never {
  const message=error&&typeof error==='object'&&'message'in error?String(error.message):'';
  const mapped=errors[message];
  if(mapped)throw new CreditError(message,mapped[0],mapped[1]);
  throw new CreditError('credits_unavailable',503,'크레딧 저장소를 확인하지 못했습니다. 잠시 후 다시 시도해주세요.');
}
function integer(value:unknown):number {const n=Number(value);if(!Number.isSafeInteger(n)||n<0||n>1_000_000_000)creditDatabaseError(null);return n;}
function wallet(data:{available?:unknown;reserved?:unknown}|null){return {availableCredits:integer(data?.available??0),reservedCredits:integer(data?.reserved??0)};}
export function createCreditStore(admin:()=>Admin,pricingEnabled:boolean) {
  async function rpc(name:string,args:Record<string,unknown>){const {data,error}=await admin().rpc(name,args);if(error)creditDatabaseError(error);return data;}
  const billing:CanvasBilling={
    quote:(input,provider)=>quoteCredits(input,provider,pricingEnabled),
    async reserve(userId:string,input:GenerationRequest,provider:string,fingerprint:string,quote:CreditQuote){
      return await rpc('boto_credit_reserve',{p_user:userId,p_operation:input.operationId,p_fingerprint:fingerprint,p_provider:provider,p_model:input.modelId,p_credits:quote.credits,p_price_version:quote.priceVersion,p_cost_microusd:quote.estimatedCostMicrousd}) as {created:boolean;operation:CreditOperation};
    },
    async attach(userId,operationId,taskId,receipt){await rpc('boto_credit_attach',{p_user:userId,p_operation:operationId,p_task:taskId,p_receipt:receipt});},
    async markUnknown(userId,operationId,code){await rpc('boto_credit_mark_unknown',{p_user:userId,p_operation:operationId,p_code:/^[A-Za-z0-9_]{1,80}$/.test(code)?code:'unavailable'});},
    async settle(userId,operationId,state,actualCostMicrousd){await rpc('boto_credit_settle',{p_user:userId,p_operation:operationId,p_state:state,p_actual_cost_microusd:actualCostMicrousd??null});},
    async find(userId,operationId){const {data,error}=await admin().from('boto_credit_operations').select('*').eq('user_id',userId).eq('operation_id',operationId).maybeSingle();if(error)creditDatabaseError(error);return data as CreditOperation|null;},
  };
  return {
    billing,
    async readWallet(userId:string){
      const [balance,history,active]=await Promise.all([
        admin().from('boto_credit_wallets').select('available,reserved').eq('user_id',userId).maybeSingle(),
        admin().from('boto_credit_ledger').select('id,kind,amount,created_at,reason').eq('user_id',userId).order('created_at',{ascending:false}).limit(25),
        admin().from('boto_credit_operations').select('operation_id,state,credits,receipt,created_at').eq('user_id',userId).in('state',['submitting','queued','running','unknown']).order('created_at',{ascending:false}).limit(4),
      ]);
      if(balance.error||history.error||active.error)creditDatabaseError(balance.error||history.error||active.error);
      return {...wallet(balance.data),recentTransactions:(history.data??[]).map(e=>({id:e.id,kind:e.kind,amount:integer(e.amount),createdAt:e.created_at,...(e.reason?{reason:e.reason}:{})})),activeOperations:(active.data??[]).map(o=>({operationId:o.operation_id,state:o.state,credits:integer(o.credits),receipt:o.receipt,createdAt:o.created_at}))};
    },
    async findMember(query:string){
      const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(query);
      const {data,error}=await admin().from('profiles').select('id,handle,display_name').eq(uuid?'id':'handle',query).maybeSingle();
      if(error)creditDatabaseError(error);if(!data)return [];
      const balance=await admin().from('boto_credit_wallets').select('available,reserved').eq('user_id',data.id).maybeSingle();if(balance.error)creditDatabaseError(balance.error);
      return [{id:data.id,handle:data.handle,displayName:data.display_name,...wallet(balance.data)}];
    },
    async grant(actorId:string,userId:string,credits:number,requestId:string,reason:string){return rpc('boto_credit_grant',{p_actor:actorId,p_user:userId,p_amount:credits,p_request:requestId,p_reason:reason});},
  };
}
