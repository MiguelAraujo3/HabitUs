'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAutenticacao } from '../contexts/AuthContext';
import { APP_BASE_PATH } from '../utils/appPath';

const ROTAS_PUBLICAS = ['/login'];

function normalizarCaminho(pathname: string): string {
  let caminho = pathname;

  if (APP_BASE_PATH && (caminho === APP_BASE_PATH || caminho.startsWith(`${APP_BASE_PATH}/`))) {
    caminho = caminho.slice(APP_BASE_PATH.length) || '/';
  }

  return caminho.replace(/\/+$/, '') || '/';
}

export function ProtegerRotas({ children }: { children: ReactNode }) {
  const { usuario, carregando } = useAutenticacao();
  const pathname = usePathname();
  const router = useRouter();
  const caminhoNormalizado = normalizarCaminho(pathname);
  const ehPublica = ROTAS_PUBLICAS.includes(caminhoNormalizado);

  useEffect(() => {
    if (!carregando && !usuario && !ehPublica) {
      // guarda onde a pessoa queria ir (inclusive o ?codigo= de um convite)
      localStorage.setItem('destinoLogin', caminhoNormalizado + window.location.search);
      router.replace('/login');
    }
  }, [carregando, usuario, ehPublica, caminhoNormalizado, router]);

  if (ehPublica) return <>{children}</>;
  if (carregando || !usuario) return <p>Carregando...</p>;
  return <>{children}</>;
}