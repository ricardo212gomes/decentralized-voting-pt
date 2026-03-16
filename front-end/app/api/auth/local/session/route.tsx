import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import type { AmaCitizen, AmaJwtPayload } from '@/lib/session-types';
import { normalizeBirthDate } from '@/lib/age';
import { hashNif } from '@/lib/hash';

export async function POST(req: Request) {
  const body = (await req.json()) as Partial<AmaCitizen>;

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return NextResponse.json(
      { error: 'missing_jwt_secret' },
      { status: 500 }
    );
  }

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

  const normalizedBirthDate = normalizeBirthDate(body.dataNascimento);
  if (!normalizedBirthDate) {
    return NextResponse.json(
      { error: 'invalid_birthdate' },
      { status: 400 }
    );
  }

  // 🔒 Promote para tipo forte
  const citizen: AmaCitizen = {
    nome: body.nome,
    nif: body.nif,
    nic: body.nic,
    dataNascimento: normalizedBirthDate,
  };

  /* ------------------------------------------------------------
     Criar JWT tipado corretamente
  ------------------------------------------------------------- */

  const token = jwt.sign(
    {
      provider: 'amagov',
      ...citizen,
      nifHash: hashNif(citizen.nif),
    } satisfies Omit<AmaJwtPayload, 'iat' | 'exp'>,
    jwtSecret,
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
