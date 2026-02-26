import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import type { AmaCitizen, AmaJwtPayload } from '@/lib/auth.ts';

export async function POST(req: Request) {
  const body = (await req.json()) as Partial<AmaCitizen>;

  // 🔎 Validação estrutural
  if (
    !body.nome ||
    !body.nif ||
    !body.nic ||
    !body.dataNascimento
  ) {
    return NextResponse.json(
      { error: 'missing_fields' },
      { status: 400 }
    );
  }

  // 🔒 Promote para tipo forte
  const citizen: AmaCitizen = {
    nome: body.nome,
    nif: body.nif,
    nic: body.nic,
    dataNascimento: body.dataNascimento,
  };

  /* ------------------------------------------------------------
     Criar JWT tipado corretamente
  ------------------------------------------------------------- */

  const token = jwt.sign(
    {
      provider: 'amagov',
      ...citizen,
    } satisfies Omit<AmaJwtPayload, 'iat' | 'exp'>,
    process.env.JWT_SECRET!,
    { expiresIn: '24h' }
  );

  const cookieStore = await cookies();

  cookieStore.set({
    name: 'ama_session',
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });

  return NextResponse.json({ ok: true });
}