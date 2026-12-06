import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Dev local: permite HMR quando acessa pela rede (ex.: http://192.168.56.1:3000), não só localhost.
  allowedDevOrigins: ['192.168.56.1'],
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
};

export default nextConfig;
