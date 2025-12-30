import { allPosts } from '.content-collections/generated'
import { normalizePath } from '@/lib/utils/directory'

// RSS 生成函数
export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://yourdomain.com'
  const siteName = '知识博客'
  const siteDescription = '个人知识管理与技术博客'

  // 获取最新 20 篇文章
  const posts = allPosts
    .filter((post) => !post.draft)
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, 20)

  // 构建 RSS XML
  const rssItems = posts
    .map((post) => {
      const slug = normalizePath(post._meta.path)
      const pubDate = post.date.toUTCString()
      const description = post.description || siteDescription
      const content = post.content

      return `
    <item>
      <title><![CDATA[${post.title}]]></title>
      <link>${baseUrl}/blog/${slug}</link>
      <guid>${baseUrl}/blog/${slug}</guid>
      <pubDate>${pubDate}</pubDate>
      <description><![CDATA[${description}]]></description>
      <content:encoded><![CDATA[${content}]]></content:encoded>
      ${post.tags.map((tag) => `<category><![CDATA[#${tag}]]></category>`).join('\n      ')}
    </item>`
    })
    .join('')

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title><![CDATA[${siteName}]]></title>
    <link>${baseUrl}</link>
    <description><![CDATA[${siteDescription}]]></description>
    <language>zh-CN</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    ${rssItems}
  </channel>
</rss>`

  return new Response(rssXml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  })
}
