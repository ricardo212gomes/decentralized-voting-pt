import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

export type AppSession =
  | {
      provider: 'amagov';
      user: {
        nome: string;
        nif: string;
        nic: string;
        dataNascimento: string;
      };
    }
  | null;

interface AmaJwtPayload {
  provider: 'amagov';
  nome: string;
  nif: string;
  nic: string;
  dataNascimento: string;
  iat: number;
  exp: number;
}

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