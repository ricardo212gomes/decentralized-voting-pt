import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import { AmaLoginButton } from '@/components/AmaLoginButton';
import LocalLoginButton from '@/components/LocalLoginButton';

export const dynamic = 'force-dynamic';

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  ama_no_token: 'A autenticação AMA não devolveu um access token válido.',
  ama_session_failed: 'Não foi possível concluir a sessão AMA. Tente novamente.',
  ama_cancelled: 'Autenticação cancelada.',
  ama_invalid_request: 'Pedido de autenticação inválido.',
  ama_unauthorized_client: 'Cliente não autorizado pela AMA.',
  ama_unsupported_grant_type: 'Tipo de autorização não suportado.',
  ama_state_mismatch: 'Falha de segurança na autenticação. Tente novamente.',
};

export default async function HomePage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const rawError = resolvedSearchParams?.error;
  const errorCode = Array.isArray(rawError) ? rawError[0] : rawError;
  const authError = errorCode ? AUTH_ERROR_MESSAGES[errorCode] : null;
  const vercelEnv = process.env.VERCEL_ENV;
  const showLocalLogin = vercelEnv
    ? vercelEnv !== 'production'
    : process.env.NODE_ENV !== 'production';

  if (session) {
    redirect('/dashboard');
  }

  return (
    <main className="flex flex-col items-center justify-center min-h-screen bg-[#F2F0EC] px-4 text-center animate-fade-in">
      <div className="max-w-xl space-y-6">
        <h1 className="text-4xl sm:text-5xl font-extrabold text-green-900">
          🇵🇹 eVoto Portugal
        </h1>

        {authError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {authError}
          </div>
        )}

        <p className="text-gray-700 text-lg sm:text-xl">
          Esta é uma plataforma de voto inovadora. <br />
          Aqui, os votos são registados diretamente <strong>na blockchain</strong>,
          garantindo <span className="text-red-700 font-medium">transparência</span>,
          <span className="text-yellow-600 font-medium"> segurança</span> e
          <span className="text-green-700 font-medium"> descentralização</span>.
        </p>

        <div className="flex flex-col items-center gap-4">
          {showLocalLogin && <LocalLoginButton />}
          <AmaLoginButton />
        </div>
      </div>
    </main>
  );
}
