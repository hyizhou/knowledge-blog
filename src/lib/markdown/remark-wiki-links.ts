import { visit } from 'unist-util-visit'
import type { Plugin } from 'unified'
import type { Root, Text, Parent } from 'mdast'

// 已发布文章 slug 集合
let publishedSlugs = new Set<string>()

// 当前文件路径（用于解析相对链接）
let currentFilePath = ''

// 规范化路径：反斜杠转正斜杠
function normalizePath(path: string): string {
  return path.replace(/\\/g, '/')
}

export function setPublishedSlugs(slugs: string[]) {
  publishedSlugs = new Set(slugs.map(normalizePath))
}

export function setCurrentFilePath(path: string) {
  currentFilePath = path
}

/**
 * 解析 Wiki 链接，兼容 Obsidian 写法
 * 优先级：当前目录 → 根目录 → 全局文件名匹配
 * @returns 解析后的 slug
 */
export function resolveWikiLink(link: string): string {
  // 去掉 .md 后缀
  const resolved = link.replace(/\.md$/, '')

  // 完整路径直接返回
  if (resolved.includes('/')) {
    return resolved
  }

  // 当前目录查找
  if (currentFilePath) {
    const currentDir = currentFilePath.split('/').slice(0, -1).join('/')
    if (currentDir) {
      const withCurrentDir = `${currentDir}/${resolved}`
      if (publishedSlugs.has(withCurrentDir)) {
        return withCurrentDir
      }
    }
  }

  // 根目录查找
  if (publishedSlugs.has(resolved)) {
    return resolved
  }

  // 全局文件名匹配
  for (const slug of publishedSlugs) {
    const fileName = slug.split('/').pop()
    if (fileName === resolved) {
      return slug
    }
  }

  // 未找到，返回原始值
  return resolved
}

export const remarkWikiLinks: Plugin<[], Root> = () => (tree) => {
  visit(tree, 'text', (node: Text, index, parent) => {
    if (!parent || index === undefined) return

    const wikiLinkRegex = /\[\[([^\]|]+)(\|([^\]]+))?\]\]/g
    const matches = Array.from(node.value.matchAll(wikiLinkRegex))

    if (matches.length === 0) return

    const newNodes: Array<Text | { type: string; data: any; children: any[] }> = []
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

      const resolvedLink = resolveWikiLink(link)
      const exists = publishedSlugs.has(resolvedLink)
      const displayText = alias || link

      if (exists) {
        // 存在的链接
        newNodes.push({
          type: 'link',
          url: `/blog/${resolvedLink}`,
          data: {
            hProperties: {
              className: ['internal-link', 'text-blue-600', 'dark:text-blue-400', 'hover:underline'],
            },
          },
          children: [{ type: 'text', value: displayText }],
        })
      } else {
        // 不存在的链接
        newNodes.push({
          type: 'html',
          value: `<span class="link-unresolved text-zinc-400 dark:text-zinc-600 border-b border-dashed border-zinc-300 dark:border-zinc-700 cursor-not-allowed" title="该笔记尚未发布">${displayText}</span>`,
        })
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
