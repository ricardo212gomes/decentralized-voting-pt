'use client';

export function AmaLoginButton() {
  const clientId = process.env.NEXT_PUBLIC_CMD_CLIENT_ID;

  if (!clientId) {
    throw new Error('NEXT_PUBLIC_CMD_CLIENT_ID is not defined');
  }

  const amaAuthUrl =
    'https://preprod.autenticacao.gov.pt/oauth/askauthorization' +
    '?response_type=token' +
    `&client_id=${clientId}` +
    '&redirect_uri=' +
    encodeURIComponent(
      'https://decentralized-voting-pt.vercel.app/api/auth/callback/amagov'
    ) +
    '&scope=' +
    encodeURIComponent(
      'http://interop.gov.pt/MDC/Cidadao/NomeProprio ' +
        'http://interop.gov.pt/MDC/Cidadao/NIC ' +
        'http://interop.gov.pt/MDC/Cidadao/DataNascimento ' +
        'http://interop.gov.pt/MDC/Cidadao/NIF' +
        // 'http://interop.gov.pt/MDC/Cidadao/Distrito' +
        // 'http://interop.gov.pt/MDC/Cidadao/Concelho' +
        // 'http://interop.gov.pt/MDC/Cidadao/Freguesia'
    );

  return (
    <button
      onClick={() => (window.location.href = amaAuthUrl)}
      className="px-6 py-3 rounded-lg bg-blue-700 text-white font-semibold"
    >
      Entrar com Autenticação.gov
    </button>
  );
}
