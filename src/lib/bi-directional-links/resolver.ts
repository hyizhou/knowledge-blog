/**
 * 双向链接系统 - 链接解析器
 * 解析 Wiki 链接目标，支持相对路径、文件名匹配等
 */

import type { ResolveOptions } from './types'

// ============================================================================
// 全局状态
// ============================================================================

/** 已发布的文章 slug 集合 */
let publishedSlugs = new Set<string>()

/** 当前文件路径 */
let currentPath = ''

// ============================================================================
// 辅助函数（内部使用）
// ============================================================================

/**
 * 解析 Wiki 链接目标
 * 优先级：当前目录 → 根目录 → 全局文件名匹配
 */
function resolveLink(link: string): string {
  // 去掉 .md 后缀
  const resolved = pathNormalize(link).replace(/\.md$/, '')

  // 完整路径直接返回
  if (resolved.includes('/')) {
    return resolved
  }

  // 当前目录查找
  if (currentPath) {
    const currentDir = currentPath.split('/').slice(0, -1).join('/')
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

/**
 * 规范化路径（内部使用）
 */
function pathNormalize(path: string): string {
  return path.replace(/\\/g, '/')
}

// ============================================================================
// 全局配置函数
// ============================================================================

/**
 * 设置已发布的文章 slug 集合
 */
export function setPublishedSlugs(slugs: string[]): void {
  publishedSlugs = new Set(slugs.map(pathNormalize))
}

/**
 * 设置当前文件路径
 */
export function setCurrentFilePath(path: string): void {
  currentPath = path
}

/**
 * 解析 Wiki 链接
 */
export function resolveWikiLink(link: string): string {
  return resolveLink(link)
}

/**
 * 检查链接是否存在
 */
export function linkExists(link: string): boolean {
  const resolved = resolveLink(link)
  return publishedSlugs.has(resolved)
}

/**
 * 规范化路径（导出供外部使用）
 */
export function normalizePath(path: string): string {
  return path.replace(/\\/g, '/')
}

/**
 * 根据 slug 和 link_index 生成锚点 ID
 *
 * 渲染层和组件层使用相同的规则生成 anchorId，确保跳转正确
 *
 * @param slug - 文章 slug
 * @param linkIndex - 链接在文章中的序号
 * @param linkType - 链接类型 ('wiki' | 'embed')
 * @returns 锚点 ID，格式为 `${slug}-link-${index}`
 */
export function generateAnchorId(slug: string, linkIndex: number, linkType?: 'wiki' | 'embed'): string {
  return `${slug}-link-${linkIndex}`
}

// ============================================================================
// 链接解析器类
// ============================================================================

/**
 * 链接解析器类
 * 提供面向对象的 API，支持多个独立实例
 */
export class LinkResolver {
  private publishedSlugs: Set<string> = new Set()
  private currentPath: string = ''

  constructor(options: ResolveOptions = {}) {
    if (options.publishedSlugs) {
      this.publishedSlugs = new Set(options.publishedSlugs)
    }
    if (options.currentPath) {
      this.currentPath = options.currentPath
    }
  }

  /**
   * 设置已发布的文章 slug 集合
   */
  setPublishedSlugs(slugs: string[]): void {
    this.publishedSlugs = new Set(slugs.map((s) => s.replace(/\\/g, '/')))
  }

  /**
   * 设置当前文件路径
   */
  setCurrentPath(path: string): void {
    this.currentPath = path
  }

  /**
   * 规范化路径
   */
  normalizePath(path: string): string {
    return path.replace(/\\/g, '/')
  }

  /**
   * 解析链接
   */
  resolve(link: string): string {
    return resolveLink(link)
  }

  /**
   * 检查链接是否存在
   */
  exists(link: string): boolean {
    const resolved = this.resolve(link)
    return this.publishedSlugs.has(resolved)
  }

  /**
   * 获取已发布的 slug
   */
  getPublishedSlugs(): string[] {
    return Array.from(this.publishedSlugs)
  }
}
