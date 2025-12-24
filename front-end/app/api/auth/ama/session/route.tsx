import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  const { accessToken, refreshToken, expiresIn } = await req.json();

  if (!accessToken) {
    return NextResponse.json({ error: 'no_token' }, { status: 400 });
  }

  // 🔒 Aqui podes (opcional):
  // - validar token
  // - chamar endpoint de userinfo da AMA
  // - extrair NIF / NIC / Nome

  const sessionPayload = {
    provider: 'amagov',
    accessToken,
    refreshToken,
    expiresAt: Date.now() + Number(expiresIn) * 1000,
  };

  const cookieStore = await cookies(); // ✅ IMPORTANTE

  cookieStore.set({
    name: 'ama_session',
    value: Buffer.from(JSON.stringify(sessionPayload)).toString('base64'),
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
  });

  return NextResponse.json({ ok: true });
}
