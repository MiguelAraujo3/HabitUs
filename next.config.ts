import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Dev local: permite HMR quando acessa pela rede (ex.: http://192.168.56.1:3000), não só localhost.
  allowedDevOrigins: ['192.168.56.1'],
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? '',
  output: 'export',
  trailingSlash: true,
};

export default nextConfig;
