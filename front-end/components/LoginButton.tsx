'use client';

import { signIn, useSession } from 'next-auth/react';
import { redirect } from 'next/navigation';

export default function LoginButton() {
  const { data: session, status } = useSession();

  if (status === 'loading') return <p>A carregar...</p>;
  if (session) redirect('/dashboard');

  return (
    <div className="flex flex-col gap-4">
      <button
        onClick={() => signIn('google')}
        className="px-6 py-3 rounded-lg bg-green-700 text-white"
      >
        Entrar com Google
      </button>

      <button
        onClick={() => signIn('amagov')}
        className="px-6 py-3 rounded-lg bg-blue-700 text-white"
      >
        Entrar com Autenticação.gov
      </button>
    </div>
  );
}
