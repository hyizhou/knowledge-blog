/**
 * 双向链接系统 - 统一导出入口
 *
 * 模块结构：
 * - types.ts: 类型定义
 * - extractor.ts: 链接提取器
 * - resolver.ts: 链接解析器
 * - storage.ts: 数据库存储层
 *
 * 注意：Markdown 渲染插件位于 @/lib/markdown/remark-wiki-links.ts
 * 它依赖本模块进行链接解析
 */

// ============================================================================
// 类型导出
// ============================================================================

export type {
  // 链接类型
  LinkWithContext,
  ExtractedLinks,
  SimpleLinks,
  // 数据库模型
  PostLinkRecord,
  Backlink,
  // 配置选项
  ExtractOptions,
  ResolveOptions,
  StorageOptions,
} from './types'

export { LinkType, DEFAULT_EXTRACT_OPTIONS, DEFAULT_STORAGE_OPTIONS } from './types'

// ============================================================================
// 提取器导出
// ============================================================================

export { LinkExtractor, extractLinks, extractLinksSimple } from './extractor'

// ============================================================================
// 解析器导出
// ============================================================================

export {
  LinkResolver,
  setPublishedSlugs,
  setCurrentFilePath,
  resolveWikiLink,
  linkExists,
  normalizePath,
  generateAnchorId,
} from './resolver'

// ============================================================================
// 存储层导出
// ============================================================================

export {
  initLinkTable,
  migrateLinkTable,
  updateLinks,
  updateSimpleLinks,
  getBacklinks,
  getOutboundLinks,
  deleteLinks,
  clearAllLinks,
  getLinkStats,
} from './storage'
