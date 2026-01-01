/**
 * 数据库查询封装
 * 提供类型安全的数据库操作方法
 */

import { getDb } from './index'

// ============================================
// 类型定义
// ============================================

export interface PageView {
  id: number
  path: string
  title: string | null
  ip: string
  user_agent: string | null
  referer: string | null
  country: string | null
  region: string | null
  city: string | null
  visited_at: string
}

export interface UploadHistory {
  id: number
  batch_id: string
  filename: string
  path: string
  title: string | null
  size: number | null
  upload_time: string
  status: string
  error_message: string | null
}

// 批次上传历史
export interface UploadBatch {
  batch_id: string
  upload_time: string
  total_count: number
  success_count: number
  error_count: number
  files: UploadHistory[]
}

export interface StatsOverview {
  totalViews: number
  totalVisitors: number
  todayViews: number
  todayVisitors: number
}

export interface TrendData {
  date: string
  views: number
  visitors: number
}

export interface TopPost {
  path: string
  title: string | null
  views: number
}

export interface GeoDistribution {
  country: Record<string, number>
  city: Record<string, number>
}

// ============================================
// Page Views 查询
// ============================================

/**
 * 插入访问记录
 */
export function insertPageView(data: {
  path: string
  title?: string
  ip: string
  user_agent?: string
  referer?: string
  country?: string
  region?: string
  city?: string
}): void {
  const db = getDb()

  db.prepare(
    `INSERT INTO page_views (path, title, ip, user_agent, referer, country, region, city)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    data.path,
    data.title || null,
    data.ip,
    data.user_agent || null,
    data.referer || null,
    data.country || null,
    data.region || null,
    data.city || null
  )
}

/**
 * 获取统计概览
 */
export function getStatsOverview(): StatsOverview {
  const db = getDb()

  // 总统计
  const total = db
    .prepare(
      `SELECT
        COUNT(*) as views,
        COUNT(DISTINCT ip) as visitors
       FROM page_views`
    )
    .get() as { views: number; visitors: number }

  // 今日统计
  const today = db
    .prepare(
      `SELECT
        COUNT(*) as views,
        COUNT(DISTINCT ip) as visitors
       FROM page_views
       WHERE DATE(visited_at) = DATE('now')`
    )
    .get() as { views: number; visitors: number }

  return {
    totalViews: total.views,
    totalVisitors: total.visitors,
    todayViews: today.views,
    todayVisitors: today.visitors,
  }
}

/**
 * 获取 PV/UV 趋势数据 (最近 N 天)
 */
export function getTrendData(days: number = 30): TrendData[] {
  const db = getDb()

  return db
    .prepare(
      `SELECT
        DATE(visited_at) as date,
        COUNT(*) as views,
        COUNT(DISTINCT ip) as visitors
       FROM page_views
       WHERE visited_at >= DATE('now', '-${days} days')
       GROUP BY DATE(visited_at)
       ORDER BY date ASC`
    )
    .all() as TrendData[]
}

/**
 * 获取热门文章 TOP N
 */
export function getTopPosts(limit: number = 10): TopPost[] {
  const db = getDb()

  return db
    .prepare(
      `SELECT
        path,
        title,
        COUNT(*) as views
      FROM page_views
      WHERE path NOT LIKE '/api/%'
        AND path NOT LIKE '/admin%'
      GROUP BY path, title
      ORDER BY views DESC
      LIMIT ?`
    )
    .all(limit) as TopPost[]
}

/**
 * 获取地域分布
 */
export function getGeoDistribution(): GeoDistribution {
  const db = getDb()

  // 国家分布
  const countryRows = db
    .prepare(
      `SELECT country, COUNT(*) as count
       FROM page_views
       WHERE country IS NOT NULL
       GROUP BY country
       ORDER BY count DESC`
    )
    .all() as { country: string; count: number }[]

  // 城市分布
  const cityRows = db
    .prepare(
      `SELECT city, COUNT(*) as count
       FROM page_views
       WHERE city IS NOT NULL
       GROUP BY city
       ORDER BY count DESC
       LIMIT 20`
    )
    .all() as { city: string; count: number }[]

  const country: Record<string, number> = {}
  const city: Record<string, number> = {}

  for (const row of countryRows) {
    country[row.country] = row.count
  }

  for (const row of cityRows) {
    city[row.city] = row.count
  }

  return { country, city }
}

/**
 * 获取某路径的访问记录
 */
export function getPageViewsByPath(path: string, limit: number = 50): PageView[] {
  const db = getDb()

  return db
    .prepare(
      `SELECT * FROM page_views
       WHERE path = ?
       ORDER BY visited_at DESC
       LIMIT ?`
    )
    .all(path, limit) as PageView[]
}

/**
 * 获取按小时的访问统计
 */
export interface HourStats {
  hour: number
  views: number
  visitors: number
}

export function getHourStats(days: number = 30): HourStats[] {
  const db = getDb()

  const rows = db
    .prepare(
      `SELECT
        CAST(strftime('%H', visited_at) AS INTEGER) as hour,
        COUNT(*) as views,
        COUNT(DISTINCT ip) as visitors
       FROM page_views
       WHERE visited_at >= datetime('now', '-${days} days')
       GROUP BY hour
       ORDER BY hour ASC`
    )
    .all() as Array<{ hour: number; views: number; visitors: number }>

  // 填充0-23小时，缺失的补0
  const result: HourStats[] = []
  for (let i = 0; i < 24; i++) {
    const found = rows.find(r => r.hour === i)
    result.push({
      hour: i,
      views: found?.views || 0,
      visitors: found?.visitors || 0,
    })
  }

  return result
}

/**
 * 获取按星期几的访问统计
 */
export interface WeekdayStats {
  weekday: number
  weekdayName: string
  views: number
  visitors: number
}

export function getWeekdayStats(days: number = 30): WeekdayStats[] {
  const db = getDb()

  const rows = db
    .prepare(
      `SELECT
        CAST(strftime('%w', visited_at) AS INTEGER) as weekday,
        COUNT(*) as views,
        COUNT(DISTINCT ip) as visitors
       FROM page_views
       WHERE visited_at >= datetime('now', '-${days} days')
       GROUP BY weekday
       ORDER BY weekday ASC`
    )
    .all() as Array<{ weekday: number; views: number; visitors: number }>

  const weekdayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const result: WeekdayStats[] = []

  for (let i = 0; i < 7; i++) {
    const found = rows.find(r => r.weekday === i)
    result.push({
      weekday: i,
      weekdayName: weekdayNames[i],
      views: found?.views || 0,
      visitors: found?.visitors || 0,
    })
  }

  return result
}

/**
 * 访问来源统计
 */
export interface SourceStats {
  source: string
  sourceType: 'direct' | 'search' | 'external' | 'internal'
  views: number
  visitors: number
}

export function getSourceStats(days: number = 30): SourceStats[] {
  const db = getDb()

  const rows = db
    .prepare(
      `SELECT
        referer,
        COUNT(*) as views,
        COUNT(DISTINCT ip) as visitors
       FROM page_views
       WHERE visited_at >= datetime('now', '-${days} days')
       GROUP BY referer
       ORDER BY views DESC`
    )
    .all() as Array<{ referer: string | null; views: number; visitors: number }>

  // 搜索引擎域名列表
  const searchEngines = [
    'google.com', 'google.cn', 'google.co.jp',
    'bing.com', 'baidu.com', 'so.com', 'sogou.com',
    'duckduckgo.com', 'yahoo.com', 'yandex.com',
    'ecosia.org',
  ]

  // 获取站点域名（用于判断内部链接）
  const siteDomain = process.env.NEXT_PUBLIC_SITE_DOMAIN || 'localhost'

  const sourceMap = new Map<string, SourceStats>()

  for (const row of rows) {
    const referer = row.referer

    if (!referer || referer === '') {
      // 直接访问
      const key = 'direct'
      const existing = sourceMap.get(key)
      sourceMap.set(key, {
        source: '直接访问',
        sourceType: 'direct',
        views: (existing?.views || 0) + row.views,
        visitors: (existing?.visitors || 0) + row.visitors,
      })
    } else {
      try {
        const url = new URL(referer)
        const hostname = url.hostname.toLowerCase()

        // 检查是否是搜索引擎
        const isSearch = searchEngines.some(se => hostname.includes(se))

        // 检查是否是内部链接
        const isInternal = hostname.includes(siteDomain)

        let sourceType: 'direct' | 'search' | 'external' | 'internal'
        let sourceName = hostname

        if (isSearch) {
          sourceType = 'search'
          // 简化搜索引擎名称
          if (hostname.includes('google')) sourceName = 'Google'
          else if (hostname.includes('baidu')) sourceName = '百度'
          else if (hostname.includes('bing')) sourceName = 'Bing'
          else if (hostname.includes('so.com') || hostname.includes('sogou')) sourceName = '搜狗'
          else sourceName = hostname
        } else if (isInternal) {
          sourceType = 'internal'
          sourceName = '内部链接'
        } else {
          sourceType = 'external'
        }

        const key = `${sourceType}-${hostname}`
        const existing = sourceMap.get(key)

        if (isSearch || isInternal) {
          // 搜索引擎和内部链接合并
          const typeKey = sourceType
          const typeExisting = sourceMap.get(typeKey)
          sourceMap.set(typeKey, {
            source: sourceName,
            sourceType,
            views: (typeExisting?.views || 0) + row.views,
            visitors: (typeExisting?.visitors || 0) + row.visitors,
          })
        } else {
          // 外部链接单独记录
          sourceMap.set(key, {
            source: sourceName,
            sourceType: 'external' as const,
            views: (existing?.views || 0) + row.views,
            visitors: (existing?.visitors || 0) + row.visitors,
          })
        }
      } catch {
        // URL 解析失败，归为外部链接
        const key = `external-unknown`
        const existing = sourceMap.get(key)
        sourceMap.set(key, {
          source: '其他',
          sourceType: 'external' as const,
          views: (existing?.views || 0) + row.views,
          visitors: (existing?.visitors || 0) + row.visitors,
        })
      }
    }
  }

  return Array.from(sourceMap.values()).sort((a, b) => b.views - a.views)
}

/**
 * 设备/浏览器统计
 */
export interface DeviceStats {
  device: string
  browser: string
  os: string
  views: number
  visitors: number
}

export function getDeviceStats(days: number = 30): {
  devices: Record<string, number>
  browsers: Record<string, number>
  os: Record<string, number>
} {
  const db = getDb()

  const rows = db
    .prepare(
      `SELECT user_agent
       FROM page_views
       WHERE visited_at >= datetime('now', '-${days} days')
       AND user_agent IS NOT NULL`
    )
    .all() as Array<{ user_agent: string }>

  const devices: Record<string, number> = {}
  const browsers: Record<string, number> = {}
  const os: Record<string, number> = {}

  for (const row of rows) {
    const ua = row.user_agent.toLowerCase()

    // 设备检测
    if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
      devices['Mobile'] = (devices['Mobile'] || 0) + 1
    } else if (ua.includes('tablet') || ua.includes('ipad')) {
      devices['Tablet'] = (devices['Tablet'] || 0) + 1
    } else {
      devices['Desktop'] = (devices['Desktop'] || 0) + 1
    }

    // 浏览器检测
    if (ua.includes('edg/') || ua.includes('edge')) {
      browsers['Edge'] = (browsers['Edge'] || 0) + 1
    } else if (ua.includes('chrome') && !ua.includes('edg')) {
      browsers['Chrome'] = (browsers['Chrome'] || 0) + 1
    } else if (ua.includes('safari') && !ua.includes('chrome')) {
      browsers['Safari'] = (browsers['Safari'] || 0) + 1
    } else if (ua.includes('firefox')) {
      browsers['Firefox'] = (browsers['Firefox'] || 0) + 1
    } else if (ua.includes('opera') || ua.includes('opr')) {
      browsers['Opera'] = (browsers['Opera'] || 0) + 1
    } else {
      browsers['Other'] = (browsers['Other'] || 0) + 1
    }

    // 操作系统检测
    if (ua.includes('windows')) {
      os['Windows'] = (os['Windows'] || 0) + 1
    } else if (ua.includes('mac os') || ua.includes('macintosh')) {
      os['macOS'] = (os['macOS'] || 0) + 1
    } else if (ua.includes('linux')) {
      os['Linux'] = (os['Linux'] || 0) + 1
    } else if (ua.includes('android')) {
      os['Android'] = (os['Android'] || 0) + 1
    } else if (ua.includes('ios') || ua.includes('iphone') || ua.includes('ipad')) {
      os['iOS'] = (os['iOS'] || 0) + 1
    } else {
      os['Other'] = (os['Other'] || 0) + 1
    }
  }

  return { devices, browsers, os }
}

/**
 * 页面类型统计
 */
export interface PageTypeStats {
  pageType: string
  views: number
  visitors: number
}

export function getPageTypeStats(days: number = 30): PageTypeStats[] {
  const db = getDb()

  const rows = db
    .prepare(
      `SELECT path, COUNT(*) as views, COUNT(DISTINCT ip) as visitors
       FROM page_views
       WHERE visited_at >= datetime('now', '-${days} days')
       GROUP BY path
       ORDER BY views DESC`
    )
    .all() as Array<{ path: string; views: number; visitors: number }>

  const typeMap: Record<string, { views: number; visitors: number }> = {}

  for (const row of rows) {
    let pageType = '其他'

    if (row.path === '/' || row.path === '/blog') {
      pageType = '首页'
    } else if (row.path.startsWith('/blog/') && !row.path.includes('/tag/') && !row.path.includes('/page/')) {
      pageType = '博客文章'
    } else if (row.path.includes('/tag/')) {
      pageType = '标签页'
    } else if (row.path.startsWith('/admin')) {
      pageType = '后台管理'
    } else if (row.path.startsWith('/api/')) {
      pageType = 'API请求'
    }

    if (!typeMap[pageType]) {
      typeMap[pageType] = { views: 0, visitors: 0 }
    }
    typeMap[pageType].views += row.views
    typeMap[pageType].visitors += row.visitors
  }

  return Object.entries(typeMap).map(([pageType, data]) => ({
    pageType,
    ...data,
  })).sort((a, b) => b.views - a.views)
}

/**
 * 访问路径分析（用户访问路径）
 */
export interface PathFlow {
  fromPath: string | null
  toPath: string
  views: number
}

export function getPathFlow(days: number = 30, limit: number = 20): PathFlow[] {
  const db = getDb()

  // 获取所有访问记录，按时间排序
  const rows = db
    .prepare(
      `SELECT path, ip, visited_at
       FROM page_views
       WHERE visited_at >= datetime('now', '-${days} days')
       ORDER BY ip ASC, visited_at ASC`
    )
    .all() as Array<{ path: string; ip: string; visited_at: string }>

  const flowMap = new Map<string, { from: string | null; to: string; count: number }>()

  let prevPath: string | null = null
  let prevIp = ''

  for (const row of rows) {
    if (row.ip !== prevIp) {
      // 新的IP，重置前一个路径
      prevPath = null
      prevIp = row.ip
    }

    const key = `${prevPath || 'direct'} → ${row.path}`
    const existing = flowMap.get(key)

    if (prevPath === null) {
      flowMap.set(key, { from: null, to: row.path, count: (existing?.count || 0) + 1 })
    } else {
      flowMap.set(key, { from: prevPath, to: row.path, count: (existing?.count || 0) + 1 })
    }

    prevPath = row.path
  }

  return Array.from(flowMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
    .map((item) => ({
      fromPath: item.from,
      toPath: item.to,
      views: item.count,
    }))
}

// ============================================
// Upload History 查询
// ============================================

/**
 * 添加上传记录
 */
export function addUploadRecord(data: {
  batch_id: string
  filename: string
  path: string
  title?: string
  size?: number
  status?: string
  error_message?: string
}): number {
  const db = getDb()

  const result = db
    .prepare(
      `INSERT INTO upload_history (batch_id, filename, path, title, size, status, error_message)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      data.batch_id,
      data.filename,
      data.path,
      data.title || null,
      data.size || null,
      data.status || 'success',
      data.error_message || null
    )

  return result.lastInsertRowid as number
}

