'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { AppSession } from '@/lib/auth';

export function NavBar({ session }: { session: AppSession }) {
  const pathname = usePathname();
  const router = useRouter();

  const linkStyle = (path: string) =>
    `px-4 py-2 rounded hover:bg-[#2C5142] transition ${
      pathname === path ? 'font-semibold text-yellow-300' : 'text-gray-200'
    }`;

  const userLabel =
    session?.provider === 'amagov'
      ? session.user.nome ?? 'Cidadão'
      : session?.user.name ?? session?.user.email ?? 'Utilizador';

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/');
  }

  return (
    <nav className="w-full flex justify-between items-center px-6 py-4 bg-[#1B3A2F] text-white shadow-md">
      <div className="flex items-center gap-6">
        <span className="text-lg font-bold text-yellow-400">
          Voto Livre
        </span>

        <Link href="/dashboard" className={linkStyle('/dashboard')}>
          Painel
        </Link>

        <Link href="/vote" className={linkStyle('/vote')}>
          Votar
        </Link>
      </div>

      <div className="flex items-center gap-4">
        <div className="text-sm text-gray-200 text-right">
          <div className="font-medium">{userLabel}</div>
          <div className="text-xs text-gray-400">
            Identidade verificada
          </div>
        </div>

        <button
          onClick={logout}
          className="px-4 py-2 rounded hover:bg-red-500 transition text-red-300 hover:text-white cursor-pointer"
        >
          Sair
        </button>
      </div>
    </nav>
  );
}
