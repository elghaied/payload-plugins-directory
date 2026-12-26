import path from 'path'
import { fileURLToPath } from 'url'
import type { NextConfig } from 'next'
import { withPayload } from '@payloadcms/next/withPayload'

const dirname = path.dirname(fileURLToPath(import.meta.url))

const nextConfig: NextConfig = {
  output: 'standalone',
  images: { localPatterns: [{ pathname: '/api/media/file/**' }] },
  // Server-action body limit: one template screenshot (capped at 2 MB) per action call, plus form fields and multipart
  // overhead. Logos (512 KB) fit too. Each upload action reads exactly one file; never send several in one call.
  experimental: { serverActions: { bodySizeLimit: '3mb' } },
  turbopack: { root: path.resolve(dirname) },
  // Here and not in Coolify: its www redirect is always temporary (302), so Google keeps the www addresses.
  redirects: async () => [
    { source: '/:path*', has: [{ type: 'host', value: 'www\\.(?<domain>.+)' }], destination: 'https://:domain/:path*', permanent: true },
  ],
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
