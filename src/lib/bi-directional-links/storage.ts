/**
 * 双向链接系统 - 数据库存储层
 * 负责链接关系的持久化存储和查询
 */

import type { Backlink, LinkWithContext, PostLinkRecord, StorageOptions } from './types'
import { getDb } from '@/lib/db'
import { resolveWikiLink, setCurrentFilePath } from './resolver'

// ============================================================================
// 数据库初始化
// ============================================================================

/** 表创建 SQL */
const CREATE_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS post_links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source_slug TEXT NOT NULL,
    target_slug TEXT NOT NULL,
    link_type TEXT DEFAULT 'wiki',
    context TEXT,
    link_index INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(source_slug, target_slug, link_type, link_index)
  )
`

/** 索引创建 SQL */
const CREATE_INDEXES_SQL = [
  'CREATE INDEX IF NOT EXISTS idx_post_links_source ON post_links(source_slug)',
  'CREATE INDEX IF NOT EXISTS idx_post_links_target ON post_links(target_slug)',
]

/**
 * 初始化数据库表
 */
export function initLinkTable(): void {
  const db = getDb()

  // 检查表是否存在
  const tableExists = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='post_links'")
    .get() as { name: string } | undefined

  if (!tableExists) {
    db.exec(CREATE_TABLE_SQL)
    console.log('✅ 双链系统: 创建 post_links 表')
  }

  // 创建索引
  for (const indexSql of CREATE_INDEXES_SQL) {
    db.exec(indexSql)
  }
}

/**
 * 检查表是否需要迁移（添加新列）
 */
export function migrateLinkTable(): boolean {
  const db = getDb()

  const tableExists = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='post_links'")
    .get() as { name: string } | undefined

  if (!tableExists) {
    initLinkTable()
    return true
  }

  // 检查是否有数据
  const count = db.prepare('SELECT COUNT(*) as count FROM post_links').get() as { count: number }
  if (count.count === 0) {
    return true // 空表，需要重建
  }

  // 检查列是否存在
  const columns = db
    .prepare('PRAGMA table_info(post_links)')
    .all() as Array<{ cid: number; name: string; type: string }>

  const columnNames = new Set(columns.map((c) => c.name))

  // 添加缺失的列
  const neededColumns: [string, string][] = [
    ['context', 'TEXT'],
    ['link_index', 'INTEGER DEFAULT 0'],
  ]

  let migrated = false
  for (const [colName, colType] of neededColumns) {
    if (!columnNames.has(colName)) {
      try {
        db.exec(`ALTER TABLE post_links ADD COLUMN ${colName} ${colType}`)
        console.log(`✅ 双链系统: 添加列 ${colName}`)
        migrated = true
      } catch (e) {
        // 忽略已存在的错误
        if (!String(e).includes('duplicate column')) {
          console.warn(`⚠️ 双链系统: 添加列 ${colName} 失败`, e)
        }
      }
    }
  }

  // 删除旧的 anchor_id 列（如果存在）
  if (columnNames.has('anchor_id')) {
    try {
      // SQLite 不支持 DROP COLUMN，需要重建表
      db.exec(`
        CREATE TABLE post_links_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          source_slug TEXT NOT NULL,
          target_slug TEXT NOT NULL,
          link_type TEXT DEFAULT 'wiki',
          context TEXT,
          link_index INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(source_slug, target_slug, link_type, link_index)
        )
      `)
      db.exec(`
        INSERT INTO post_links_new (source_slug, target_slug, link_type, context, link_index, created_at, updated_at)
        SELECT source_slug, target_slug, link_type, context, link_index, created_at, updated_at
        FROM post_links
      `)
      db.exec('DROP TABLE post_links')
      db.exec('ALTER TABLE post_links_new RENAME TO post_links')
      console.log('✅ 双链系统: 删除旧列 anchor_id')
      migrated = true
    } catch (e) {
      console.warn('⚠️ 双链系统: 删除列 anchor_id 失败', e)
    }
  }

  return migrated
}

// ============================================================================
// 链接存储
// ============================================================================

/**
 * 更新文章的链接关系
 */
export function updateLinks(
  sourceSlug: string,
  links: LinkWithContext[],
  linkType: 'wiki' | 'embed'
): void {
  const db = getDb()

  // 先删除旧链接
  db.prepare('DELETE FROM post_links WHERE source_slug = ? AND link_type = ?').run(
    sourceSlug,
    linkType
  )

  // 插入新链接
  if (links.length > 0) {
    // 设置当前文件路径（用于解析相对链接）
    setCurrentFilePath(sourceSlug)

    const insert = db.prepare(
      `INSERT INTO post_links (source_slug, target_slug, link_type, context, link_index, updated_at)
       VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
    )

    const insertMany = db.transaction((items: LinkWithContext[]) => {
      for (const item of items) {
        // 解析链接目标：将原始链接（如 second-brain）解析为完整路径（如 note/second-brain）
        const resolvedTarget = resolveWikiLink(item.target)
        insert.run(
          sourceSlug,
          resolvedTarget,
          linkType,
          item.context || null,
          item.index
        )
      }
    })

    insertMany(links)
  }
}

