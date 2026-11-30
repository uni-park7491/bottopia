import { CreditError } from './types.ts';

// A new Auth account may open its wallet before ever visiting the profile editor.
// Ensure that account's profile exists before exposing a grantable member ID.
export async function resolveCreditMember<T extends {id:string}>(getUser:()=>Promise<T|null>,ensure:(user:T)=>Promise<boolean>):Promise<T|null>{
  const user=await getUser();
  if(!user)return null;
  if(!await ensure(user))throw new CreditError('member_unavailable',503,'회원 지갑을 준비하지 못했습니다. 잠시 후 다시 확인해주세요.');
  return user;
}
