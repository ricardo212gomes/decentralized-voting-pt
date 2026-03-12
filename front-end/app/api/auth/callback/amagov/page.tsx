'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AmaCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    const run = async () => {
      const hash = window.location.hash.slice(1);
      const params = new URLSearchParams(hash);

      const accessToken = params.get('access_token');
      const refreshToken = params.get('refresh_token');
      const expiresIn = params.get('expires_in');

      if (hash) {
        window.history.replaceState(null, '', window.location.pathname);
      }

      if (!accessToken) {
        router.replace('/login?error=ama_no_token');
        return;
      }

      try {
        const res = await fetch('/api/auth/ama/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            accessToken,
            refreshToken,
            expiresIn,
          }),
        });

        if (!res.ok) throw new Error('session_failed');

        router.replace('/dashboard');
      } catch {
        router.replace('/login?error=ama_session_failed');
      }
    };

    void run();
  }, [router]);

  return <p className="p-6">A autenticar…</p>;
}
