import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CreatorProfile from './CreatorProfile';
import { createAdminClient } from '../../../lib/supabase/admin';
import { isSupabaseConfigured } from '../../../lib/supabase/config';
import { publicCreatorExists } from '../../../lib/public-page-existence';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Creator · BOTTOPIA',
  description: 'BOTTOPIA 창작자의 작품과 외부 채널을 확인하세요. 프롬프트 열람·복사는 로그인 후 이용할 수 있습니다.',
};

export default async function CreatorPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const exists = await publicCreatorExists(handle, {
    configured: isSupabaseConfigured && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY), admin: createAdminClient,
  });
  if (exists === false) notFound();
  return <CreatorProfile handle={handle} key={handle} />;
}