/**
 * 获取上传历史（按批次分组）
 * 优化版本：一次查询获取所有数据，代码中分组
 */
export function getUploadHistory(limit: number = 20): UploadBatch[] {
  const db = getDb()

  // 一次查询获取所有数据（按文件名排序）
  const allRows = db
    .prepare(
      `SELECT * FROM upload_history
       WHERE batch_id IN (
         SELECT batch_id FROM upload_history
         GROUP BY batch_id
         ORDER BY MIN(upload_time) DESC
         LIMIT ?
       )
       ORDER BY batch_id DESC, filename ASC`
    )
    .all(limit) as UploadHistory[]

  // 按批次分组
  const batchMap = new Map<string, UploadBatch>()

  for (const row of allRows) {
    let batch = batchMap.get(row.batch_id)

    if (!batch) {
      batch = {
        batch_id: row.batch_id,
        upload_time: row.upload_time,
        total_count: 0,
        success_count: 0,
        error_count: 0,
        files: [],
      }
      batchMap.set(row.batch_id, batch)
    }

    batch.total_count++
    if (row.status === 'success') batch.success_count++
    else if (row.status === 'failed') batch.error_count++

    batch.files.push(row)
  }

  return Array.from(batchMap.values())
}

/**
 * 获取单个批次的详情
 */
