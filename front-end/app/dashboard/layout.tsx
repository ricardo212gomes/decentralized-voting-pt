import { NavBar } from '@/components/NavBar';
import { SessionProvider } from '@/components/SessionProvider';
import { getSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  return (
    <SessionProvider session={session}>
      <NavBar/>
      {children}
    </SessionProvider>
  );
}
