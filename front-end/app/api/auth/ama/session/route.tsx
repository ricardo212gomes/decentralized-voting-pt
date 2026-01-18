import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

type AmaCitizenData = {
  nome?: string;
  nif?: string;
  nic?: string;
  dataNascimento?: string;
};

export async function POST(req: Request) {
  const { accessToken, refreshToken, expiresIn } = await req.json();

  if (!accessToken) {
    return NextResponse.json({ error: 'no_token' }, { status: 400 });
  }

  // 1️⃣ Chamada à AMA para obter atributos
  let citizen: AmaCitizenData = {};

  try {
    const amaRes = await fetch(
      'https://preprod.autenticacao.gov.pt/Api/AttributeService',
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (amaRes.ok) {
      const data = await amaRes.json();

      citizen = {
        nome: data?.NomeProprio,
        nif: data?.NIF,
        nic: data?.NIC,
        dataNascimento: data?.DataNascimento,
      };

      // 👉 LOG (como pediste)
      console.log('AMA Citizen:', citizen);
    } else {
      console.error('AMA attribute error:', amaRes.status);
    }
  } catch (err) {
    console.error('AMA attribute fetch failed:', err);
  }

  // 2️⃣ Calcular idade (opcional)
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

  // 3️⃣ Criar payload de sessão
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

  // 4️⃣ Guardar cookie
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
