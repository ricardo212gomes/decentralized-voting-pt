import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'eVoto Portugal',
  description:
    'Plataforma de votação com autenticação, leitura on-chain e submissão segura de votos.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-PT">
      <body className="antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
