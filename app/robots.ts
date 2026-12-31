import type { MetadataRoute } from 'next'

const SITE_URL = 'https://fenshuce.formulaai.net'

// 静态导出必须显式声明
export const dynamic = 'force-static'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/' }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
