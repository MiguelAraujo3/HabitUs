import type { NextConfig } from 'next';

const ehProducao = process.env.NODE_ENV === 'production';
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/+$/, '');

const nextConfig: NextConfig = {
  ...(ehProducao ? { output: 'export' as const } : {}),
  basePath: basePath || undefined,
  assetPrefix: basePath || undefined,
  images: { unoptimized: true },
  // Dev local: permite HMR quando acessa pela rede (ex.: http://192.168.56.1:3000), não só localhost.
  allowedDevOrigins: ['192.168.56.1'],
  ...(!ehProducao
    ? {
        async rewrites() {
          return [
            { source: '/index.html', destination: '/' },
            { source: '/habitos.html', destination: '/habitos' },
            { source: '/feed.html', destination: '/feed' },
            { source: '/perfil.html', destination: '/perfil' },
            { source: '/grupos.html', destination: '/grupos' },
            { source: '/criar-grupo.html', destination: '/criar-grupo' },
            { source: '/grupo.html', destination: '/grupo' },
            { source: '/convite.html', destination: '/convite' },
          ];
        },
      }
    : {}),
};

export default nextConfig;
