import { createServerSupabaseClient } from '../../../../lib/supabase/server';
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from '../../../../lib/supabase/config';
import { authProviders } from '../../../../lib/auth-providers';
import { callbackOrigin, safeReturnPath } from '../../../../lib/auth-policy';
import { readJsonObject, sameSiteMutation } from '../../../../lib/request-policy';
import { guardMutation } from '../../../../lib/request-guard';

export const dynamic = 'force-dynamic';
const json = (body: object, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
const unavailable = () => json({ error: '인증 서비스에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.' }, 503);
async function options() {
  const enabled = (id: string) => authProviders.some(p => p.id === id && p.enabled);
  let settings;
  if (isSupabaseConfigured) {
    try {
      const res = await fetch(new URL('/auth/v1/settings', supabaseUrl), {
        headers: { apikey: supabaseAnonKey }, next: { revalidate: 120 }, signal: AbortSignal.timeout(3500)
      });
      if (res.ok) settings = await res.json();
    } catch { /* Keep the previously configured social sign-in paths available. */ }
  }
  const ext = settings?.external;
  return {
    google: isSupabaseConfigured && (ext?.google ?? enabled('google')) === true,
    kakao: isSupabaseConfigured && (ext?.kakao ?? enabled('kakao')) === true,
    naver: isSupabaseConfigured && enabled('naver'),
    apple: ext?.apple === true, email: ext?.email === true,
    signup: ext?.email === true && settings?.disable_signup === false,
  };
}
export async function GET() { return json(await options()); }

export async function POST(request: Request) {
  if (!sameSiteMutation(request, process.env.NEXT_PUBLIC_SITE_URL)) return json({ error: '요청 출처를 확인해 주세요.' }, 403);
  if (!isSupabaseConfigured) return unavailable();
  const data = await readJsonObject(request, 4096);
  if (!data || typeof data.action !== 'string') return json({ error: '요청을 확인해 주세요.' }, 400);
  try {
    const supabase = await createServerSupabaseClient();
    if (data.action === 'logout') {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      return error ? unavailable() : json({ ok: true });
    }
    const origin = callbackOrigin(request.url, request.headers.get('host'), process.env.NEXT_PUBLIC_SITE_URL, process.env.NODE_ENV === 'production');
    if (!origin) return unavailable();
    const next = safeReturnPath(typeof data.next === 'string' ? data.next : '/');
    const redirect = new URL('/auth/callback', origin);
    redirect.searchParams.set('next', next);
    const flags = await options();
    if (data.action === 'oauth') {
      const id = data.provider;
      if (!(id === 'google' || id === 'apple' || id === 'kakao' || id === 'naver') || !flags[id]) return unavailable();
      const { data: result, error } = await supabase.auth.signInWithOAuth({
        provider: id === 'naver' ? 'custom:naver' : id,
        options: { redirectTo: redirect.href, skipBrowserRedirect: true, ...(id === 'google' ? { queryParams: { prompt: 'select_account' } } : {}) }
      });
      if (error || !result.url || new URL(result.url).origin !== new URL(supabaseUrl).origin) return unavailable();
      return json({ redirect: result.url });
    }
    if (!flags.email || !(data.action === 'login' || data.action === 'signup') || (data.action === 'signup' && !flags.signup)) return unavailable();
    if (typeof data.email !== 'string' || typeof data.password !== 'string' || data.email.length > 320 || !data.password || data.password.length > 512 ||
      (data.action === 'signup' && data.password.length < 8)) return json({ error: '이메일과 비밀번호를 확인해 주세요.' }, 400);
    const denied = await guardMutation(request, 'member-' + data.action, data.action === 'signup' ? 8 : 30);
    if (denied) return denied;
    const credentials = { email: data.email.trim(), password: data.password };
    const response = data.action === 'signup'
      ? await supabase.auth.signUp({ ...credentials, options: { emailRedirectTo: redirect.href } })
      : await supabase.auth.signInWithPassword(credentials);
    if (response.error) return json({ error: data.action === 'signup' ? '가입을 완료하지 못했습니다. 입력 내용이나 기존 가입 방식을 확인해 주세요.' : '이메일, 비밀번호 또는 가입 시 인증한 로그인 방식을 확인해 주세요.' }, 400);
    return json({ signedIn: Boolean(response.data.session) });
  } catch { return unavailable(); }
}
