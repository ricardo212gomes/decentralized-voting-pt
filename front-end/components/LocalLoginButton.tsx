'use client';

import { useState } from 'react';
import LocalLoginModal from './LocalLoginModal';
import { redirect } from 'next/navigation';
import { useSession } from 'next-auth/react';

export default function LocalLoginButton() {
  const { data: session, status } = useSession();
  const [open, setOpen] = useState(false);

  if (status === 'loading') {
    return <p className="text-gray-600">A carregar…</p>;
  }

  if (session) redirect('/dashboard');

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="mt-6 px-6 py-3 rounded-lg bg-green-700 hover:bg-green-800 text-white text-lg font-semibold transition shadow-lg cursor-pointer"
      >
        Entrar (Local)
      </button>

      {open && <LocalLoginModal onClose={() => setOpen(false)} />}
    </>
  );
}
