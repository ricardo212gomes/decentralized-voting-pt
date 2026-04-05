import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import type { AmaCitizen, AmaJwtPayload } from '@/lib/session-types';
import { normalizeBirthDate } from '@/lib/age';
import { hashNif } from '@/lib/hash';
import {
  AMA_ATTRIBUTE_URIS,
  AMA_REQUESTED_ATTRIBUTE_URIS,
} from '@/lib/ama';

const ATTRIBUTE_URL =
  'https://preprod.autenticacao.gov.pt/OAuthResourceServer/Api/AttributeManager';

interface AmaAttribute {
  name: string;
  value: string | null;
  [key: string]: unknown;
}

function logAmaDebug(message: string, payload?: unknown) {
  if (payload === undefined) {
    console.info(`[AMA] ${message}`);
    return;
  }

  console.info(`[AMA] ${message}`, payload);
}

function redactToken(value: string) {
  if (value.length <= 12) {
    return `${value.slice(0, 4)}...`;
  }

  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function getAttributeValue(attributes: AmaAttribute[], attributeUri: string) {
  const suffix = attributeUri.split('/').at(-1);
  const rawValue = attributes.find((attribute) => {
    if (attribute.name === attributeUri) {
      return true;
    }

    return suffix ? attribute.name.endsWith(suffix) : false;
  })?.value;

  if (typeof rawValue !== 'string') {
    return undefined;
  }

  const trimmed = rawValue.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function hasRequiredAttributes(attributes: AmaAttribute[]) {
  return (
    !!getAttributeValue(attributes, AMA_ATTRIBUTE_URIS.nome) &&
    !!getAttributeValue(attributes, AMA_ATTRIBUTE_URIS.nif) &&
    !!getAttributeValue(attributes, AMA_ATTRIBUTE_URIS.nic) &&
    !!getAttributeValue(attributes, AMA_ATTRIBUTE_URIS.dataNascimento)
  );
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
    logAmaDebug('Starting AMA session resolution', {
      requestedAttributes: AMA_REQUESTED_ATTRIBUTE_URIS,
      expiresInSeconds,
      accessToken: redactToken(accessToken),
    });

    const postRes = await fetch(ATTRIBUTE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: accessToken,
        attributesName: AMA_REQUESTED_ATTRIBUTE_URIS,
      }),
    });

    if (!postRes.ok) {
      const errorBody = await postRes.text();

      logAmaDebug('AMA attribute POST failed', {
        status: postRes.status,
        statusText: postRes.statusText,
        body: errorBody,
      });

      return NextResponse.json({ error: 'ama_post_failed' }, { status: 502 });
    }

    const postData = (await postRes.json()) as {
      token?: unknown;
      authenticationContextId?: unknown;
      [key: string]: unknown;
    };
    const token =
      typeof postData.token === 'string' ? postData.token : null;
    const authenticationContextId =
      typeof postData.authenticationContextId === 'string'
        ? postData.authenticationContextId
        : null;

    logAmaDebug('AMA attribute POST response', {
      ...postData,
      token: token ? redactToken(token) : null,
    });

    if (!token || !authenticationContextId) {
      return NextResponse.json(
        { error: 'ama_invalid_post_response' },
        { status: 502 }
      );
    }

    let attributes: AmaAttribute[] | null = null;
    let latestAttributes: AmaAttribute[] = [];

    // AMA resolves the requested attributes asynchronously, so we poll until
    // all requested values are available or the request times out. If optional
    // address fields stay unresolved, we still accept the response once the
    // mandatory citizen attributes are present.
    for (let attempt = 1; attempt <= 30; attempt++) {
      const pollUrl = new URL(ATTRIBUTE_URL);
      pollUrl.searchParams.set('token', token);
      pollUrl.searchParams.set(
        'authenticationContextId',
        authenticationContextId
      );

      const getRes = await fetch(pollUrl.toString());

      if (!getRes.ok) {
        const errorBody = await getRes.text();

        logAmaDebug('AMA attribute poll failed', {
          attempt,
          status: getRes.status,
          statusText: getRes.statusText,
          body: errorBody,
        });
        break;
      }

      const rawData = await getRes.json();

      if (!Array.isArray(rawData)) {
        logAmaDebug('AMA attribute poll returned a non-array payload', {
          attempt,
          payload: rawData,
        });
        break;
      }

      const data = rawData as AmaAttribute[];
      latestAttributes = data;
      const allReady = data.every((attribute) => attribute.value !== null);

      logAmaDebug('AMA attribute poll response', {
        attempt,
        allReady,
        requiredReady: hasRequiredAttributes(latestAttributes),
        attributes: latestAttributes,
      });

      if (allReady) {
        attributes = latestAttributes;
        break;
      }

      await new Promise((r) => setTimeout(r, 1000));
    }

    if (!attributes) {
      if (hasRequiredAttributes(latestAttributes)) {
        logAmaDebug(
          'AMA optional address attributes did not fully resolve before timeout; using partial payload',
          latestAttributes
        );
        attributes = latestAttributes;
      }
    }

    if (!attributes) {
      logAmaDebug('AMA attributes timeout without required attributes', {
        latestAttributes,
      });
      return NextResponse.json(
        { error: 'ama_attributes_timeout' },
        { status: 504 }
      );
    }

    const getAttr = (attributeUri: string) =>
      getAttributeValue(attributes, attributeUri);

    citizenPartial = {
      nome: getAttr(AMA_ATTRIBUTE_URIS.nome),
      nif: getAttr(AMA_ATTRIBUTE_URIS.nif),
      nic: getAttr(AMA_ATTRIBUTE_URIS.nic),
      dataNascimento: getAttr(AMA_ATTRIBUTE_URIS.dataNascimento),
      morada: getAttr(AMA_ATTRIBUTE_URIS.morada),
      distrito: getAttr(AMA_ATTRIBUTE_URIS.distrito),
      concelho: getAttr(AMA_ATTRIBUTE_URIS.concelho),
      freguesia: getAttr(AMA_ATTRIBUTE_URIS.freguesia),
      abrTipoDeVia: getAttr(AMA_ATTRIBUTE_URIS.abrTipoDeVia),
      tipoDeVia: getAttr(AMA_ATTRIBUTE_URIS.tipoDeVia),
      designacaoDaVia: getAttr(AMA_ATTRIBUTE_URIS.designacaoDaVia),
      abrTipoEdificio: getAttr(AMA_ATTRIBUTE_URIS.abrTipoEdificio),
      tipoEdificio: getAttr(AMA_ATTRIBUTE_URIS.tipoEdificio),
      numeroPorta: getAttr(AMA_ATTRIBUTE_URIS.numeroPorta),
      andar: getAttr(AMA_ATTRIBUTE_URIS.andar),
      lado: getAttr(AMA_ATTRIBUTE_URIS.lado),
      lugar: getAttr(AMA_ATTRIBUTE_URIS.lugar),
      localidade: getAttr(AMA_ATTRIBUTE_URIS.localidade),
      codigoPostal4: getAttr(AMA_ATTRIBUTE_URIS.codigoPostal4),
      codigoPostal3: getAttr(AMA_ATTRIBUTE_URIS.codigoPostal3),
      localidadePostal: getAttr(AMA_ATTRIBUTE_URIS.localidadePostal),
    };

    logAmaDebug('Mapped citizen payload from AMA', citizenPartial);
  } catch (error) {
    logAmaDebug('AMA session resolution threw unexpectedly', error);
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
    morada: citizenPartial.morada,
    distrito: citizenPartial.distrito,
    concelho: citizenPartial.concelho,
    freguesia: citizenPartial.freguesia,
    abrTipoDeVia: citizenPartial.abrTipoDeVia,
    tipoDeVia: citizenPartial.tipoDeVia,
    designacaoDaVia: citizenPartial.designacaoDaVia,
    abrTipoEdificio: citizenPartial.abrTipoEdificio,
    tipoEdificio: citizenPartial.tipoEdificio,
    numeroPorta: citizenPartial.numeroPorta,
    andar: citizenPartial.andar,
    lado: citizenPartial.lado,
    lugar: citizenPartial.lugar,
    localidade: citizenPartial.localidade,
    codigoPostal4: citizenPartial.codigoPostal4,
    codigoPostal3: citizenPartial.codigoPostal3,
    localidadePostal: citizenPartial.localidadePostal,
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

  logAmaDebug('AMA session cookie issued', {
    nif: citizen.nif,
    nic: citizen.nic,
    hasAddressData: Object.entries(citizen).some(([key, value]) =>
      key !== 'nome' &&
      key !== 'nif' &&
      key !== 'nic' &&
      key !== 'dataNascimento' &&
      typeof value === 'string' &&
      value.length > 0
    ),
  });

  return NextResponse.json({ ok: true });
}
