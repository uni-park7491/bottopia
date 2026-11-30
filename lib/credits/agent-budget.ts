import type { SupabaseClient } from '@supabase/supabase-js';
import type { CanvasAgentBudget } from '../canvas/agent-server.ts';
import { CreditError } from './types.ts';
import { creditDatabaseError } from './store.ts';

export function createAgentBudget(admin:()=>Pick<SupabaseClient,'rpc'>):CanvasAgentBudget {
  async function rpc(name:string,args:Record<string,unknown>){
    const {data,error}=await admin().rpc(name,args);
    if(error){
      if(error.message==='agent_budget_exhausted')throw new CreditError('agent_budget_exhausted',429,'이달의 사이트 Claude 사용 한도에 도달했습니다. 운영자가 예산을 확인해주세요.');
      creditDatabaseError(error);
    }
    return data;
  }
  return {
    async reserve(input){return rpc('boto_agent_reserve',{p_user:input.userId,p_operation:input.operationId,p_fingerprint:input.fingerprint,p_reserve:input.reserveMicrousd,p_limit:input.monthlyLimitMicrousd});},
    async settle(input){await rpc('boto_agent_settle',{p_user:input.userId,p_id:input.id,p_cost:input.costMicrousd,p_response:input.response});},
    async release(input){await rpc('boto_agent_release',{p_user:input.userId,p_id:input.id});},
    async markUnknown(input){await rpc('boto_agent_mark_unknown',{p_user:input.userId,p_id:input.id});},
  };
}
