import { NavBar } from '@/components/NavBar';
import { getSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  return (
    <>
      <NavBar session={session} />
      {children}
    </>
  );
}
