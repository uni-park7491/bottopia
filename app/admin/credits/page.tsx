import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser, getOwnerUser } from '../../../lib/auth';
import AdminCredits from './AdminCredits';
import '../../credits/credits.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '크레딧 지급 관리 · BOTTOPIA', robots: { index: false, follow: false } };

export default async function AdminCreditsPage() {
  const owner = await getOwnerUser();
  if (!owner) {
    if (!await getCurrentUser()) redirect('/login?next=%2Fadmin%2Fcredits&lang=ko');
    notFound();
  }
  return <AdminCredits key={owner.id} actorId={owner.id} />;
}