export function getUploadBatch(batchId: string): UploadBatch | null {
  const db = getDb()

  const files = db
    .prepare(
      `SELECT * FROM upload_history
       WHERE batch_id = ?
       ORDER BY filename ASC`
    )
    .all(batchId) as UploadHistory[]

  if (files.length === 0) {
    return null
  }

  const successCount = files.filter(f => f.status === 'success').length
  const errorCount = files.filter(f => f.status === 'failed').length

  return {
    batch_id: batchId,
    upload_time: files[0].upload_time,
    total_count: files.length,
    success_count: successCount,
    error_count: errorCount,
    files,
  }
}

/**
 * 获取 IP 详情信息
 */
export interface IpInfo {
  ip: string
  visits: PageView[]
  firstVisit: string
  lastVisit: string
  totalVisits: number
  geo: {
    country?: string
    region?: string
    city?: string
  }
}

export function getIpInfo(ip: string): IpInfo | null {
  const db = getDb()

  // 获取该 IP 的所有访问记录
  const visits = db
    .prepare(
      `SELECT * FROM page_views
       WHERE ip = ?
       ORDER BY visited_at DESC
       LIMIT 100`
    )
    .all(ip) as PageView[]

  if (visits.length === 0) {
    return null
  }

  // 获取首次和最后访问时间
  const firstVisit = db
    .prepare('SELECT MIN(visited_at) as first FROM page_views WHERE ip = ?')
    .get(ip) as { first: string }
  const lastVisit = db
    .prepare('SELECT MAX(visited_at) as last FROM page_views WHERE ip = ?')
    .get(ip) as { last: string }

  // 获取总访问次数
  const totalVisits = db
    .prepare('SELECT COUNT(*) as count FROM page_views WHERE ip = ?')
    .get(ip) as { count: number }

  // 获取地理信息 (使用最近一次记录)
  const latestGeo = db
    .prepare(
      `SELECT country, region, city FROM page_views
       WHERE ip = ? AND (country IS NOT NULL OR region IS NOT NULL OR city IS NOT NULL)
       ORDER BY visited_at DESC
       LIMIT 1`
    )
    .get(ip) as { country: string; region: string; city: string } | null

  return {
    ip,
    visits,
    firstVisit: firstVisit.first,
    lastVisit: lastVisit.last,
    totalVisits: totalVisits.count,
    geo: {
      country: latestGeo?.country || undefined,
      region: latestGeo?.region || undefined,
      city: latestGeo?.city || undefined,
    },
  }
}

