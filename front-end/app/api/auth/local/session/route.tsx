import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  const { nome, nif, nic, dataNascimento } = await req.json();

  if (!nome || !nif || !nic || !dataNascimento) {
    return NextResponse.json({ error: 'missing_fields' }, { status: 400 });
  }

  const birth = new Date(dataNascimento);
  const now = new Date();

  let idade = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) idade--;

  const sessionPayload = {
    provider: 'amagov', // 👈 IMPORTANT: same provider
    citizen: {
      nome,
      nif,
      nic,
      idade,
    },
    expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24h
  };

  const cookieStore = await cookies();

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
