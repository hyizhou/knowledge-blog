import { visit } from 'unist-util-visit'
import type { Plugin } from 'unified'
import type { Root, Parent, Paragraph, Text, Html } from 'mdast'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import rehypeStringify from 'rehype-stringify'
import remarkGfm from 'remark-gfm'
import remarkSmartypants from 'remark-smartypants'
import { remarkWikiLinks } from './remark-wiki-links'
import { remarkHighlight } from './remark-highlight'
import { remarkCallout } from './remark-callout'
import { remarkFootnotes } from './remark-footnotes'

// 嵌入的文章数据
type PostData = {
  slug: string
  content: string
  title?: string
}

let allPosts: Map<string, PostData> = new Map()
const MAX_DEPTH = 3

// 当前文件路径（用于生成锚点 ID）
let currentFilePath = ''
let embedLinkIndex = 0

export function setEmbedData(posts: PostData[]) {
  allPosts = new Map(posts.map((p) => [p.slug, p]))
}

// 设置当前文件路径并重置索引
export function setCurrentEmbedPath(path: string) {
  currentFilePath = path
  embedLinkIndex = 0
}

// 导入 resolveWikiLink 复用路径解析逻辑
let resolveWikiLink: (link: string) => string = () => ''

export function setEmbedResolver(resolver: (link: string) => string) {
  resolveWikiLink = resolver
}

// 生成嵌入链接的锚点 ID
function generateEmbedAnchorId(): string {
  const id = `${currentFilePath}-link-${embedLinkIndex}`
  embedLinkIndex++
  return id
}

// 递归深度追踪（使用 WeakMap 或基于节点追踪）
const depthMap = new WeakMap<Root, number>()

// 创建一个不包含 embed 的处理器，用于递归处理嵌入内容（避免无限递归）
function createSubProcessor() {
  return unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkSmartypants)
    .use(remarkWikiLinks)
    .use(remarkHighlight)
    .use(remarkCallout)
    .use(remarkFootnotes)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeStringify, { allowDangerousHtml: true })
}

