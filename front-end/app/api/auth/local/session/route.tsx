import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

interface AmaJwtPayload {
  provider: 'amagov';
  nif: string;
  nic: string;
  nome: string;
  dataNascimento: string;
}

export async function POST(req: Request) {
  const { nome, nif, nic, dataNascimento } = await req.json();

  if (!nome || !nif || !nic || !dataNascimento) {
    return NextResponse.json({ error: 'missing_fields' }, { status: 400 });
  }

  // 🔐 Criar JWT assinado
  const token = jwt.sign(
    {
      provider: 'amagov',
      nif,
      nic,
      nome,
      dataNascimento,
    } satisfies AmaJwtPayload,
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

  return NextResponse.json({
    ok: true,
  });
}