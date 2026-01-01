/**
 * SQLite 数据库连接和初始化
 */

import Database from 'better-sqlite3'
import { join } from 'path'
import { readFileSync, mkdirSync, existsSync } from 'fs'
import { migrateLinkTable } from '@/lib/bi-directional-links'

// 数据库文件路径
const DB_DIR = join(process.cwd(), 'data')
const DB_PATH = join(DB_DIR, 'analytics.db')
const SCHEMA_PATH = join(process.cwd(), 'src', 'lib', 'db', 'schema.sql')

let db: Database.Database | null = null
let initError: Error | null = null

/**
 * 获取数据库连接
 */
export function getDb(): Database.Database {
  if (initError) {
    throw initError
  }

  if (!db) {
    try {
      // 确保数据目录存在
      if (!existsSync(DB_DIR)) {
        mkdirSync(DB_DIR, { recursive: true })
      }

      // 连接数据库
      db = new Database(DB_PATH, { verbose: process.env.DEBUG_DB ? console.log : undefined })

      // 启用 WAL 模式 (提高并发性能)
      db.pragma('journal_mode = WAL')

      // 初始化表结构
      initSchema()
    } catch (error) {
      initError = error instanceof Error ? error : new Error(String(error))
      console.error('❌ 数据库初始化失败:', initError.message)
      console.error('提示: 如果是 better-sqlite3 编译问题，请运行: npm rebuild better-sqlite3')
      throw initError
    }
  }

  return db
}

/**
 * 初始化数据库表结构
 */
function initSchema() {
  if (!db) return

  try {
    // 检查是否已初始化
    const tableExists = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='page_views'"
      )
      .get()

    if (!tableExists) {
      if (existsSync(SCHEMA_PATH)) {
        const schema = readFileSync(SCHEMA_PATH, 'utf-8')
        db.exec(schema)
      } else {
        throw new Error(`Schema 文件不存在: ${SCHEMA_PATH}`)
      }
    } else {
      // 数据库已存在，检查是否需要迁移
      migrateSchema()
    }
  } catch (error) {
    console.error('❌ 数据库表结构初始化失败:', error)
    throw error
  }
}

/**
 * 数据库迁移：添加新字段
 */
function migrateSchema() {
  if (!db) return

  try {
    // 使用双链模块的迁移函数
    const needsRebuild = migrateLinkTable()

    if (needsRebuild) {
      // 标记需要重建链接
      ;(globalThis as any).needsLinkRebuild = true
    }
  } catch (error) {
    console.error('⚠️ 数据库迁移警告:', error)
  }
}

/**
 * 重置初始化状态（用于测试或重试）
 */
export function resetDbInit() {
  db = null
  initError = null
}

/**
 * 清理旧数据 (保留最近 N 天的访问记录)
 */
export function cleanOldData(daysToKeep: number = 90): number {
  const db = getDb()

  // 清理过期的访问记录
  const deleteResult = db
    .prepare(
      `DELETE FROM page_views
       WHERE visited_at < datetime('now', '-${daysToKeep} days')`
    )
    .run()

  return deleteResult.changes
}

/**
 * 获取数据库统计信息
 */
export function getDbStats() {
  const db = getDb()

  const pageViewsCount =
    db.prepare('SELECT COUNT(*) as count FROM page_views').get() as {
      count: number
    }
  const uploadHistoryCount =
    db.prepare('SELECT COUNT(*) as count FROM upload_history').get() as {
      count: number
    }

  return {
    pageViews: pageViewsCount.count,
    uploadHistory: uploadHistoryCount.count,
  }
}
