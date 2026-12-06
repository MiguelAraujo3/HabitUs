'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAutenticacao } from '../contexts/AuthContext';

const ROTAS_PUBLICAS = ['/login'];

export function ProtegerRotas({ children }: { children: ReactNode }) {
  const { usuario, carregando } = useAutenticacao();
  const pathname = usePathname();
  const router = useRouter();
  const ehPublica = ROTAS_PUBLICAS.includes(pathname);

  useEffect(() => {
    if (!carregando && !usuario && !ehPublica) {
      // guarda onde a pessoa queria ir (inclusive o ?codigo= de um convite)
      localStorage.setItem('destinoLogin', pathname + window.location.search);
      router.replace('/login');
    }
  }, [carregando, usuario, ehPublica, pathname, router]);

  if (ehPublica) return <>{children}</>;
  if (carregando || !usuario) return <p>Carregando...</p>;
  return <>{children}</>;
}