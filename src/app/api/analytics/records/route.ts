/**
 * 访问记录列表 API
 * 支持丰富的筛选、排序、分页参数，类似 Excel 数据查询
 *
 * 查询参数:
 * - limit: 每页数量 (默认 50)
 * - offset: 偏移量 (用于分页)
 * - sortBy: 排序字段 (visited_at/path/ip/country/region/city)
 * - sortOrder: 排序方向 (ASC/DESC)
 * - path: 路径筛选
 * - ip: IP 地址筛选
 * - ipSearch: IP 模糊搜索
 * - startDate: 开始日期 (YYYY-MM-DD)
 * - endDate: 结束日期 (YYYY-MM-DD)
 * - country: 国家筛选
 * - region: 省市筛选
 * - browser: 浏览器筛选
 * - os: 操作系统筛选
 * - device: 设备类型筛选 (mobile/tablet/desktop)
 * - refererType: 来源类型 (direct/search/external/internal)
 * - search: 全文搜索 (路径/标题)
 */

import { NextRequest, NextResponse } from 'next/server'

interface QueryParams {
  limit: number
  offset: number
  sortBy: string
  sortOrder: 'ASC' | 'DESC'
  path: string | null
  ip: string | null
  ipSearch: string | null
  startDate: string | null
  endDate: string | null
  country: string | null
  region: string | null
  browser: string | null
  os: string | null
  device: string | null
  refererType: string | null
  search: string | null
}

function parseQueryParams(searchParams: URLSearchParams): QueryParams {
  return {
    limit: Math.min(parseInt(searchParams.get('limit') || '50', 10), 500),
    offset: parseInt(searchParams.get('offset') || '0', 10),
    sortBy: searchParams.get('sortBy') || 'visited_at',
    sortOrder: (searchParams.get('sortOrder') || 'DESC') === 'ASC' ? 'ASC' : 'DESC',
    path: searchParams.get('path'),
    ip: searchParams.get('ip'),
    ipSearch: searchParams.get('ipSearch'),
    startDate: searchParams.get('startDate'),
    endDate: searchParams.get('endDate'),
    country: searchParams.get('country'),
    region: searchParams.get('region'),
    browser: searchParams.get('browser'),
    os: searchParams.get('os'),
    device: searchParams.get('device'),
    refererType: searchParams.get('refererType'),
    search: searchParams.get('search'),
  }
}

// 解析 User-Agent 获取浏览器和操作系统
function parseUserAgent(ua: string | null): { browser: string; os: string; device: string } {
  if (!ua) return { browser: 'Unknown', os: 'Unknown', device: 'Desktop' }

  let browser = 'Unknown', os = 'Unknown', device = 'Desktop'

  if (ua.includes('Chrome') && !ua.includes('Edg')) browser = 'Chrome'
  else if (ua.includes('Safari') && !ua.includes('Chrome')) browser = 'Safari'
  else if (ua.includes('Firefox')) browser = 'Firefox'
  else if (ua.includes('Edg')) browser = 'Edge'

  if (ua.includes('Windows')) os = 'Windows'
  else if (ua.includes('Mac OS')) os = 'macOS'
  else if (ua.includes('Linux')) os = 'Linux'
  else if (ua.includes('Android')) os = 'Android'
  else if (ua.includes('iOS')) os = 'iOS'

  if (ua.includes('Mobile') || ua.includes('Android') || ua.includes('iPhone')) device = 'Mobile'
  else if (ua.includes('Tablet') || ua.includes('iPad')) device = 'Tablet'

  return { browser, os, device }
}

// 判断来源类型
function getRefererType(referer: string | null): string {
  if (!referer) return 'direct'
  const url = new URL(referer)
  const hostname = url.hostname

  if (hostname.includes('google') || hostname.includes('bing') || hostname.includes('baidu')) {
    return 'search'
  }
  // 假设同域为内部链接
  return 'external'
}