// ============================================
// 笔记统计查询
// ============================================

/**
 * 笔记统计数据
 */
export interface PostStats {
  slug: string
  title: string | null
  views: number
  uniqueVisitors: number
  lastVisitAt: string
}

/**
 * 获取所有笔记的统计数据（按浏览量排序）
 */
export function getPostsStats(limit: number = 50): PostStats[] {
  const db = getDb()

  return db
    .prepare(
      `SELECT
        path as slug,
        title,
        COUNT(*) as views,
        COUNT(DISTINCT ip) as uniqueVisitors,
        MAX(visited_at) as lastVisitAt
      FROM page_views
      WHERE path LIKE '/blog/%'
      GROUP BY path, title
      ORDER BY views DESC
      LIMIT ?`
    )
    .all(limit) as PostStats[]
}

/**
 * 获取单个笔记的统计数据
 */
export function getPostStats(slug: string): PostStats | null {
  const db = getDb()

  const result = db
    .prepare(
      `SELECT
        path as slug,
        title,
        COUNT(*) as views,
        COUNT(DISTINCT ip) as uniqueVisitors,
        MAX(visited_at) as lastVisitAt
      FROM page_views
      WHERE path = ?
      GROUP BY path, title`
    )
    .get(slug) as PostStats | undefined

  return result || null
}

