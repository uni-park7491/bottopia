import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser, getOwnerUser } from '../../../lib/auth';
import { kstDay } from '../../../lib/settlement/model';
import Settlement from './Settlement';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '운영 정산 · BOTTOPIA', robots: { index: false, follow: false } };

export default async function SettlementPage() {
  const owner = await getOwnerUser();
  if (!owner) {
    if (!await getCurrentUser()) redirect('/login?next=%2Fadmin%2Fsettlement&lang=ko');
    notFound();
  }
  return <Settlement key={owner.id} today={kstDay()} />;
}
