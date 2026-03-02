import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

export interface AmaCitizen {
  nome: string;
  nif: string;
  nic: string;
  dataNascimento: string;
}

export interface AmaJwtPayload extends AmaCitizen {
  provider: 'amagov';
  iat: number;
  exp: number;
}

export type AppSession =
  | {
      provider: 'amagov';
      user: AmaCitizen;
    }
  | null;

  
export async function getSession(): Promise<AppSession> {
  const cookieStore = await cookies();
  const token = cookieStore.get('ama_session')?.value;

  if (!token) return null;

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET!
    ) as AmaJwtPayload;

    return {
      provider: 'amagov',
      user: {
        nome: decoded.nome,
        nif: decoded.nif,
        nic: decoded.nic,
        dataNascimento: decoded.dataNascimento,
      },
    };
  } catch {
    // token inválido ou expirado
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

export function isAdult(birthDate: Date): boolean {
   const today = new Date();

    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    return age < 18;
}