/**
 * 获取目录分组统计
 */
export interface DirectoryStats {
  directory: string
  totalViews: number
  totalPosts: number
  posts: PostStats[]
}

export function getDirectoryStats(): DirectoryStats[] {
  const db = getDb()

  // 获取所有 /blog/* 的记录
  const rows = db
    .prepare(
      `SELECT
        path,
        title,
        COUNT(*) as views,
        COUNT(DISTINCT ip) as uniqueVisitors,
        MAX(visited_at) as lastVisitAt
      FROM page_views
      WHERE path LIKE '/blog/%'
      GROUP BY path, title
      ORDER BY views DESC`
    )
    .all() as Array<{
      path: string
      title: string | null
      views: number
      uniqueVisitors: number
      lastVisitAt: string
    }>

  // 按目录分组
  const dirMap = new Map<string, DirectoryStats>()

  for (const row of rows) {
    // 提取目录 (如 /blog/dev/xxx -> dev)
    const match = row.path.match(/^\/blog\/([^/]+)/)
    const directory = match ? match[1] : 'root'

    if (!dirMap.has(directory)) {
      dirMap.set(directory, {
        directory,
        totalViews: 0,
        totalPosts: 0,
        posts: [],
      })
    }

    const dirStats = dirMap.get(directory)!
    dirStats.totalViews += row.views
    dirStats.totalPosts += 1
    dirStats.posts.push({
      slug: row.path,
      title: row.title,
      views: row.views,
      uniqueVisitors: row.uniqueVisitors,
      lastVisitAt: row.lastVisitAt,
    })
  }

  return Array.from(dirMap.values()).sort((a, b) => b.totalViews - a.totalViews)
}

