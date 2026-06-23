'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AmaCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    const run = async () => {
      const hash = window.location.hash.slice(1);
      const params = new URLSearchParams(hash);

      if (hash) {
        window.history.replaceState(null, '', window.location.pathname);
      }

      const error = params.get('error');
      if (error) {
        router.replace(`/?error=ama_${error}`);
        return;
      }

      const accessToken = params.get('access_token');
      const expiresIn = params.get('expires_in');
      const returnedState = params.get('state');

      const expectedState = sessionStorage.getItem('ama_oauth_state');
      sessionStorage.removeItem('ama_oauth_state');

      if (!expectedState || returnedState !== expectedState) {
        router.replace('/?error=ama_state_mismatch');
        return;
      }

      if (!accessToken) {
        router.replace('/?error=ama_no_token');
        return;
      }

      try {
        const res = await fetch('/api/auth/ama/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            accessToken,
            expiresIn,
          }),
        });

        if (!res.ok) throw new Error('session_failed');

        router.replace('/dashboard');
      } catch {
        router.replace('/?error=ama_session_failed');
      }
    };

    void run();
  }, [router]);

  return <p className="p-6">A autenticar…</p>;
}
