import type { MetadataRoute } from 'next'
import { chatgptPost } from '@/lib/portfolio'

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://vijaymisal.tech'
  return [{ url: base }, { url: new URL(chatgptPost.url, base).href }]
}
