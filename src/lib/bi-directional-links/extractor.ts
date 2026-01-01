/**
 * 双向链接系统 - 链接提取器
 * 从 Markdown 内容中提取双向链接及其上下文
 */

import type {
  ExtractedLinks,
  SimpleLinks,
  LinkWithContext,
  LinkType,
  ExtractOptions,
} from './types'
import { DEFAULT_EXTRACT_OPTIONS } from './types'

// ============================================================================
// 常量
// ============================================================================

/** 图片扩展名正则 */
const IMAGE_EXTS = /\.(png|jpg|jpeg|gif|webp|svg|avif)$/i

/** Wiki 链接正则：匹配 [[Link]] 和 ![[Link|Alias]] */
const WIKI_LINK_REGEX = /(!)?\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g

// ============================================================================
// 辅助函数
// ============================================================================

/**
 * 提取链接周围的上下文
 */
function extractContext(
  line: string,
  matchIndex: number,
  matchLength: number,
  maxLength: number = 100
): string {
  const before = line.slice(Math.max(0, matchIndex - 40), matchIndex).trim()
  const after = line
    .slice(matchIndex + matchLength, matchIndex + matchLength + 40)
    .trim()

  let result = ''
  if (before) result += before + ' '
  result += '[[...]]'
  if (after) result += ' ' + after

  if (result.length > maxLength) {
    result = result.slice(0, maxLength) + '...'
  }

  return result
}

/**
 * 规范化链接目标（去除 .md 后缀）
 */
function normalizeLinkTarget(link: string): string {
  return link.replace(/\.md$/, '')
}

// ============================================================================
// 链接提取器
// ============================================================================

/**
 * 链接提取器类
 */
export class LinkExtractor {
  private options: typeof DEFAULT_EXTRACT_OPTIONS

  constructor(options: Partial<ExtractOptions> = {}) {
    this.options = { ...DEFAULT_EXTRACT_OPTIONS, ...options }
  }

  /**
   * 从 Markdown 内容中提取所有链接（带上下文）
   *
   * 注意：anchorId 由渲染层生成，这里只记录 link_index
   */
  extractWithContext(markdown: string, sourceSlug: string): ExtractedLinks {
    const wikiLinks: LinkWithContext[] = []
    const embedLinks: LinkWithContext[] = []

    const lines = markdown.split('\n')
    let wikiIndex = 0
    let embedIndex = 0

    for (let lineNum = 0; lineNum < lines.length; lineNum++) {
      const line = lines[lineNum]
      const matches = Array.from(line.matchAll(WIKI_LINK_REGEX))

      for (const match of matches) {
        const isEmbed = match[1] === '!'
        const target = normalizeLinkTarget(match[2])

        // 过滤图片
        if (this.options.filterImages && isEmbed && IMAGE_EXTS.test(target)) {
          continue
        }

        // 提取上下文
        const context = extractContext(
          line,
          match.index!,
          match[0].length,
          this.options.maxContextLength
        )

        // 记录链接序号（anchorId 由渲染层根据序号生成）
        const index = isEmbed ? embedIndex++ : wikiIndex++

        const linkWithContext: LinkWithContext = {
          target,
          context,
          index,
        }

        if (isEmbed) {
          embedLinks.push(linkWithContext)
        } else {
          wikiLinks.push(linkWithContext)
        }
      }
    }

    return { wikiLinks, embedLinks }
  }

  /**
   * 从 Markdown 内容中提取所有链接（简化版，仅目标）
   */
  extractSimple(markdown: string): SimpleLinks {
    const wikiLinks = new Set<string>()
    const embedLinks = new Set<string>()

    for (const match of markdown.matchAll(WIKI_LINK_REGEX)) {
      const isEmbed = match[1] === '!'
      const target = normalizeLinkTarget(match[2])

      if (this.options.filterImages && isEmbed && IMAGE_EXTS.test(target)) {
        continue
      }

      if (isEmbed) {
        embedLinks.add(target)
      } else {
        wikiLinks.add(target)
      }
    }

    return {
      wikiLinks: Array.from(wikiLinks),
      embedLinks: Array.from(embedLinks),
    }
  }
}

// ============================================================================
// 便捷函数
// ============================================================================

/**
 * 默认提取器实例
 */
const defaultExtractor = new LinkExtractor()

/**
 * 从 Markdown 内容中提取所有链接（带上下文）
 */
export function extractLinks(
  markdown: string,
  sourceSlug: string,
  options?: Partial<ExtractOptions>
): ExtractedLinks {
  const extractor = options ? new LinkExtractor(options) : defaultExtractor
  return extractor.extractWithContext(markdown, sourceSlug)
}

/**
 * 从 Markdown 内容中提取所有链接（简化版）
 */
export function extractLinksSimple(
  markdown: string,
  options?: Partial<ExtractOptions>
): SimpleLinks {
  const extractor = options ? new LinkExtractor(options) : defaultExtractor
  return extractor.extractSimple(markdown)
}
