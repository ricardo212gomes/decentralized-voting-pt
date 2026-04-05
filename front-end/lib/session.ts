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
        morada: decoded.morada,
        distrito: decoded.distrito,
        concelho: decoded.concelho,
        freguesia: decoded.freguesia,
        abrTipoDeVia: decoded.abrTipoDeVia,
        tipoDeVia: decoded.tipoDeVia,
        designacaoDaVia: decoded.designacaoDaVia,
        abrTipoEdificio: decoded.abrTipoEdificio,
        tipoEdificio: decoded.tipoEdificio,
        numeroPorta: decoded.numeroPorta,
        andar: decoded.andar,
        lado: decoded.lado,
        lugar: decoded.lugar,
        localidade: decoded.localidade,
        codigoPostal4: decoded.codigoPostal4,
        codigoPostal3: decoded.codigoPostal3,
        localidadePostal: decoded.localidadePostal,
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
