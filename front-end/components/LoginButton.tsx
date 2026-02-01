'use client';

import { signIn, useSession } from 'next-auth/react';
import { redirect } from 'next/navigation';

export default function LoginButton() {
  const { data: session, status } = useSession();

  if (status === 'loading') return <p className="text-gray-600">A carregar...</p>;
  if (session) redirect('/dashboard');

  return (
    <button
      onClick={() => signIn('google')}
      className="mt-6 px-6 py-3 rounded-lg bg-green-700 hover:bg-green-800 text-white text-lg font-semibold transition shadow-lg cursor-pointer"
    >
      Entrar com Google
    </button>
  );
}