// ============================================
// 链接关系查询
// ============================================

/**
 * 链接关系
 */
export interface PostLink {
  id: number
  source_slug: string
  target_slug: string
  link_type: string
  context?: string
  anchor_id?: string
  link_index?: number
  created_at: string
  updated_at: string
}

/**
 * 反向链接（带文章标题和上下文）
 */
export interface Backlink {
  slug: string
  title: string
  linkType: string
  context?: string
  anchorId?: string
}

/**
 * 带上下文的链接（用于更新数据库）
 */
export interface LinkWithContext {
  target: string
  context?: string
  anchorId?: string
  index: number
}

/**
 * 更新文章的链接关系
 * @param sourceSlug 源文章 slug
 * @param targets 目标文章 slug 数组
 * @param linkType 链接类型 ('wiki' | 'embed')
 */
export function updatePostLinks(
  sourceSlug: string,
  targets: string[],
  linkType: string = 'wiki'
): void {
  const db = getDb()

  // 先删除该文章的旧链接关系
  db.prepare('DELETE FROM post_links WHERE source_slug = ? AND link_type = ?')
    .run(sourceSlug, linkType)

  // 插入新的链接关系
  if (targets.length > 0) {
    const insert = db.prepare(
      `INSERT INTO post_links (source_slug, target_slug, link_type, updated_at)
       VALUES (?, ?, ?, CURRENT_TIMESTAMP)`
    )

    const insertMany = db.transaction((links: Array<{ source: string; target: string; type: string }>) => {
      for (const link of links) {
        insert.run(link.source, link.target, link.type)
      }
    })

    insertMany(targets.map(target => ({ source: sourceSlug, target, type: linkType })))
  }
}

