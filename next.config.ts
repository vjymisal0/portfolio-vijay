import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  devIndicators: false,
  turbopack: {},
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'avatars.githubusercontent.com', pathname: '/u/*', search: '?s=64' }],
  },
  async redirects() {
    return ['builds', 'experience', 'oss', 'analytics'].map(section => ({
      source: `/${section}`,
      destination: `/#${section}`,
      permanent: true,
    }))
  },
}

export default nextConfig
