'use client';

export function AmaLoginButton() {
  const clientId = process.env.NEXT_PUBLIC_CMD_CLIENT_ID;
  const isConfigured = Boolean(clientId);
  const scope = encodeURIComponent(
    'http://interop.gov.pt/MDC/Cidadao/NomeProprio ' +
      'http://interop.gov.pt/MDC/Cidadao/NIC ' +
      'http://interop.gov.pt/MDC/Cidadao/DataNascimento ' +
      'http://interop.gov.pt/MDC/Cidadao/NIF'
  );

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => {
          if (!clientId) {
            return;
          }

          // Build the callback from the current origin so the same code works in
          // local/dev/staging environments, as long as that URI is registered.
          const state = crypto.randomUUID();
          sessionStorage.setItem('ama_oauth_state', state);

          const redirectUri = encodeURIComponent(
            `${window.location.origin}/api/auth/callback/amagov`
          );
          const amaAuthUrl =
            'https://preprod.autenticacao.gov.pt/oauth/askauthorization' +
            '?response_type=token' +
            `&client_id=${clientId}` +
            `&redirect_uri=${redirectUri}` +
            `&scope=${scope}` +
            `&state=${state}`;

          window.location.href = amaAuthUrl;
        }}
        disabled={!isConfigured}
        className="px-6 py-3 rounded-lg bg-blue-700 text-white font-semibold disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
      >
        Entrar com Autenticação.gov
      </button>

      {!isConfigured && (
        <p className="text-sm text-red-700">
          Configure `NEXT_PUBLIC_CMD_CLIENT_ID` para ativar o login AMA.
        </p>
      )}
    </div>
  );
}
