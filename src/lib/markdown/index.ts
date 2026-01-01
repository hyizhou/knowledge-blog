import rehypeKatex from 'rehype-katex'
import rehypeStringify from 'rehype-stringify'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkSmartypants from 'remark-smartypants'
import remarkDirective from 'remark-directive'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { remarkWikiLinks, setPublishedSlugs, setCurrentFilePath, resolveWikiLink } from './remark-wiki-links'
import { remarkHighlight } from './remark-highlight'
import { remarkCallout } from './remark-callout'
import { remarkEmbed, setEmbedData, setEmbedResolver, setCurrentEmbedPath } from './remark-embed'
import { remarkFootnotes } from './remark-footnotes'
import { rehypeSlug } from './rehype-slug'

import 'katex/dist/katex.min.css'

// 初始化 embed 解析器（复用 wiki-links 的路径解析）
setEmbedResolver(resolveWikiLink)

export interface MarkdownOptions {
  publishedSlugs?: string[]
  enableMath?: boolean
  currentPath?: string
}

export async function compileMarkdown(
  source: string,
  options: MarkdownOptions = {}
): Promise<{ html: string; outboundLinks: string[] }> {
  const { publishedSlugs = [], enableMath = false, currentPath } = options

  // 设置已发布的 slug
  if (publishedSlugs.length > 0) {
    setPublishedSlugs(publishedSlugs)
  }

  // 设置当前文件路径（用于解析相对链接和生成锚点 ID）
  if (currentPath) {
    setCurrentFilePath(currentPath)
    setCurrentEmbedPath(currentPath)
  }

  // 提取双向链接
  const wikiLinkRegex = /\[\[([^\]|]+)(\|([^\]]+))?\]\]/g
  const outboundLinks: string[] = []
  let match
  while ((match = wikiLinkRegex.exec(source)) !== null) {
    outboundLinks.push(match[1])
  }

  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkSmartypants)
    .use(remarkEmbed)       // 先处理 ![[xxx]] 嵌入
    .use(remarkWikiLinks)  // 后处理 [[xxx]] 链接
    .use(remarkHighlight)
    .use(remarkCallout)
    .use(remarkFootnotes)
    .use(remarkDirective)

  if (enableMath) {
    processor.use(remarkMath).use(rehypeKatex)
  }

  const result = await processor
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeSlug)
    .use(rehypeStringify, { allowDangerousHtml: true })
    .process(source)

  return {
    html: String(result),
    outboundLinks,
  }
}

export { setEmbedData }