/**
 * 更新文章的链接关系（带上下文和锚点）
 * @param sourceSlug 源文章 slug
 * @param linksWithContext 带上下文的链接数组
 * @param linkType 链接类型 ('wiki' | 'embed')
 */
export function updatePostLinksWithContext(
  sourceSlug: string,
  linksWithContext: LinkWithContext[],
  linkType: string = 'wiki'
): void {
  const db = getDb()

  // 先删除该文章的旧链接关系
  db.prepare('DELETE FROM post_links WHERE source_slug = ? AND link_type = ?')
    .run(sourceSlug, linkType)

  // 插入新的链接关系（带上下文）
  if (linksWithContext.length > 0) {
    const insert = db.prepare(
      `INSERT INTO post_links (source_slug, target_slug, link_type, context, anchor_id, link_index, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
    )

    const insertMany = db.transaction((links: LinkWithContext[]) => {
      for (const link of links) {
        insert.run(sourceSlug, link.target, linkType, link.context || null, link.anchorId || null, link.index)
      }
    })

    insertMany(linksWithContext)
  }
}

/**
 * 获取文章的反向链接
 * @param targetSlug 目标文章 slug
 */
export function getBacklinks(targetSlug: string): Backlink[] {
  const db = getDb()

  // 检查 post_links 表是否存在
  const tableExists = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='post_links'")
    .get() as { name: string } | undefined

  if (!tableExists) {
    // 表不存在，返回空数组
    return []
  }

  // 检查表是否有数据
  const count = db.prepare('SELECT COUNT(*) as count FROM post_links').get() as { count: number }
  if (count.count === 0) {
    // 表是空的，返回空数组
    return []
  }

  return db
    .prepare(
      `SELECT DISTINCT
        pl.source_slug as slug,
        pl.link_type as linkType,
        pl.context as context,
        pl.anchor_id as anchorId,
        COALESCE(p.title, pl.source_slug) as title
       FROM post_links pl
       LEFT JOIN page_views p ON p.path = '/blog/' || pl.source_slug
       WHERE pl.target_slug = ?
       ORDER BY pl.link_type, title`
    )
    .all(targetSlug) as Backlink[]
}

/**
 * 获取文章的所有出链
 * @param sourceSlug 源文章 slug
 */
export function getOutboundLinks(sourceSlug: string): PostLink[] {
  const db = getDb()

  return db
    .prepare(
      `SELECT * FROM post_links
       WHERE source_slug = ?
       ORDER BY link_type, target_slug`
    )
    .all(sourceSlug) as PostLink[]
}

/**
 * 删除文章的所有链接关系
 * @param slug 文章 slug
 */
export function deletePostLinks(slug: string): void {
  const db = getDb()

  db.prepare('DELETE FROM post_links WHERE source_slug = ? OR target_slug = ?')
    .run(slug, slug)
}

/**
 * 获取链接关系图数据
 */
export interface LinkGraphData {
  nodes: Array<{ id: string; title: string }>
  links: Array<{ source: string; target: string; type: string }>
}

export function getLinkGraphData(): LinkGraphData {
  const db = getDb()

  const links = db
    .prepare(
      `SELECT source_slug, target_slug, link_type
       FROM post_links
       ORDER BY link_type`
    )
    .all() as Array<{ source_slug: string; target_slug: string; link_type: string }>

  // 收集所有节点
  const nodeSet = new Set<string>()
  for (const link of links) {
    nodeSet.add(link.source_slug)
    nodeSet.add(link.target_slug)
  }

  const nodes = Array.from(nodeSet).map(slug => ({
    id: slug,
    title: slug, // 可以从 page_views 或 upload_history 获取标题
  }))

  return {
    nodes,
    links: links.map(l => ({
      source: l.source_slug,
      target: l.target_slug,
      type: l.link_type,
    })),
  }
}