export const remarkEmbed: Plugin<[], Root> = () => {
  return async (tree) => {
    // 获取当前深度
    let currentDepth = depthMap.get(tree) || 0
    if (currentDepth >= MAX_DEPTH) {
      // 超过最大深度，替换所有 embed 为警告
      visit(tree, 'text', (node: Text, index, parent) => {
        if (!parent || index === undefined) return
        const embedRegex = /!\[\[([^\]]+)\]\]/g
        if (!embedRegex.test(node.value)) return

        const newNodes: Array<Text | Html> = []
        let lastIndex = 0

        for (const match of node.value.matchAll(embedRegex)) {
          const [fullMatch] = match
          const matchStart = match.index!
          const matchEnd = matchStart + fullMatch.length

          // 匹配前的文本
          if (matchStart > lastIndex) {
            newNodes.push({
              type: 'text',
              value: node.value.slice(lastIndex, matchStart),
            })
          }

          // 替换为警告
          newNodes.push({
            type: 'html',
            value: `<div class="embed-depth-limit my-4 p-3 border border-yellow-200 dark:border-yellow-800 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 text-sm text-yellow-700 dark:text-yellow-300">
              ⚠️ 嵌入深度超过限制 (最大 ${MAX_DEPTH} 层)
            </div>`,
          })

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
      return
    }

    // 第一步：收集所有需要处理的 embed
    type EmbedMatch = {
      target: string
      fullMatch: string
      start: number
      end: number
      isImage: boolean
    }

    type PendingEmbed = {
      node: Text
      index: number
      parent: Parent
      matches: EmbedMatch[]
    }

    const pendingEmbeds: PendingEmbed[] = []

    visit(tree, 'text', (node: Text, index, parent) => {
      if (!parent || index === undefined) return

      const embedRegex = /!\[\[([^\]]+)\]\]/g
      const matches = Array.from(node.value.matchAll(embedRegex))

      if (matches.length === 0) return

      const embedMatches: EmbedMatch[] = matches.map((match) => {
        const [fullMatch, target] = match
        return {
          target,
          fullMatch,
          start: match.index!,
          end: match.index! + fullMatch.length,
          isImage: /\.(png|jpg|jpeg|gif|webp|svg|avif)$/i.test(target),
        }
      })

      pendingEmbeds.push({ node, index, parent, matches: embedMatches })
    })

    if (pendingEmbeds.length === 0) return

    // 第二步：解析所有 embed 目标，获取 HTML
    type EmbedHtml = {
      html: string
      anchorId?: string
    }

    const embedHtmlCache = new Map<string, EmbedHtml>()

    for (const { matches } of pendingEmbeds) {
      for (const match of matches) {
        if (match.isImage) {
          // 图片直接生成 HTML（无锚点 ID，因为图片不是反向链接目标）
          const html = `<img src="/assets/${match.target}" alt="${match.target}" class="rounded-lg my-4 max-w-full h-auto" loading="lazy" />`
          embedHtmlCache.set(match.fullMatch, { html })
        } else if (!embedHtmlCache.has(match.fullMatch)) {
          // 笔记嵌入 - 生成锚点 ID
          const anchorId = generateEmbedAnchorId()

          // 复用 wiki-links 的路径解析
          const resolvedSlug = resolveWikiLink(match.target)
          const postData = allPosts.get(resolvedSlug)

          if (postData) {
            // 找到目标文章，递归处理
            const subProcessor = createSubProcessor()
            const result = await subProcessor.process(postData.content)
            const html = `<div id="${anchorId}" class="embedded-note my-6 p-5 border border-[var(--border)] rounded-lg bg-[var(--muted)]/50">
              <div class="flex items-center gap-2 mb-3 pb-2 border-b border-[var(--border)]">
                <span class="text-lg">📄</span>
                <span class="text-sm font-medium text-[var(--muted-foreground)]">嵌入自: ${postData.title || match.target}</span>
                <a href="/blog/${resolvedSlug}" class="ml-auto text-xs text-[var(--link)] hover:underline">查看原文 →</a>
              </div>
              <div class="embedded-content prose prose-sm dark:prose-invert max-w-none">
                ${String(result)}
              </div>
            </div>`
            embedHtmlCache.set(match.fullMatch, { html, anchorId })
          } else {
            // 未找到文章（无锚点 ID，因为反向链接不会指向不存在的嵌入）
            const html = `<div class="embedded-note-missing my-4 p-4 border border-dashed border-red-200 dark:border-red-800 rounded-lg bg-red-50 dark:bg-red-900/20">
              <div class="flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
                <span>❌</span>
                <span>未找到笔记: <span class="font-mono">${match.target}</span></span>
              </div>
            </div>`
            embedHtmlCache.set(match.fullMatch, { html })
          }
        }
      }
    }

    // 第三步：替换原始节点，保留 embed 前后的文本
    for (const { node, index, parent, matches } of pendingEmbeds) {
      const newNodes: Array<Text | Html> = []
      let lastIndex = 0

      // 按位置排序
      const sortedMatches = [...matches].sort((a, b) => a.start - b.start)

      for (const match of sortedMatches) {
        // embed 前的文本
        if (match.start > lastIndex) {
          newNodes.push({
            type: 'text',
            value: node.value.slice(lastIndex, match.start),
          })
        }

        // embed 替换为 HTML
        const cached = embedHtmlCache.get(match.fullMatch)
        if (cached) {
          newNodes.push({
            type: 'html',
            value: cached.html,
          })
        }

        lastIndex = match.end
      }

      // embed 后的文本
      if (lastIndex < node.value.length) {
        newNodes.push({
          type: 'text',
          value: node.value.slice(lastIndex),
        })
      }

      ;(parent as Parent).children.splice(index, 1, ...newNodes)
    }
  }
}
