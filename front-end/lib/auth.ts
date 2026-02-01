import { cookies } from 'next/headers';
import { getServerSession } from 'next-auth';

export type AppSession =
  | {
      provider: 'amagov';
      user: {
        nome?: string;
        nif?: string;
        nic?: string;
        idade?: number | null;
      };
      expiresAt: number;
    }
  | {
      provider: 'google';
      user: {
        name?: string | null;
        email?: string | null;
        image?: string | null;
      };
    }
  | null;

export async function getSession(): Promise<AppSession> {
  /* -------------------------------------------------
     1️⃣ AMA session (cookie-based)
  ------------------------------------------------- */
  const cookieStore = await cookies();
  const amaCookie = cookieStore.get('ama_session');

  if (amaCookie) {
    try {
      const decoded = JSON.parse(
        Buffer.from(amaCookie.value, 'base64').toString()
      );

      if (decoded.expiresAt > Date.now()) {
        return {
          provider: 'amagov',
          user: decoded.citizen,
          expiresAt: decoded.expiresAt,
        };
      }
    } catch {
      // ignore invalid cookie
    }
  }

  return null;
}