/**
 * 更新文章的链接关系（简化版，无上下文）
 */
export function updateSimpleLinks(
  sourceSlug: string,
  targets: string[],
  linkType: 'wiki' | 'embed'
): void {
  const db = getDb()

  // 先删除旧链接
  db.prepare('DELETE FROM post_links WHERE source_slug = ? AND link_type = ?').run(
    sourceSlug,
    linkType
  )

  // 插入新链接
  if (targets.length > 0) {
    const insert = db.prepare(
      `INSERT INTO post_links (source_slug, target_slug, link_type, updated_at)
       VALUES (?, ?, ?, CURRENT_TIMESTAMP)`
    )

    const insertMany = db.transaction((items: string[]) => {
      for (let i = 0; i < items.length; i++) {
        insert.run(sourceSlug, items[i], linkType)
      }
    })

    insertMany(targets)
  }
}

// ============================================================================
// 链接查询
// ============================================================================

/**
 * 获取文章的反向链接
 */
export function getBacklinks(targetSlug: string): Backlink[] {
  const db = getDb()

  // 检查表是否存在
  const tableExists = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='post_links'")
    .get() as { name: string } | undefined

  if (!tableExists) {
    return []
  }

  // 检查是否有数据
  const count = db.prepare('SELECT COUNT(*) as count FROM post_links').get() as { count: number }
  if (count.count === 0) {
    return []
  }

  return db
    .prepare(
      `SELECT DISTINCT
        pl.source_slug as slug,
        pl.link_type as linkType,
        pl.context as context,
        pl.link_index as linkIndex,
        COALESCE(p.title, pl.source_slug) as title
       FROM post_links pl
       LEFT JOIN page_views p ON p.path = '/blog/' || pl.source_slug
       WHERE pl.target_slug = ?
         AND pl.source_slug != pl.target_slug
       ORDER BY pl.link_type, title`
    )
    .all(targetSlug) as Backlink[]
}

/**
 * 获取文章的所有出链
 */
export function getOutboundLinks(sourceSlug: string): PostLinkRecord[] {
  const db = getDb()

  return db
    .prepare(
      `SELECT * FROM post_links
       WHERE source_slug = ?
       ORDER BY link_type, target_slug`
    )
    .all(sourceSlug) as PostLinkRecord[]
}

/**
 * 删除文章的所有链接关系
 */
export function deleteLinks(slug: string): void {
  const db = getDb()
  db.prepare('DELETE FROM post_links WHERE source_slug = ? OR target_slug = ?').run(
    slug,
    slug
  )
}

/**
 * 清空所有链接数据
 */
export function clearAllLinks(): void {
  const db = getDb()
  db.prepare('DELETE FROM post_links').run()
}

/**
 * 获取链接统计
 */
export function getLinkStats(): {
  totalLinks: number
  totalBacklinks: number
  linkedPosts: number
} {
  const db = getDb()

  const totalLinks = (db
    .prepare('SELECT COUNT(*) as count FROM post_links')
    .get() as { count: number }).count

  const linkedPosts = (
    db
      .prepare('SELECT COUNT(DISTINCT source_slug) as count FROM post_links')
      .get() as { count: number }
  ).count

  return { totalLinks, totalBacklinks: totalLinks, linkedPosts }
}
