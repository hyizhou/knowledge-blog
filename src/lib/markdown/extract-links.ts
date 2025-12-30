/**
 * 从 Markdown 内容中提取链接
 * 用于保存文章时更新链接关系数据库
 */

export interface ExtractedLinks {
  wikiLinks: string[]
  embedLinks: string[]
}

// 图片扩展名
const IMAGE_EXTS = /\.(png|jpg|jpeg|gif|webp|svg|avif)$/i

/**
 * 从 Markdown 内容中提取所有链接
 */
export function extractLinks(markdown: string): ExtractedLinks {
  const wikiLinks = new Set<string>()
  const embedLinks = new Set<string>()

  // 单个正则匹配 [[Link]] 和 ![[Link]]
  const linkRegex = /(!)?\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g

  for (const match of markdown.matchAll(linkRegex)) {
    const isEmbed = match[1] === '!'
    const link = match[2].replace(/\.md$/, '')

    if (isEmbed) {
      // 过滤图片
      if (!IMAGE_EXTS.test(link)) {
        embedLinks.add(link)
      }
    } else {
      wikiLinks.add(link)
    }
  }

  return {
    wikiLinks: Array.from(wikiLinks),
    embedLinks: Array.from(embedLinks),
  }
}