// 构建查询条件
function buildWhereClause(params: QueryParams): { sql: string; params: (string | number)[] } {
  const conditions: string[] = []
  const sqlParams: (string | number)[] = []

  if (params.path) {
    conditions.push('path = ?')
    sqlParams.push(params.path)
  }

  if (params.ip) {
    conditions.push('ip = ?')
    sqlParams.push(params.ip)
  }

  if (params.ipSearch) {
    conditions.push('ip LIKE ?')
    sqlParams.push(`%${params.ipSearch}%`)
  }

  if (params.startDate) {
    conditions.push('visited_at >= ?')
    sqlParams.push(params.startDate)
  }

  if (params.endDate) {
    conditions.push('visited_at <= ?')
    sqlParams.push(params.endDate + ' 23:59:59')
  }

  if (params.country) {
    conditions.push('country = ?')
    sqlParams.push(params.country)
  }

  if (params.region) {
    conditions.push('region LIKE ?')
    sqlParams.push(`%${params.region}%`)
  }

  if (params.search) {
    conditions.push('(path LIKE ? OR title LIKE ?)')
    sqlParams.push(`%${params.search}%`, `%${params.search}%`)
  }

  return {
    sql: conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '',
    params: sqlParams,
  }
}

// 验证排序字段
const VALID_SORT_FIELDS = ['visited_at', 'path', 'ip', 'country', 'region', 'city', 'title']
function isValidSortField(field: string): boolean {
  return VALID_SORT_FIELDS.includes(field)
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const params = parseQueryParams(searchParams)

    // 动态导入数据库模块
    const { getPageViewsByPath, getIpInfo } = await import('@/lib/db/queries')
    const { getDb } = await import('@/lib/db/index')

    const db = getDb()

    // 特殊处理：获取指定路径的访问记录
    if (params.path && !params.ip) {
      const records = getPageViewsByPath(params.path, params.limit)
      return NextResponse.json({ success: true, data: records, total: records.length })
    }

    // 特殊处理：获取指定IP的访问记录
    if (params.ip) {
      const ipInfo = getIpInfo(params.ip)
      return NextResponse.json({ success: true, data: ipInfo })
    }

    // 构建查询
    const { sql: whereSql, params: sqlParams } = buildWhereClause(params)

    // 验证排序字段
    const sortField = isValidSortField(params.sortBy) ? params.sortBy : 'visited_at'
    const sortOrder = params.sortOrder

    // 获取总数
    const countSql = `SELECT COUNT(*) as count FROM page_views ${whereSql}`
    const countResult = db.prepare(countSql).get(...sqlParams) as { count: number }
    const total = countResult.count

    // 获取数据
    const dataSql = `
      SELECT * FROM page_views
      ${whereSql}
      ORDER BY ${sortField} ${sortOrder}
      LIMIT ? OFFSET ?
    `
    const records = db
      .prepare(dataSql)
      .all(...sqlParams, params.limit, params.offset) as Array<{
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
      }>

    // 客户端筛选（浏览器、操作系统、设备、来源类型）
    let filteredRecords = records
    if (params.browser || params.os || params.device || params.refererType) {
      filteredRecords = records.filter((record) => {
        const ua = parseUserAgent(record.user_agent)
        const refererType = getRefererType(record.referer)

        if (params.browser && ua.browser !== params.browser) return false
        if (params.os && ua.os !== params.os) return false
        if (params.device && ua.device !== params.device) return false
        if (params.refererType && refererType !== params.refererType) return false

        return true
      })
    }

    return NextResponse.json({
      success: true,
      data: filteredRecords,
      total,
      filtered: filteredRecords.length,
    })
  } catch (error) {
    console.error('获取访问记录失败:', error)
    const errorMessage = error instanceof Error ? error.message : '未知错误'
    return NextResponse.json({
      success: false,
      error: '获取访问记录失败',
      details: errorMessage,
      data: [],
      total: 0,
    })
  }
}

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
