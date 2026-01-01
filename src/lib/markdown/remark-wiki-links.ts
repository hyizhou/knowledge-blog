/**
 * Markdown 渲染 - Wiki 链接插件
 * 将 [[Link]] 语法转换为 HTML
 *
 * 依赖 bi-directional-links/resolver 处理链接解析
 * 注意：直接导入 resolver.ts 避免 storage.ts 的数据库依赖
 */

import { visit } from 'unist-util-visit'
import type { Plugin } from 'unified'
import type { Root, Text, Parent, Link, Html } from 'mdast'
import {
  resolveWikiLink,
  setPublishedSlugs,
  linkExists,
  type LinkResolver,
} from '@/lib/bi-directional-links/resolver'

// ============================================================================
// 状态管理
// ============================================================================

/** 当前文件路径 */
let currentFilePath = ''

/** 链接计数器（用于生成唯一锚点） */
let linkIndex = 0

// ============================================================================
// 配置函数
// ============================================================================

/**
 * 设置当前文件路径
 */
export function setCurrentFilePath(path: string) {
  currentFilePath = path
  linkIndex = 0
}

/**
 * 生成链接锚点 ID
 */
function generateLinkId(): string {
  const id = `${currentFilePath}-link-${linkIndex}`
  linkIndex++
  return id
}

// ============================================================================
// Remark 插件
// ============================================================================

export const remarkWikiLinks: Plugin<[], Root> = () => (tree) => {
  // 匹配 [[Link]] 和 [[Link|Alias]]，不匹配 ![[...]]（嵌入链接由 remark-embed 处理）
  const wikiLinkRegex = /\[\[([^\]|]+)(\|([^\]]+))?\]\]/g

  visit(tree, 'text', (node: Text, index, parent) => {
    if (!parent || index === undefined) return

    const matches = Array.from(node.value.matchAll(wikiLinkRegex))
    if (matches.length === 0) return

    const newNodes: Array<Text | Link | Html> = []
    let lastIndex = 0

    for (const match of matches) {
      const [fullMatch, link, , alias] = match
      const matchStart = match.index!
      const matchEnd = matchStart + fullMatch.length

      // 匹配前的文本
      if (matchStart > lastIndex) {
        newNodes.push({
          type: 'text',
          value: node.value.slice(lastIndex, matchStart),
        })
      }

      // 使用 bi-directional-links 模块解析链接
      const resolvedLink = resolveWikiLink(link)
      const exists = linkExists(resolvedLink)
      const displayText = alias || link

      // 所有链接都调用 generateLinkId()，确保索引与提取时一致
      const anchorId = generateLinkId()

      if (exists) {
        // 存在的链接 → 蓝色可点击 + 锚点 ID
        const linkNode: Link = {
          type: 'link',
          url: `/blog/${resolvedLink}`,
          data: {
            hProperties: {
              id: anchorId,
              className: [
                'internal-link',
                'text-blue-600',
                'dark:text-blue-400',
                'hover:underline',
              ],
              'data-link': resolvedLink,
            },
          },
          children: [{ type: 'text', value: displayText }],
        }
        newNodes.push(linkNode)
      } else {
        // 不存在的链接 → 灰色虚线（无锚点 ID）
        const htmlNode: Html = {
          type: 'html',
          value: `<span class="link-unresolved text-zinc-400 dark:text-zinc-600 border-b border-dashed border-zinc-300 dark:border-zinc-700 cursor-not-allowed" title="该笔记尚未发布">${displayText}</span>`,
        }
        newNodes.push(htmlNode)
      }

      lastIndex = matchEnd
    }

    // 剩余文本
    if (lastIndex < node.value.length) {
      newNodes.push({
        type: 'text',
        value: node.value.slice(lastIndex),
      })
    }

    ;(parent as Parent).children.splice(index, 1, ...newNodes)
  })
}

// 重新导出 bi-directional-links/resolver 的函数（避免加载 storage.ts）
export { setPublishedSlugs, resolveWikiLink, LinkResolver } from '@/lib/bi-directional-links/resolver'
