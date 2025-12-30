/**
 * 统计数据 API
 * GET /api/analytics/stats
 */

import { NextRequest, NextResponse } from 'next/server'

// 默认空数据
const defaultData = {
  overview: {
    totalViews: 0,
    totalVisitors: 0,
    todayViews: 0,
    todayVisitors: 0,
  },
  trend: [],
  topPosts: [],
  geo: {
    country: {},
    city: {},
  },
  directoryStats: [],
  hourStats: [],
  weekdayStats: [],
  sourceStats: [],
  deviceStats: { devices: {}, browsers: {}, os: {} },
  pageTypeStats: [],
  pathFlow: [],
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const daysParam = searchParams.get('days')
    const limitParam = searchParams.get('limit')

    const days = daysParam ? parseInt(daysParam, 10) : 30
    const limit = limitParam ? parseInt(limitParam, 10) : 10

    // 动态导入数据库模块（避免启动时加载失败）
    const {
      getStatsOverview,
      getTrendData,
      getTopPosts,
      getGeoDistribution,
      getDirectoryStats,
      getHourStats,
      getWeekdayStats,
      getSourceStats,
      getDeviceStats,
      getPageTypeStats,
      getPathFlow,
    } = await import('@/lib/db/queries')

    // 获取统计数据
    const overview = getStatsOverview()
    const trend = getTrendData(days)
    const topPosts = getTopPosts(limit)
    const geo = getGeoDistribution()
    const directoryStats = getDirectoryStats()
    const hourStats = getHourStats(days)
    const weekdayStats = getWeekdayStats(days)
    const sourceStats = getSourceStats(days)
    const deviceStats = getDeviceStats(days)
    const pageTypeStats = getPageTypeStats(days)
    const pathFlow = getPathFlow(days, 20)

    return NextResponse.json({
      success: true,
      data: {
        overview,
        trend,
        topPosts,
        geo,
        directoryStats,
        hourStats,
        weekdayStats,
        sourceStats,
        deviceStats,
        pageTypeStats,
        pathFlow,
      },
    })
  } catch (error) {
    // 打印详细错误到控制台
    console.error('获取统计数据失败:', error)

    // 返回详细错误信息
    const errorMessage = error instanceof Error ? error.message : '未知错误'
    const errorStack = error instanceof Error ? error.stack : undefined

    return NextResponse.json({
      success: false,
      error: '获取统计数据失败',
      details: errorMessage,
      stack: errorStack,
      data: defaultData, // 同时返回空数据，让页面可以渲染
    })
  }
}

export const dynamic = 'force-dynamic'

// 使用 Node.js 运行时 (SQLite 需要 fs 模块)
export const runtime = 'nodejs'
