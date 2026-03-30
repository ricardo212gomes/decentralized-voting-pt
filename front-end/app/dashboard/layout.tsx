import { NavBar } from '@/components/NavBar';
import { SessionProvider } from '@/components/SessionProvider';
import { getSession } from '@/lib/session';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session) {
    redirect('/');
  }

  return (
    <SessionProvider session={session}>
      <NavBar />
      {children}
    </SessionProvider>
  );
}
