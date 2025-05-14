'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';

export function NavBar() {
  const pathname = usePathname();

  const linkStyle = (path: string) =>
    `px-4 py-2 rounded hover:bg-gray-100 ${
      pathname === path ? 'font-semibold text-blue-600' : 'text-gray-700'
    }`;

  return (
    <nav className="w-full flex justify-between items-center px-6 py-4 bg-gray-800 text-white">
      <div className="flex gap-4">
        <Link
          href="/dashboard"
          className={linkStyle('/dashboard')}
        >
          Dashboard
        </Link>
        <Link
          href="/candide"
          className={linkStyle('/candide')}
        >
          Vote
        </Link>
      </div>
      <button
        onClick={() => signOut()}
        className="text-sm text-red-500 hover:underline"
      >
        Logout
      </button>
    </nav>
  );
}
