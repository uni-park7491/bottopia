import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '../../lib/auth';
import CreditWallet from './CreditWallet';
import './credits.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '내 크레딧 · BOTTOPIA', robots: { index: false, follow: false } };

export default async function CreditsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=%2Fcredits&lang=ko');
  return <CreditWallet key={user.id} userId={user.id} />;
}
