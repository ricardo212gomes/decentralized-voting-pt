import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import type { AmaCitizen, AmaJwtPayload } from '@/lib/session-types';
import { normalizeBirthDate } from '@/lib/age';
import { hashNif } from '@/lib/hash';

const ATTRIBUTE_URL =
  'https://preprod.autenticacao.gov.pt/OAuthResourceServer/Api/AttributeManager';

const AMA_ATTRIBUTES = [
  'http://interop.gov.pt/MDC/Cidadao/NomeProprio',
  'http://interop.gov.pt/MDC/Cidadao/NIF',
  'http://interop.gov.pt/MDC/Cidadao/NIC',
  'http://interop.gov.pt/MDC/Cidadao/DataNascimento',
];

interface AmaAttribute {
  name: string;
  value: string | null;
}

export async function POST(req: Request) {
  let body: { accessToken?: unknown; expiresIn?: unknown };

  try {
    body = (await req.json()) as { accessToken?: unknown; expiresIn?: unknown };
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const accessToken =
    typeof body.accessToken === 'string' ? body.accessToken : null;
  const expiresIn = body.expiresIn;

  if (!accessToken) {
    return NextResponse.json({ error: 'no_token' }, { status: 400 });
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return NextResponse.json(
      { error: 'missing_jwt_secret' },
      { status: 500 }
    );
  }

  const expiresInSeconds = Number(expiresIn);
  if (!Number.isFinite(expiresInSeconds) || expiresInSeconds <= 0) {
    return NextResponse.json(
      { error: 'invalid_expires_in' },
      { status: 400 }
    );
  }

  let citizenPartial: Partial<AmaCitizen> = {};

  try {
    const postRes = await fetch(ATTRIBUTE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: accessToken,
        attributesName: AMA_ATTRIBUTES,
      }),
    });

    if (!postRes.ok) {
      return NextResponse.json({ error: 'ama_post_failed' }, { status: 502 });
    }

    const { token, authenticationContextId } = await postRes.json();

    let attributes: AmaAttribute[] | null = null;

    // AMA resolves the requested attributes asynchronously, so we poll until
    // every requested value is available or the request times out.
    for (let attempt = 1; attempt <= 30; attempt++) {
      const getRes = await fetch(
        `${ATTRIBUTE_URL}?token=${token}&authenticationContextId=${authenticationContextId}`
      );

      if (!getRes.ok) break;

      const data = (await getRes.json()) as AmaAttribute[];
      const allReady = data.every((attribute) => attribute.value !== null);

      if (allReady) {
        attributes = data;
        break;
      }

      await new Promise((r) => setTimeout(r, 1000));
    }

    if (!attributes) {
      return NextResponse.json(
        { error: 'ama_attributes_timeout' },
        { status: 504 }
      );
    }

    const getAttr = (suffix: string) =>
      attributes?.find((a) => a.name.endsWith(suffix))?.value ?? undefined;

    citizenPartial = {
      nome: getAttr('NomeProprio'),
      nif: getAttr('NIF'),
      nic: getAttr('NIC'),
      dataNascimento: getAttr('DataNascimento'),
    };
  } catch {
    return NextResponse.json({ error: 'ama_internal_error' }, { status: 500 });
  }

  // Promote to AmaCitizen only after validation
  if (
    !citizenPartial.nome ||
    !citizenPartial.nif ||
    !citizenPartial.nic ||
    !citizenPartial.dataNascimento
  ) {
    return NextResponse.json(
      { error: 'invalid_citizen_data' },
      { status: 400 }
    );
  }

  const normalizedBirthDate = normalizeBirthDate(citizenPartial.dataNascimento);
  if (!normalizedBirthDate) {
    return NextResponse.json(
      { error: 'invalid_birthdate' },
      { status: 400 }
    );
  }

  const citizen: AmaCitizen = {
    nome: citizenPartial.nome,
    nif: citizenPartial.nif,
    nic: citizenPartial.nic,
    dataNascimento: normalizedBirthDate,
  };

  /* ------------------------------------------------------------
     Create the typed JWT
  ------------------------------------------------------------- */

  const token = jwt.sign(
    {
      provider: 'amagov',
      ...citizen,
      nifHash: hashNif(citizen.nif),
    } satisfies Omit<AmaJwtPayload, 'iat' | 'exp'>,
    jwtSecret,
    {
      expiresIn: expiresInSeconds, // use the expiresIn value returned by AMA
    }
  );

  const cookieStore = await cookies();

  cookieStore.set({
    name: 'ama_session',
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: expiresInSeconds,
  });

  return NextResponse.json({ ok: true });
}
