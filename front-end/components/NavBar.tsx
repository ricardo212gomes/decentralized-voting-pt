'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';

export function NavBar() {
  const pathname = usePathname();

  const linkStyle = (path: string) =>
    `px-4 py-2 rounded hover:bg-[#2C5142] transition ${
      pathname === path ? 'font-semibold text-yellow-300' : 'text-gray-200'
    }`;

  return (
    <nav className="w-full flex justify-between items-center px-6 py-4 bg-[#1B3A2F] text-white shadow-md">
      <div className="flex items-center gap-6">
        <span className="text-lg font-bold text-yellow-400">🇵🇹 Voto Livre</span>
        <Link href="/dashboard" className={linkStyle('/dashboard')}>
          Painel
        </Link>
        <Link href="/vote" className={linkStyle('/vote')}>
          Votar
        </Link>
      </div>
      <button
        onClick={() => signOut({ callbackUrl: '/' })}
        className="px-4 py-2 rounded hover:bg-red-500 transition text-red-300 hover:text-white cursor-pointer"
      >
        Sair
      </button>
    </nav>
  );
}
