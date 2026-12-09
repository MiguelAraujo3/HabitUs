import type { Metadata } from 'next';
import '../styles/grupos.css';
import { ProvedorAutenticacao } from '../contexts/AuthContext';
import { ProtegerRotas } from '../components/ProtegerRotas';
export const metadata: Metadata = {
  title: 'HabitUs',
  description: 'Acompanhamento de hábitos e grupos — HabitUs',
  icons: {
    icon: '/images/habiti-h.png',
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
