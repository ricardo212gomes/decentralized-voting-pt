import { NavBar } from '@/components/NavBar';
import { getSession } from '@/lib/session';
import Vote from './page';

export const dynamic = 'force-dynamic';

export default async function VoteLayout() {
  const session = await getSession();

  return (
    <>
      <NavBar session={session} />
      <Vote session={session} />
    </>
  );
}
