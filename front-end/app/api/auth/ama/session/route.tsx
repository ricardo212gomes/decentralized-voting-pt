import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

type AmaCitizenData = {
  nome?: string;
  nif?: string;
  nic?: string;
  dataNascimento?: string;
};

const ATTRIBUTE_URL =
  'https://preprod.autenticacao.gov.pt/OAuthResourceServer/Api/AttributeManager';

const AMA_ATTRIBUTES = [
  'http://interop.gov.pt/MDC/Cidadao/NomeProprio',
  'http://interop.gov.pt/MDC/Cidadao/NIF',
  'http://interop.gov.pt/MDC/Cidadao/NIC',
  'http://interop.gov.pt/MDC/Cidadao/DataNascimento',
  // 'http://interop.gov.pt/MDC/Cidadao/Distrito',
  // 'http://interop.gov.pt/MDC/Cidadao/Concelho',
  // 'http://interop.gov.pt/MDC/Cidadao/Freguesia',
];

export async function POST(req: Request) {
  const { accessToken, refreshToken, expiresIn } = await req.json();

  console.log('[AMA] Tokens recebidos:', { accessToken, refreshToken, expiresIn });

  if (!accessToken) {
    return NextResponse.json({ error: 'no_token' }, { status: 400 });
  }

  let citizen: AmaCitizenData = {};

  try {
    /* ------------------------------------------------------------------
       1️⃣ POST — registar pedido de atributos
    ------------------------------------------------------------------ */
    console.log('[AMA] POST AttributeManager');

    const postRes = await fetch(ATTRIBUTE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: accessToken,
        attributesName: AMA_ATTRIBUTES,
      }),
    });

    if (!postRes.ok) {
      console.error('[AMA] POST failed:', postRes.status);
      return NextResponse.json({ error: 'ama_post_failed' }, { status: 502 });
    }

    const { token, authenticationContextId } = await postRes.json();

    console.log('[AMA] Context criado:', {
      token,
      authenticationContextId,
    });

    /* ------------------------------------------------------------------
       2️⃣ GET — polling até atributos disponíveis
    ------------------------------------------------------------------ */
    let attributes: Array<{ name: string; value: string | null }> | null = null;

    for (let attempt = 1; attempt <= 30; attempt++) {
      console.log(`[AMA] GET attempt ${attempt}`);

      const getRes = await fetch(
        `${ATTRIBUTE_URL}?token=${token}&authenticationContextId=${authenticationContextId}`
      );

      if (!getRes.ok) {
        console.error('[AMA] GET failed:', getRes.status);
        break;
      }

      const data = await getRes.json();

      const allReady = data.every((a: any) => a.value !== null);

      if (allReady) {
        attributes = data;
        break;
      }

      // respeitar limite da AMA (1 req / segundo)
      await new Promise((r) => setTimeout(r, 1000));
    }

    if (!attributes) {
      console.warn('[AMA] Atributos incompletos ou indisponíveis');
      return NextResponse.json(
        { error: 'ama_attributes_timeout' },
        { status: 504 }
      );
    }

    console.log('[AMA] Atributos finais:', attributes);

    /* ------------------------------------------------------------------
       3️⃣ Mapear atributos
    ------------------------------------------------------------------ */
    const getAttr = (suffix: string) =>
      attributes?.find((a) => a.name.endsWith(suffix))?.value ?? undefined;

    citizen = {
      nome: getAttr('NomeProprio'),
      nif: getAttr('NIF'),
      nic: getAttr('NIC'),
      dataNascimento: getAttr('DataNascimento'),
    };
  } catch (err) {
    console.error('[AMA] Erro geral:', err);
    return NextResponse.json({ error: 'ama_internal_error' }, { status: 500 });
  }

  console.log('[AMA] Citizen:', citizen);

  /* ------------------------------------------------------------------
     4️⃣ Calcular idade (opcional)
  ------------------------------------------------------------------ */
  let idade: number | null = null;

  if (citizen.dataNascimento) {
    const birth = new Date(citizen.dataNascimento);
    const now = new Date();

    idade = now.getFullYear() - birth.getFullYear();
    const m = now.getMonth() - birth.getMonth();

    if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
      idade--;
    }
  }

  /* ------------------------------------------------------------------
     5️⃣ Criar sessão
  ------------------------------------------------------------------ */
  const sessionPayload = {
    provider: 'amagov',
    citizen: {
      nome: citizen.nome,
      nif: citizen.nif,
      nic: citizen.nic,
      idade,
    },
    expiresAt: Date.now() + Number(expiresIn) * 1000,
  };

  const cookieStore = await cookies();

  cookieStore.set({
    name: 'ama_session',
    value: Buffer.from(JSON.stringify(sessionPayload)).toString('base64'),
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
  });

  return NextResponse.json({ ok: true });
}
