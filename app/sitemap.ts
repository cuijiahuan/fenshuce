import type { MetadataRoute } from 'next'

// 静态导出时也支持，构建后产出 /sitemap.xml
const SITE_URL = 'https://fenshuce.formulaai.net'

// 静态导出必须显式声明
export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date()
  return ['/', '/pricing/', '/workspace/', '/privacy/', '/terms/'].map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency: path === '/' ? 'weekly' : 'monthly',
    priority: path === '/' ? 1 : path === '/pricing/' ? 0.8 : 0.5,
  }))
}
