/**
 * 双向链接系统 - 类型定义
 */

// ============================================================================
// 链接类型
// ============================================================================

/**
 * 链接类型枚举
 */
export enum LinkType {
  Wiki = 'wiki',     // 普通双向链接 [[Link]]
  Embed = 'embed',   // 嵌入链接 ![[Link]]
}

/**
 * 带上下文的链接信息
 */
export interface LinkWithContext {
  target: string           // 链接目标
  context?: string         // 引用上下文（周围文字）
  index: number            // 在文章中的序号（用于重构 anchorId）
}

/**
 * 提取的链接结果
 */
export interface ExtractedLinks {
  wikiLinks: LinkWithContext[]
  embedLinks: LinkWithContext[]
}

/**
 * 简化的链接结果（仅目标）
 */
export interface SimpleLinks {
  wikiLinks: string[]
  embedLinks: string[]
}

// ============================================================================
// 数据库模型
// ============================================================================

/**
 * 数据库中的链接记录
 */
export interface PostLinkRecord {
  id: number
  source_slug: string
  target_slug: string
  link_type: string
  context?: string
  link_index?: number
  created_at: string
  updated_at: string
}

/**
 * 反向链接（用于展示）
 */
export interface Backlink {
  slug: string
  title: string
  linkType: string
  context?: string
  linkIndex?: number      // 链接序号（用于重构 anchorId）
}

// ============================================================================
// 配置选项
// ============================================================================

/**
 * 链接提取配置
 */
export interface ExtractOptions {
  /** 上下文最大长度 */
  maxContextLength?: number
  /** 上下文前后字符数 */
  contextChars?: number
  /** 是否过滤图片 */
  filterImages?: boolean
}

/**
 * 链接解析配置
 */
export interface ResolveOptions {
  /** 当前文件路径（用于解析相对链接） */
  currentPath?: string
  /** 已发布的文章 slug 集合 */
  publishedSlugs?: Set<string>
}

/**
 * 链接存储配置
 */
export interface StorageOptions {
  /** 是否覆盖已存在的记录 */
  overwrite?: boolean
  /** 批量插入大小 */
  batchSize?: number
}

// ============================================================================
// 默认配置
// ============================================================================

export const DEFAULT_EXTRACT_OPTIONS: Required<ExtractOptions> = {
  maxContextLength: 100,
  contextChars: 40,
  filterImages: true,
}

export const DEFAULT_STORAGE_OPTIONS: Required<StorageOptions> = {
  overwrite: true,
  batchSize: 100,
}
