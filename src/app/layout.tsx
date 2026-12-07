import type { Metadata } from 'next';
import '../styles/grupos.css';
import { ProvedorAutenticacao } from '../contexts/AuthContext';
import { ProtegerRotas } from '../components/ProtegerRotas';
import { comBasePath } from '../lib/basePath';
export const metadata: Metadata = {
  title: 'HabitUs',
  description: 'Acompanhamento de hábitos e grupos — HabitUs',
  icons: {
    icon: comBasePath('/images/favicon.png'),
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="bg-brand-ice font-sans">
        <ProvedorAutenticacao><ProtegerRotas>{children}</ProtegerRotas></ProvedorAutenticacao>
      </body>
    </html>
  );
}
