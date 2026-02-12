import { NavBar } from '@/components/NavBar';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Vote from './page';

export const dynamic = 'force-dynamic';

export default async function VoteLayout() {
  const session = await getSession();

  if (!session) {
    redirect('/');
  }

  return (
    <>
      <NavBar session={session} />
      <Vote session={session} />
    </>
  );
}
