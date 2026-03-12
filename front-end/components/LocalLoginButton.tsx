'use client';

import { useState } from 'react';
import LocalLoginModal from './LocalLoginModal';

export default function LocalLoginButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-6 px-6 py-3 rounded-lg bg-green-700 hover:bg-green-800 text-white text-lg font-semibold transition shadow-lg cursor-pointer"
      >
        Entrar (Local)
      </button>

      {open && <LocalLoginModal onClose={() => setOpen(false)} />}
    </>
  );
}
