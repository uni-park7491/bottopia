import 'server-only';
import { getCurrentUser,getOwnerUser } from '../auth';
import { createAdminClient } from '../supabase/admin';
import { guardMutation } from '../request-guard';
import { createCreditStore } from './store';
import { createCreditHandlers } from './server';
import { ensureProfile } from '../profiles';
import { resolveCreditMember } from './member';

export function creditStore(){return createCreditStore(createAdminClient,process.env.CANVAS_CREDIT_PRICING_ENABLED==='true');}
export function creditHandlers(){return createCreditHandlers({
  user:()=>resolveCreditMember(getCurrentUser,async user=>(await ensureProfile(createAdminClient(),user)).persisted),
  owner:getOwnerUser,pricingEnabled:process.env.CANVAS_CREDIT_PRICING_ENABLED==='true',siteUrl:process.env.NEXT_PUBLIC_SITE_URL,guard:guardMutation,store:creditStore(),
});}
