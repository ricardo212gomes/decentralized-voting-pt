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