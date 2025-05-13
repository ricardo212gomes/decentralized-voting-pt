'use client';

import { signIn, signOut, useSession } from 'next-auth/react';

export default function LoginButton() {
  const { data: session, status } = useSession();

  if (status === 'loading') return <p>Loading...</p>;

  if (session) {
    return (
      <div>
        <p>Signed in as {session.user?.email}</p>
        <button
          className="border px-4 py-2 rounded bg-red-500 text-white"
          onClick={() => signOut()}
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <button
      className="border px-4 py-2 rounded bg-green-500 text-white"
      onClick={() => signIn('google')}
    >
      Sign in with Google
    </button>
  );
}
