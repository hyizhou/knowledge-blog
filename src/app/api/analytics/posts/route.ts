/**
 * 笔记统计 API
 * GET /api/analytics/posts?slug=xxx - 获取单个笔记统计
 * GET /api/analytics/posts - 获取所有笔记统计
 */

import { NextRequest, NextResponse } from 'next/server'

// 默认空数据
const emptyPostStats = { views: 0, uniqueVisitors: 0, lastVisitAt: null }

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const slug = searchParams.get('slug')

  try {
    const limit = parseInt(searchParams.get('limit') || '50', 10)
    const byDirectory = searchParams.get('byDirectory') === 'true'

    // 动态导入数据库模块
    const { getPostsStats, getPostStats, getDirectoryStats } = await import('@/lib/db/queries')

    // 获取单个笔记统计
    if (slug) {
      const stats = getPostStats(slug)
      if (!stats) {
        return NextResponse.json({
          success: true,
          data: emptyPostStats
        })
      }
      return NextResponse.json({ success: true, data: stats })
    }

    // 按目录分组统计
    if (byDirectory) {
      const dirStats = getDirectoryStats()
      return NextResponse.json({ success: true, data: dirStats })
    }

    // 获取所有笔记统计
    const posts = getPostsStats(limit)
    return NextResponse.json({ success: true, data: posts })
  } catch (error) {
    console.error('获取笔记统计失败:', error)
    // 返回空数据而不是错误
    if (slug) {
      return NextResponse.json({ success: true, data: emptyPostStats })
    }
    return NextResponse.json({ success: true, data: [] })
  }
}

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
