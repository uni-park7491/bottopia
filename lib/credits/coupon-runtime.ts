import 'server-only';
import { getCurrentUser, getOwnerUser } from '../auth';
import { createAdminClient } from '../supabase/admin';
import { guardMutation } from '../request-guard';
import { createCouponHandlers, couponRpcError } from './coupons';

export function couponHandlers() {
  return createCouponHandlers({
    user: getCurrentUser, owner: getOwnerUser, guard: guardMutation,
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL, secret: process.env.SUPABASE_SERVICE_ROLE_KEY,
    async rpc(name, args) {
      const { data, error } = await createAdminClient().rpc(name, args);
      if (error || !data) couponRpcError(error);
      return data;
    },
    async list(actor, offset, count) {
      const { data, error } = await createAdminClient().from('boto_credit_coupons')
        .select('id,suffix,amount,max_uses,uses,created_at,expires_at,revoked_at')
        .eq('issuer_id', actor).order('created_at', { ascending: false })
        .order('id', { ascending: false }).range(offset, offset + count - 1);
      if (error || !data) couponRpcError(error);
      return data;
    },
  });
}
