import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import WorkDetail from './WorkDetail';
import { createAdminClient } from '../../../lib/supabase/admin';
import { isSupabaseConfigured } from '../../../lib/supabase/config';
import { publicWorkExists } from '../../../lib/public-page-existence';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Project · BOTTOPIA',
  description: 'BOTTOPIA 작품과 제작 프롬프트를 함께 살펴보세요.',
};

export default async function WorkPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const exists = await publicWorkExists(id, {
    configured: isSupabaseConfigured && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY), admin: createAdminClient,
  });
  if (exists === false) notFound();
  return <WorkDetail id={id} key={id} />;
}
