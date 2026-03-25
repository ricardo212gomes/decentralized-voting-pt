import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

import type { AmaJwtPayload, AppSession } from './session-types';
import { hashNif } from './hash';

export async function getSession(): Promise<AppSession> {
  const cookieStore = await cookies();
  const token = cookieStore.get('ama_session')?.value;

  if (!token) return null;

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) return null;

  try {
    const decoded = jwt.verify(
      token,
      jwtSecret
    ) as AmaJwtPayload;

    const nifHash = decoded.nifHash ?? hashNif(decoded.nif);

    return {
      provider: 'amagov',
      user: {
        nome: decoded.nome,
        nif: decoded.nif,
        nic: decoded.nic,
        dataNascimento: decoded.dataNascimento,
        nifHash,
      },
    };
  } catch {
    return null;
  }
}

export async function requireSession() {
  const session = await getSession();

  if (!session) {
    throw new Error('UNAUTHORIZED');
  }

  return session;
}

export async function requireSessionOrResponse() {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  return session;
}
