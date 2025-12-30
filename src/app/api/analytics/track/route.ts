/**
 * 访问数据上报 API
 * POST /api/analytics/track
 */

import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { path, title } = body

    if (!path || typeof path !== 'string') {
      return NextResponse.json(
        { success: false, error: '路径参数无效' },
        { status: 400 }
      )
    }

    const { insertPageView } = await import('@/lib/db/queries')
    const { getClientIp, resolveIpGeo } = await import('@/lib/analytics/ip-geo')

    const ip = getClientIp(request)
    const userAgent = request.headers.get('user-agent')
    const referer = request.headers.get('referer')

    // 异步解析地理位置并插入记录（不阻塞响应）
    resolveIpGeo(ip).then((geo) => {
      insertPageView({
        path,
        title,
        ip,
        user_agent: userAgent || undefined,
        referer: referer || undefined,
        country: geo.country,
        region: geo.region,
        city: geo.city,
      })
    }).catch((err) => {
      // 地理解析失败时仍记录基本信息
      insertPageView({
        path,
        title,
        ip,
        user_agent: userAgent || undefined,
        referer: referer || undefined,
      })
    })

    return NextResponse.json({ success: true })
  } catch {
    // 静默失败，不影响用户体验
    return NextResponse.json({ success: true })
  }
}

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
