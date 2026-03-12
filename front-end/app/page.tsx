import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import { AmaLoginButton } from '@/components/AmaLoginButton';
import LocalLoginButton from '@/components/LocalLoginButton';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const session = await getSession();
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
          🇵🇹 Voto Livre
        </h1>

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
