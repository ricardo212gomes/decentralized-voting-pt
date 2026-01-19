'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AmaCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    console.log('[AmaCallbackPage] useEffect iniciado');
    const hash = window.location.hash.substring(1);
    const params = new URLSearchParams(hash);

    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    const expiresIn = params.get('expires_in');
    console.log('[AmaCallbackPage] accessToken:', accessToken);
    

    if (!accessToken) {
      router.replace('/login?error=ama_no_token');
      return;
    }
    console.log('[AmaCallbackPage] Enviando tokens para o backend');
    

    // Enviar tokens para o backend criar sessão
    fetch('/api/auth/ama/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accessToken,
        refreshToken,
        expiresIn,
      }),
    })
      .then((res) => {
        console.log("ok");
        
        if (!res.ok) throw new Error('session_failed');
        router.replace('/dashboard');
      })
      .catch(() => {
        router.replace('/login?error=ama_session_failed');
      });
  }, [router]);

  return <p className="p-6">A autenticar…</p>;
}
